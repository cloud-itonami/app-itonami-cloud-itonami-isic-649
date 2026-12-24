(ns kyc-actor.policy
  "VerificationGovernor — the independent compliance layer standing between
   a verification proposal (kyc-actor.verifier's real engine fan-out
   result) and any case disposition. Mirrors cloud-itonami-isic-8291's
   DisclosureGovernor shape exactly (six checks, three HARD/un-overridable,
   three SOFT/always-escalate), domain-adapted for identity verification.

   HARD violations (a human approver CANNOT override):
     0. real-intake-frozen       — while docs/legal/data-handling.md has open
                                    [CONFIRM] items, only the example subjects
                                    in did:example: are processed
                                    (kyc-actor.intake).
     1. sanctions-hard-gate      — a watchlist hit at :exact confidence
                                    NEVER auto-approves, regardless of who
                                    asks or how clean everything else looks.
     2. liveness-required-gate   — a case proposing to approve/publish-gate
                                    an identity without a completed,
                                    :verified liveness check is a HARD
                                    block, not merely low-confidence.
     3. accreditation-claim-gate — this actor's honesty backstop: any
                                    proposal/response text claiming
                                    regulatory accreditation ('bank-grade',
                                    legal-sense 'AML-compliant', 'licensed',
                                    'accredited', 'government approved') is
                                    blocked structurally, server-side — not
                                    left to documentation discipline alone.
                                    This actor is a self-built verification
                                    service with no such accreditation (see
                                    docs/legal/data-handling.md); a proposal
                                    claiming otherwise is a policy violation
                                    in itself, independent of the
                                    verification outcome.
     4. watchlist-stale-gate     — no approval on a sanctions list that is
                                    out of date, or when no screening ran.
     5. document-rejected-gate   — no approval when the document check
                                    rejected the document.

   Three SOFT/always-escalate (a human decides):
     6. confidence-floor                   — engine confidence below
                                              threshold, or an identity check
                                              that is not :verified → escalate.
     7. pep-flag-gate                      — PEP/government-official
                                              subject → always escalate,
                                              even clean and high-confidence.
     8. correction-request-always-escalates — a data-subject dispute/
                                              re-verification request NEVER
                                              auto-resolves, at any
                                              confidence, any phase."
  (:require [kotoba.lang.text :as str]
            [kyc-actor.intake :as intake]))

(def confidence-floor 0.6)

(def accreditation-claim-terms
  "Case-insensitive substrings that trip the accreditation-claim-gate. Kept
   as data, not hidden in the check logic, so it's auditable and
   extensible without touching `check`."
  ["bank-grade" "bank grade"
   "aml-compliant" "aml compliant"
   "licensed kyc" "licensed provider" "licensed identity"
   "regulatory accredited" "accredited provider" "government approved"
   "certified compliant" "fully compliant with"])

(defn- sanctions-violations [proposal]
  (when (= :exact (:watchlist-tier proposal))
    [{:rule :sanctions-hard-gate
      :detail "watchlist match at :exact confidence -- never auto-approved"}]))

(defn- liveness-violations [{:keys [op]} proposal]
  (when (and (= :case/approve op)
             (not= :verified (:liveness-status proposal)))
    [{:rule :liveness-required-gate
      :detail (str "case/approve without a completed :verified liveness check (status: "
                   (or (:liveness-status proposal) :missing) ")")}]))

(defn- accreditation-claim-violations [proposal]
  (let [text (str/lower (str (:summary proposal)))]
    (when (some #(str/includes? text %) accreditation-claim-terms)
      [{:rule :accreditation-claim-gate
        :detail "proposal text claims regulatory accreditation this actor does not hold"}])))

;; Both write ops end in an approved case, so both gates hold for both.
(def ^:private approving-ops #{:case/approve :correction/request})

(defn- stale-watchlist-violations [{:keys [op]} proposal]
  (when (and (contains? approving-ops op) (not (false? (:watchlist-stale? proposal))))
    [{:rule :watchlist-stale-gate
      :detail (if (:watchlist-stale? proposal)
                "sanctions list is out of date -- refresh it and verify again"
                "no sanctions screening result -- a subject name is needed")}]))

(defn- document-violations [{:keys [op]} proposal]
  (when (and (contains? approving-ops op) (= :rejected (:ekyc-status proposal)))
    [{:rule :document-rejected-gate
      :detail "the document check rejected the document"}]))

(defn- intake-violations [{:keys [op subject]}]
  (when (and (contains? approving-ops op) (intake/refused? subject))
    [{:rule :real-intake-frozen
      :detail "open legal items in docs/legal/data-handling.md; example subjects only"}]))

(defn check
  "Censors a verification `proposal` (kyc-actor.verifier's real engine
   fan-out result) against the policy tables. Returns
   {:ok? bool :violations [..] :confidence c :hard? bool :escalate? bool
    :pep? bool :correction? bool}.

   - :hard?     — at least one HARD violation. Forces HOLD; a human cannot
                  override.
   - :escalate? — soft: low confidence, PEP-flagged subject, OR a
                  correction request. A human decides.
   - :ok?       — clean AND not escalating: safe to auto-approve."
  [request proposal]
  (let [hard (into [] (concat (intake-violations request)
                               (sanctions-violations proposal)
                               (stale-watchlist-violations request proposal)
                               (document-violations request proposal)
                               (liveness-violations request proposal)
                               (accreditation-claim-violations proposal)))
        conf (:confidence proposal 0.0)
        low? (or (< conf confidence-floor)
                 (and (= :case/approve (:op request)) (not= :verified (:ekyc-status proposal))))
        pep? (boolean (:pep? proposal))
        correction? (= :correction/request (:op request))
        hard? (boolean (seq hard))]
    {:ok? (and (not hard?) (not low?) (not pep?) (not correction?))
     :violations hard
     :confidence conf
     :hard? hard?
     :escalate? (and (not hard?) (or low? pep? correction?))
     :pep? pep?
     :correction? correction?}))

(defn hold-fact
  [request verdict]
  {:t :policy-hold
   :op (:op request)
   :case-id (:case-id request)
   :subject (:subject request)
   :disposition :hold
   :basis (mapv :rule (:violations verdict))
   :violations (:violations verdict)
   :confidence (:confidence verdict)})
