(ns kyc-actor.policy-test
  (:require [kotoba.test :refer [deftest is]]
            [kyc-actor.policy :as policy]))

(def clean-approve-request {:op :case/approve :case-id "c1" :subject {:subject/id "did:example:x"}})
(def clean-proposal {:confidence 0.95 :watchlist-tier nil :liveness-status :verified
                      :ekyc-status :verified :watchlist-stale? false
                      :pep? false :summary "verification checks passed"})

(deftest clean-high-confidence-proposal-is-ok
  (let [v (policy/check clean-approve-request clean-proposal)]
    (is (true? (:ok? v)))
    (is (false? (:hard? v)))
    (is (false? (:escalate? v)))))

(deftest sanctions-hard-gate-never-overridable
  (let [v (policy/check clean-approve-request (assoc clean-proposal :watchlist-tier :exact))]
    (is (true? (:hard? v)))
    (is (false? (:ok? v)))
    (is (= [:sanctions-hard-gate] (mapv :rule (:violations v))))))

(deftest liveness-required-gate-blocks-approve-without-verified-liveness
  (let [v (policy/check clean-approve-request (assoc clean-proposal :liveness-status :review))]
    (is (true? (:hard? v)))
    (is (= [:liveness-required-gate] (mapv :rule (:violations v)))))
  (let [v (policy/check clean-approve-request (dissoc clean-proposal :liveness-status))]
    (is (true? (:hard? v)) "missing liveness-status entirely is also a hard block")))

(deftest liveness-required-gate-does-not-apply-to-non-approve-ops
  (let [v (policy/check {:op :case/status-check :case-id "c1" :subject {:subject/id "did:example:x"}}
                         (assoc clean-proposal :liveness-status nil))]
    (is (false? (:hard? v)))))

(deftest accreditation-claim-gate-blocks-regulatory-claims
  (doseq [phrase ["This service is bank-grade and AML-compliant."
                  "We are a licensed KYC provider."
                  "Fully compliant with all regulations."]]
    (let [v (policy/check clean-approve-request (assoc clean-proposal :summary phrase))]
      (is (true? (:hard? v)) (str "should block: " phrase))
      (is (= [:accreditation-claim-gate] (mapv :rule (:violations v)))))))

(deftest confidence-floor-escalates-not-holds
  (let [v (policy/check clean-approve-request (assoc clean-proposal :confidence 0.4))]
    (is (false? (:hard? v)))
    (is (true? (:escalate? v)))
    (is (false? (:ok? v)))))

(deftest pep-flag-always-escalates-even-clean-and-high-confidence
  (let [v (policy/check clean-approve-request (assoc clean-proposal :pep? true))]
    (is (false? (:hard? v)))
    (is (true? (:escalate? v)))))

(deftest correction-request-always-escalates-regardless-of-confidence
  (let [v (policy/check {:op :correction/request :case-id "c1" :subject {:subject/id "did:example:x"}}
                         (assoc clean-proposal :confidence 0.99))]
    (is (true? (:escalate? v)))
    (is (true? (:correction? v)))))

(deftest multiple-hard-violations-all-reported
  (let [v (policy/check clean-approve-request
                         (assoc clean-proposal :watchlist-tier :exact :liveness-status :review))]
    (is (= 2 (count (:violations v))))))

(deftest stale-or-missing-screening-is-a-hold-that-nobody-can-override
  (doseq [op [:case/approve :correction/request]
          stale? [true nil]]
    (let [v (policy/check (assoc clean-approve-request :op op) (assoc clean-proposal :watchlist-stale? stale?))]
      (is (true? (:hard? v)) (pr-str op stale?))
      (is (false? (:ok? v)))
      (is (false? (:escalate? v)) "a human cannot approve around it")
      (is (= [:watchlist-stale-gate] (mapv :rule (:violations v)))))))

(deftest a-rejected-document-is-a-hold-and-an-unfinished-one-goes-to-a-human
  (let [v (policy/check clean-approve-request (assoc clean-proposal :ekyc-status :rejected))]
    (is (true? (:hard? v)))
    (is (= [:document-rejected-gate] (mapv :rule (:violations v)))))
  (doseq [status [:review nil]]
    (let [v (policy/check clean-approve-request (assoc clean-proposal :ekyc-status status))]
      (is (true? (:escalate? v)) (pr-str status))
      (is (false? (:ok? v))))))

(deftest a-real-subject-is-a-hold-while-legal-items-are-open
  (doseq [subject [{:subject/id "did:web:someone.test"} {} nil]]
    (is (= [:real-intake-frozen]
           (mapv :rule (:violations (policy/check (assoc clean-approve-request :subject subject) clean-proposal))))
        (pr-str subject))))
