(ns kyc-actor.identity-test
  (:require [ed25519.core :as ed]
            [kotoba.io :as io]
            [kotoba.lang.edn :as edn]
            [kotoba.lang.text :as str]
            [kotoba.test :refer [deftest is]]
            [kyc-actor.identity :as identity])
  (:import (java.nio.file Files)
           (java.nio.file.attribute FileAttribute PosixFilePermissions)))

(defn- temp-path []
  (io/file (System/getProperty "java.io.tmpdir")
           (str "kyc-actor-identity-test-" (System/nanoTime))
           "identity.edn"))

(defn- mode [file]
  (PosixFilePermissions/toString
   (Files/getPosixFilePermissions (.toPath ^java.io.File file) (into-array java.nio.file.LinkOption []))))

(defn- chmod! [file mode]
  (Files/setPosixFilePermissions (.toPath ^java.io.File file) (PosixFilePermissions/fromString mode)))

(defn- reason [f]
  (try (f) nil (catch clojure.lang.ExceptionInfo e (:kyc-actor.identity/reason (ex-data e)))))

(defn- stored-seed [path] (:seed-hex (edn/read-string (slurp path))))

(deftest first-load-creates-an-identity-only-the-owner-can-read
  (let [path (temp-path)
        id (identity/load-or-create-identity! path)]
    (is (re-matches #"did:key:z.+" (:did id)))
    (is (string? (:graph id)))
    (is (= "rw-------" (mode path)))
    (is (= "rwx------" (mode (.getParentFile ^java.io.File path))))
    (is (= ["identity.edn"] (vec (.list (.getParentFile ^java.io.File path)))) "no temporary copy is left")))

(deftest second-load-returns-the-same-identity
  (let [path (temp-path)
        a (identity/load-or-create-identity! path)
        b (identity/load-or-create-identity! path)]
    (is (= (select-keys a [:did :graph]) (select-keys b [:did :graph])))))

(deftest the-seed-is-not-in-the-result-the-session-or-the-output
  (let [path (temp-path)
        id (identity/load-or-create-identity! path)
        seed (stored-seed path)
        session (identity/mint-kotobase-session id ["kotoba://op/datom:read"])]
    (is (= 64 (count seed)))
    (is (= #{:did :graph :mint} (set (keys id))))
    (is (pos? (count session)))
    (doseq [text [(pr-str id) (str id) session]]
      (is (not (str/includes? text seed))))
    (is (= (:did id) (ed/did-key-from-seed (ed/unhex seed))))))

(deftest a-file-or-directory-others-can-use-is-refused
  (doseq [bad ["rw-r--r--" "rw-r-----" "rw--w----" "rw-----w-"]]
    (let [path (temp-path)]
      (identity/load-or-create-identity! path)
      (chmod! path bad)
      (is (= :readable-by-others (reason #(identity/load-or-create-identity! path))) bad)))
  (let [path (temp-path)]
    (identity/load-or-create-identity! path)
    (chmod! (.getParentFile ^java.io.File path) "rwxr-xr-x")
    (is (= :readable-by-others (reason #(identity/load-or-create-identity! path))))))

(deftest a-symbolic-link-is-refused
  (let [path (temp-path)
        other (temp-path)
        link! (fn [from to]
                (Files/createSymbolicLink (.toPath ^java.io.File from) (.toPath ^java.io.File to)
                                          (into-array FileAttribute [])))]
    (identity/load-or-create-identity! path)
    (identity/load-or-create-identity! other)
    (.delete ^java.io.File path)
    (link! path other)
    (is (= :not-a-plain-path (reason #(identity/load-or-create-identity! path))) "file")
    (let [dir (io/file (System/getProperty "java.io.tmpdir") (str "kyc-actor-link-" (System/nanoTime)))]
      (link! dir (.getParentFile ^java.io.File other))
      (is (= :not-a-plain-path (reason #(identity/load-or-create-identity! (io/file dir "identity.edn"))))
          "directory"))
    (let [path (temp-path)]
      (identity/load-or-create-identity! path)
      (.delete ^java.io.File path)
      (link! path (io/file "/nonexistent-target"))
      (is (= :not-a-plain-path (reason #(identity/load-or-create-identity! path)))
          "a link to nothing is not taken as a missing identity"))))

(deftest a-damaged-identity-is-refused-and-not-replaced
  (doseq [content ["" "   " "{" "{:seed-hex \"zz\"}"
                   (pr-str {:seed-hex (apply str (repeat 64 "0")) :did "did:key:zOther"})]]
    (let [path (temp-path)]
      (identity/load-or-create-identity! path)
      (spit path content)
      (is (= :damaged (reason #(identity/load-or-create-identity! path))) (pr-str content))
      (is (= content (slurp path))))))

(deftest concurrent-first-loads-agree-on-one-identity
  (let [path (temp-path)
        ids (mapv deref (mapv (fn [_] (future (:did (identity/load-or-create-identity! path)))) (range 8)))]
    (is (= 1 (count (set ids))))))

(deftest a-deployment-can-keep-the-seed-somewhere-else
  (let [kept (atom nil)
        vault (reify identity/SeedStore
                (read-seed [_] @kept)
                (create-seed! [_ seed-hex] (swap! kept #(or % seed-hex))))
        a (identity/load-or-create-identity! vault)]
    (is (= (:did a) (:did (identity/load-or-create-identity! vault))))
    (is (= (:did a) (ed/did-key-from-seed (ed/unhex @kept))))))

;; Stands in for macOS `security`: the tests must not touch a real keychain.
(defn- stand-in-keychain [item calls]
  (fn [args input]
    (swap! calls conj {:args args :input input})
    (if (= ["-i"] args)
      (let [[_ seed] (re-matches #"add-generic-password -a identity -s cloud-itonami\.kyc-actor -w ([0-9a-f]{64})\n" input)]
        (swap! item #(or % seed))
        {:exit 0 :out ""})
      (if-let [seed @item] {:exit 0 :out (str seed "\n")} {:exit 44 :out ""}))))

(deftest the-keychain-keeps-one-seed-and-no-process-argument-shows-it
  (let [item (atom nil) calls (atom [])
        store (identity/keychain-seed-store (stand-in-keychain item calls))
        a (identity/load-or-create-identity! store)]
    (is (= (:did a) (:did (identity/load-or-create-identity! store))))
    (is (= (:did a) (ed/did-key-from-seed (ed/unhex @item))))
    (is (= 1 (count (filter #(= ["-i"] (:args %)) @calls))) "written once")
    (is (not-any? #(str/includes? (pr-str (:args %)) @item) @calls))))

(deftest the-seed-of-a-faster-writer-wins
  (let [item (atom nil)
        run (stand-in-keychain item (atom []))
        other (apply str (repeat 64 "a"))
        store (identity/keychain-seed-store
               (fn [args input] (when (= ["-i"] args) (reset! item other)) (run args input)))]
    (is (= (ed/did-key-from-seed (ed/unhex other)) (:did (identity/load-or-create-identity! store))))))

(deftest a-keychain-that-does-not-work-is-refused-and-nothing-is-written
  (doseq [exit [1 36 51 128]]
    (let [calls (atom [])
          store (identity/keychain-seed-store (fn [args _] (swap! calls conj args) {:exit exit :out ""}))]
      (is (= :keychain-unavailable (reason #(identity/load-or-create-identity! store))) exit)
      (is (= 1 (count @calls)) "only the read")))
  (is (= :keychain-unavailable
         (reason #(identity/load-or-create-identity!
                   (identity/keychain-seed-store
                    (fn [args _] {:exit (if (= ["-i"] args) 0 44) :out ""})))))
      "the item was not kept")
  (is (= :damaged (reason #(identity/load-or-create-identity!
                            (identity/keychain-seed-store (constantly {:exit 0 :out "not a seed\n"})))))))

(deftest macos-uses-the-keychain-unless-an-identity-file-exists
  (let [item (atom nil) calls (atom [])
        run (stand-in-keychain item calls)
        did (fn [file os] (:did (identity/load-or-create-identity! (identity/default-seed-store file os run))))
        path (temp-path)]
    (is (= (did path "Mac OS X") (ed/did-key-from-seed (ed/unhex @item))))
    (is (not (.exists ^java.io.File path)) "no file next to the keychain")
    (let [before (count @calls)
          linux (did path "Linux")]
      (is (.exists ^java.io.File path))
      (is (= linux (did path "Mac OS X")) "the DID stays")
      (is (= before (count @calls)) "the keychain is not asked"))))
