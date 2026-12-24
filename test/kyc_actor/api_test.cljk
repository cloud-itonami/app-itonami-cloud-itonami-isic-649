(ns kyc-actor.api-test
  (:require [kotoba.test :refer [deftest is]]
            [kotoba.lang.text :as str]
            [langgraph.checkpoint :as cp]
            [kyc-actor.api :as api]
            [kyc-actor.operation :as op]
            [kyc-actor.store :as store]
            [kyc-actor.verifier :as verifier]))

(defn- fresh [] (let [s (store/mem-store)] [s (op/build s {:verifier (verifier/mock-verifier)})]))

(deftest every-response-carries-the-disclosures-block
  (let [[s _actor] (fresh)
        r (api/create-case! s "c1" {:subject/id "did:example:x"} 0)]
    (is (= api/disclosures (:disclosures r)))
    (is (= :none (get-in r [:disclosures :regulatory-accreditation])))))

(deftest create-and-status-round-trip
  (let [[s _actor] (fresh)]
    (api/create-case! s "c1" {:subject/id "did:example:x"} 0)
    (let [status (api/case-status s "c1")]
      (is (true? (:ok status)))
      (is (= :intake (:status status))))))

(deftest status-of-unknown-case-is-honest-not-found
  (let [[s _actor] (fresh)]
    (is (false? (:ok (api/case-status s "nope"))))
    (is (= :case-not-found (:error (api/case-status s "nope"))))))

(deftest submit-evidence-then-request-verification-clean-case-commits
  (let [[s actor] (fresh)]
    (api/create-case! s "case-clean-1" {:subject/id "did:example:x" :subject/name "Clean"} 0)
    (api/submit-evidence! s "case-clean-1" :document-ocr "ref-1" {:mrz-lines []} 0)
    (let [result (api/request-verification! actor s "case-clean-1" {:subject/id "did:example:x" :subject/name "Clean"})]
      (is (= :commit (:status result))))
    (is (= :approved (:status (api/case-status s "case-clean-1"))))))

(deftest request-verification-sanctioned-case-holds
  (let [[s actor] (fresh)]
    (api/create-case! s "case-sanctioned-1" {:subject/id "did:example:bad"} 0)
    (let [result (api/request-verification! actor s "case-sanctioned-1" {:subject/id "did:example:bad"})]
      (is (= :hold (:status result))))))

(deftest dispute-escalates-then-resume-approval-commits
  (let [[s actor] (fresh)]
    (api/create-case! s "case-clean-1" {:subject/id "did:example:x"} 0)
    (let [result (api/dispute! actor s "case-clean-1" {:subject/id "did:example:x"})]
      (is (true? (:pending-approval? result)))
      (is (= :escalated (:status result))))
    (let [resumed (api/resume-approval! actor "case-clean-1" true "reviewer-1")]
      (is (= :commit (:status resumed))))))

(deftest case-audit-only-returns-this-cases-facts
  (let [[s actor] (fresh)]
    (api/create-case! s "case-clean-1" {:subject/id "did:example:x"} 0)
    (api/create-case! s "case-sanctioned-1" {:subject/id "did:example:bad"} 0)
    (api/request-verification! actor s "case-clean-1" {:subject/id "did:example:x"})
    (api/request-verification! actor s "case-sanctioned-1" {:subject/id "did:example:bad"})
    (let [audit (api/case-audit s "case-clean-1")]
      (is (every? #(= "case-clean-1" (:case-id %)) (:audit audit)))
      (is (seq (:audit audit))))))

(deftest a-real-subject-is-refused-and-nothing-is-stored
  (let [[s actor] (fresh)]
    (doseq [subject [{:subject/id "did:web:someone.test" :subject/name "Someone"}
                     {:subject/id "did:example" :subject/name "Someone"}
                     {:subject/name "Someone"}
                     nil]]
      (let [r (api/create-case! s "case-clean-1" subject 0)]
        (is (false? (:ok r)) (pr-str subject))
        (is (= :real-intake-frozen (:error r)))))
    (is (empty? (store/all-cases s)))
    (is (false? (:ok (api/submit-evidence! s "case-clean-1" :document-ocr "r" {:mrz-lines []} 0))))
    (is (empty? (store/all-cases s)))
    (is (= :hold (:status (api/request-verification! actor s "case-clean-1" {:subject/id "did:web:someone.test"}))))))

(deftest evidence-content-is-gone-after-the-decision-and-the-record-stays
  (doseq [[id status] [["case-clean-1" :commit] ["case-sanctioned-1" :hold]]]
    (let [s (store/mem-store)
          checkpoints (cp/mem-checkpointer)
          actor (op/build s {:verifier (verifier/mock-verifier) :checkpointer checkpoints})
          subject {:subject/id "did:example:x"}
          secret "RAW-DOCUMENT-CONTENT"]
      (api/create-case! s id subject 0)
      (api/submit-evidence! s id :document-ocr "ref-1" {:mrz-lines [secret]} 0)
      (is (str/includes? (pr-str (store/case-by-id s id)) secret) "held while the case is open")
      (is (= status (:status (api/request-verification! actor s id subject))))
      (is (= {:document-ocr {:evidence-ref "ref-1"}} (:case/evidence (store/case-by-id s id))))
      (is (not (str/includes? (pr-str (store/ledger s)) secret)))
      (is (not (str/includes? (pr-str (cp/-list-checkpoints checkpoints id)) secret))
          "the checkpointer keeps every graph state, so it must never have seen it")
      (let [before (store/ledger s)]
        (is (seq before))
        (store/update-case! s id store/purge-evidence-content)
        (is (= before (store/ledger s)) "purging evidence does not touch the decision record")))))

(deftest evidence-stays-while-a-human-still-has-to-decide
  (let [[s actor] (fresh)
        subject {:subject/id "did:example:x"}]
    (api/create-case! s "case-clean-1" subject 0)
    (api/submit-evidence! s "case-clean-1" :document-ocr "ref-1" {:mrz-lines ["M"]} 0)
    (api/dispute! actor s "case-clean-1" subject)
    (is (some? (get-in (store/case-by-id s "case-clean-1") [:case/evidence :document-ocr :content])))
    (api/resume-approval! actor "case-clean-1" false "reviewer-1")
    (is (nil? (get-in (store/case-by-id s "case-clean-1") [:case/evidence :document-ocr :content])))))
