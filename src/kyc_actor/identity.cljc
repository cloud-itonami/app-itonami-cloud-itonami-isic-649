(ns kyc-actor.identity
  "CACAO/did:key self-mint identity for this actor — minted and held in the
   actor's OWN runtime (AGENTS.md's kotoba-server section: an actor
   authenticates with its own key, never a shared operator secret), so
   this actor can authenticate to kotobase.net as itself.

   The Ed25519 seed never leaves this namespace: callers get a DID, a graph
   name and a function that mints a session. Where the seed is kept is a
   `SeedStore`. On macOS that is the login keychain. Elsewhere, and where an
   identity file already exists, it is a file that only its owner can read,
   `.kyc-actor/identity.edn` (gitignored, never committed); a file anyone else
   could have read or replaced is refused. A deployment can pass a store backed
   by its own key custody, such as kagitaba.

   Streamlined port of gftdcojp/cloud-itonami's `cloud_itonami/identity.clj`
   (ADR-2607141700) — same architecture (own seed, atomic
   create-if-absent persistence, CACAO mint scoped to a kotobase graph),
   simplified for this actor's narrower need (no multi-target CLI dispatch,
   no itonami.cloud-specific audience — this actor only needs to
   authenticate to kotobase.net, not the itonami.cloud ops plane the
   original module also serves). JVM-only (java.security.SecureRandom /
   java.time / java.nio.file) in spite of the .cljc name — a local operator tool, not
   edge/browser code, matching the original's own scoping."
  (:require [kotoba.bytes :as kbytes] [kotoba.lang.edn :as edn]
            [clojure.java.io :as io]
            [kotoba.lang.text :as str]
            [cacao.core :as cacao]
            [ed25519.core :as ed]
            [ipns.core :as ipns])
  (:import (java.security SecureRandom)
           (java.nio.channels Channels)
           (java.nio.file Files LinkOption OpenOption Path StandardOpenOption
                          FileAlreadyExistsException NoSuchFileException)
           (java.nio.file.attribute FileAttribute PosixFileAttributes PosixFilePermissions)
           (java.time Instant ZoneOffset)
           (java.time.format DateTimeFormatter)))

(def default-kotobase-url "https://kotobase.net")
(def default-kotobase-aud "did:web:kotobase.net")

(def ^:private identity-path (io/file ".kyc-actor" "identity.edn"))

(defn- random-seed ^bytes []
  (let [b (byte-array 32)]
    (.nextBytes (SecureRandom.) b)
    b))

(def ^:private iso-formatter (DateTimeFormatter/ofPattern "yyyy-MM-dd'T'HH:mm:ss'Z'"))

(defn- iso
  "Instant -> the strict whole-second `YYYY-MM-DDTHH:MM:SSZ` CACAO wire
   format cacao.core/mint expects (truncated to seconds — fractional
   seconds are rejected downstream)."
  [^Instant instant]
  (.format iso-formatter (.atZone instant ZoneOffset/UTC)))

(defprotocol SeedStore
  (read-seed [store] "The stored seed as 64 hex digits, or nil when there is none yet.")
  (create-seed! [store seed-hex]
    "Keep `seed-hex` unless a seed already exists. Returns the seed that is kept."))

(defn- refuse [reason message path]
  (throw (ex-info message {:kyc-actor.identity/reason reason :path (str path)})))

(def ^:private no-follow (into-array LinkOption [LinkOption/NOFOLLOW_LINKS]))
(def ^:private no-attributes (into-array FileAttribute []))
(def ^:private dir-mode "rwx------")
(def ^:private file-mode "rw-------")

(defn- mode-attribute [mode]
  (into-array FileAttribute
              [(PosixFilePermissions/asFileAttribute (PosixFilePermissions/fromString mode))]))

(defn- attributes ^PosixFileAttributes [^Path path]
  (try (Files/readAttributes path PosixFileAttributes no-follow)
       (catch NoSuchFileException _ nil)))

(defn- check-private!
  "Refuse `path` unless it is the expected kind (a symbolic link is not), and
   its mode gives nothing to anyone but the owner."
  [^Path path kind]
  (let [attrs (attributes path)
        mode (set (map str (.permissions attrs)))]
    (when-not (if (= :directory kind) (.isDirectory attrs) (.isRegularFile attrs))
      (refuse :not-a-plain-path "Identity path is a link or not the expected kind" path))
    (when (some #(or (str/starts-with? % "GROUP_") (str/starts-with? % "OTHERS_")) mode)
      (refuse :readable-by-others
              (str "Others could have read this identity. Rotate it: move it away, start again "
                   "to create a new one, and revoke the old DID. Only when nobody else can "
                   "have read it, restrict the directory to 0700 and the file to 0600 instead.")
              path))))

(defn- slurp-no-follow [^Path path]
  (with-open [channel (Files/newByteChannel
                       path (into-array OpenOption [StandardOpenOption/READ LinkOption/NOFOLLOW_LINKS]))]
    (slurp (Channels/newInputStream channel))))

(defn- parse-seed [^Path path content]
  (let [{:keys [seed-hex did]} (try (edn/read-string content) (catch Exception _ nil))]
    (when-not (and (string? seed-hex) (re-matches #"[0-9a-f]{64}" seed-hex)
                   (= did (ed/did-key-from-seed (ed/unhex seed-hex))))
      (refuse :damaged "Identity file is empty, damaged or names another DID" path))
    seed-hex))

(defn file-seed-store
  "Keeps the seed in `path`: directory 0700, file 0600. The file is written in
   full under another name and then linked into place, so it is never readable
   by others, never half written, and the first of two writers wins. Needs a
   file system with POSIX permissions; without one it throws."
  [^java.io.File file]
  (let [path (.toPath (.getAbsoluteFile file))
        dir (.getParent path)]
    (reify SeedStore
      (read-seed [_]
        (when (attributes dir)
          (check-private! dir :directory)
          (when (attributes path)
            (check-private! path :file)
            (parse-seed path (slurp-no-follow path)))))
      (create-seed! [this seed-hex]
        (when-not (attributes dir)
          (some-> (.getParent dir) (Files/createDirectories no-attributes))
          (try (Files/createDirectory dir (mode-attribute dir-mode))
               (catch FileAlreadyExistsException _ nil)))
        (check-private! dir :directory)
        (let [temp (Files/createTempFile dir "identity" ".tmp" (mode-attribute file-mode))]
          (try
            (Files/write temp (kbytes/utf8-bytes
                               (pr-str {:seed-hex seed-hex
                                        :did (ed/did-key-from-seed (ed/unhex seed-hex))}))
                         (into-array OpenOption [StandardOpenOption/WRITE]))
            (try (Files/createLink path temp)
                 (catch FileAlreadyExistsException _ nil))
            (finally (Files/deleteIfExists temp))))
        (read-seed this)))))

(def ^:private security-tool "/usr/bin/security")
(def ^:private keychain-item ["-a" "identity" "-s" "cloud-itonami.kyc-actor"])
(def ^:private keychain-item-not-found 44)

(defn- run-security
  "Run macOS `security` with `args` and `input` on its standard input."
  [args input]
  (let [process (.start (doto (ProcessBuilder. ^java.util.List (into [security-tool] args))
                          (.redirectError java.lang.ProcessBuilder$Redirect/DISCARD)))]
    (with-open [in (.getOutputStream process)]
      (.write in (kbytes/utf8-bytes input)))
    (let [out (slurp (.getInputStream process))]
      {:exit (.waitFor process) :out out})))

(defn keychain-seed-store
  "Keeps the seed in the login keychain of macOS. The seed goes to `security` on
   its standard input, because other users can see the arguments of a process.
   An existing item is never replaced. A keychain that is locked or does not
   answer is refused, not taken as \"no identity yet\", and there is no fallback
   to a file. Programs of the same user can still ask `security` for the item.

   `run` is `(fn [args input] {:exit n :out string})`."
  ([] (keychain-seed-store run-security))
  ([run]
   (reify SeedStore
     (read-seed [_]
       (let [{:keys [exit out]} (run (into ["find-generic-password"] (conj keychain-item "-w")) "")
             seed-hex (str/trim (str out))]
         (cond
           (= keychain-item-not-found exit) nil
           (not (zero? exit)) (refuse :keychain-unavailable "The keychain did not give an answer" security-tool)
           (re-matches #"[0-9a-f]{64}" seed-hex) seed-hex
           :else (refuse :damaged "The keychain item is not a seed" security-tool))))
     (create-seed! [this seed-hex]
       ;; `security -i` does not report whether its command worked. Reading the
       ;; item back does, and also finds the seed of a faster writer.
       (run ["-i"] (str (str/join " " (concat ["add-generic-password"] keychain-item ["-w" seed-hex])) "\n"))
       (or (read-seed this)
           (refuse :keychain-unavailable "The keychain did not keep the seed" security-tool))))))

(defn default-seed-store
  "The keychain on macOS, a file elsewhere. A file that already exists stays in
   use, so that the actor keeps its DID; move it away to change to the keychain
   with a new DID, and revoke the old one."
  ([] (default-seed-store identity-path (System/getProperty "os.name") run-security))
  ([^java.io.File file os-name run]
   (if (and (= "Mac OS X" os-name) (nil? (attributes (.toPath (.getAbsoluteFile file)))))
     (keychain-seed-store run)
     (file-seed-store file))))

(defn- graph-name
  "This actor's own graph: the key-derived IPNS name of its Ed25519
   public key. Pure function of `seed-hex`, never persisted (recomputed on
   every load so it can never diverge from the seed actually on disk)."
  [seed-hex]
  (ipns/pubkey->name (ed/pubkey-from-seed (ed/unhex seed-hex))))

(defn load-or-create-identity!
  "Load this actor's identity, or create and keep a new one. `store` is a
   `SeedStore` or a file for `file-seed-store`; it defaults to
   `default-seed-store`.

   Returns {:did :graph :mint}. `:mint` signs a session with the seed; the seed
   itself is not in the result, so logging or returning the identity cannot
   expose it."
  ([] (load-or-create-identity! (default-seed-store)))
  ([store]
   (let [store (if (instance? java.io.File store) (file-seed-store store) store)
         seed-hex (or (read-seed store) (create-seed! store (ed/hexify (random-seed))))
         seed (ed/unhex seed-hex)]
     {:did (ed/did-key-from-seed seed)
      :graph (graph-name seed-hex)
      :mint (fn [claims] (:cacao-b64 (cacao/mint (assoc claims :seed seed))))})))

(defn mint-kotobase-session
  "Mint a kotobase.net CACAO from this actor's own seed, scoped to
   `resources` (e.g. this actor's own graph's read/write ops), valid for
   `ttl-seconds` (default 24h). `aud` defaults to kotobase.net's own did
   (the pod enforces aud == its configured node did and rejects a
   mismatch)."
  ([identity resources] (mint-kotobase-session identity resources {}))
  ([{:keys [mint]} resources {:keys [aud ttl-seconds] :or {aud default-kotobase-aud ttl-seconds (* 24 3600)}}]
   (let [now (Instant/now)]
     (mint {:aud aud
            :iat (iso now)
            :exp (iso (.plusSeconds now ttl-seconds))
            :nonce (str (random-uuid))
            :resources resources}))))

(defn -main [& _]
  (let [identity (load-or-create-identity!)]
    (println "did:  " (:did identity))
    (println "graph:" (:graph identity))
    (println "(the private key is never printed)")))
