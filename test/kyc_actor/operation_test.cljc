(ns kyc-actor.operation-test
  (:require [kotoba.test :refer [deftest is]]
            [langgraph.graph :as g]
            [kyc-actor.operation :as op]
            [kyc-actor.store :as store]
            [kyc-actor.verifier :as verifier]
            [watchlist.model :as watchlist-model]
            [watchlist.ports :as watchlist-ports]))

(defn- fresh-actor [] (op/build (store/mem-store) {:verifier (verifier/mock-verifier)}))

(defn- clean-request [case-id]
  {:op :case/approve :case-id case-id
   :subject {:subject/id "did:example:clean" :subject/name "Clean Subject"}
   :evidence {:refs {} :content-by-ref {}}})

(deftest phase-3-clean-case-auto-commits
  (let [actor (fresh-actor)
        res (g/run* actor {:request (clean-request "case-clean-1") :context {:phase 3}} {:thread-id "t1"})]
    (is (not= :interrupted (:status res)))
    (is (= :commit (get-in res [:state :disposition])))))

(deftest sanctioned-case-hard-holds-regardless-of-phase
  (let [actor (fresh-actor)
        request (assoc (clean-request "case-sanctioned-1") :subject {:subject/id "did:example:bad"})
        res (g/run* actor {:request request :context {:phase 3}} {:thread-id "t2"})]
    (is (not= :interrupted (:status res)) "a HARD violation never reaches human approval")
    (is (= :hold (get-in res [:state :disposition])))
    (is (= :sanctions-hard-gate (get-in res [:state :verdict :violations 0 :rule])))))

(deftest sanctioned-case-cannot-be-overridden-by-approval-since-it-never-escalates
  (let [actor (fresh-actor)
        request (assoc (clean-request "case-sanctioned-2") :subject {:subject/id "did:example:bad"})
        res (g/run* actor {:request request :context {:phase 3}} {:thread-id "t3"})]
    ;; even attempting to resume with an approval on a HARD-held thread
    ;; does nothing useful -- there was no interrupt to resume from.
    (is (= :hold (get-in res [:state :disposition])))))

(deftest correction-request-always-escalates-then-can-be-approved
  (let [actor (fresh-actor)
        request {:op :correction/request :case-id "case-clean-1"
                  :subject {:subject/id "did:example:clean"}
                  :evidence {:refs {} :content-by-ref {}}}
        res (g/run* actor {:request request :context {:phase 3}} {:thread-id "t4"})]
    (is (= :interrupted (:status res)))
    (is (= :data-subject-dispute (-> res :state :audit last :reason)))
    (let [res2 (g/run* actor {:approval {:status :approved :by "reviewer-1"}} {:thread-id "t4" :resume? true})]
      (is (= :commit (get-in res2 [:state :disposition]))))))

(deftest correction-request-rejected-approval-holds
  (let [actor (fresh-actor)
        request {:op :correction/request :case-id "case-clean-1"
                  :subject {:subject/id "did:example:clean"}
                  :evidence {:refs {} :content-by-ref {}}}
        res (g/run* actor {:request request :context {:phase 3}} {:thread-id "t5"})]
    (is (= :interrupted (:status res)))
    (let [res2 (g/run* actor {:approval {:status :rejected :by "reviewer-1"}} {:thread-id "t5" :resume? true})]
      (is (= :hold (get-in res2 [:state :disposition]))))))

(deftest phase-0-read-only-holds-every-approve
  (let [actor (fresh-actor)
        res (g/run* actor {:request (clean-request "case-clean-1") :context {:phase 0}} {:thread-id "t6"})]
    (is (= :hold (get-in res [:state :disposition])))))

(deftest phase-1-clean-case-escalates-not-auto-commits
  (let [actor (fresh-actor)
        res (g/run* actor {:request (clean-request "case-clean-1") :context {:phase 1}} {:thread-id "t7"})]
    (is (= :interrupted (:status res)))
    (is (= :phase-approval (-> res :state :audit last :reason)))))

(deftest commit-writes-case-status-and-ledger
  (let [db (store/mem-store)
        _ (store/create-case! db (store/new-case "case-clean-1" {:subject/id "x"} {:created-at 0}))
        actor (op/build db {:verifier (verifier/mock-verifier)})
        _ (g/run* actor {:request (clean-request "case-clean-1") :context {:phase 3}} {:thread-id "t8"})]
    (is (= :approved (:case/status (store/case-by-id db "case-clean-1"))))
    (is (= :committed (:t (last (store/ledger db)))))))

(deftest hold-writes-case-status-and-ledger
  (let [db (store/mem-store)
        _ (store/create-case! db (store/new-case "case-sanctioned-1" {:subject/id "x"} {:created-at 0}))
        actor (op/build db {:verifier (verifier/mock-verifier)})
        request (assoc (clean-request "case-sanctioned-1") :subject {:subject/id "did:example:bad"})
        _ (g/run* actor {:request request :context {:phase 3}} {:thread-id "t9"})]
    (is (= :held (:case/status (store/case-by-id db "case-sanctioned-1"))))
    (is (= :policy-hold (:t (last (store/ledger db)))))))

(defn- fixed-verifier [proposal calls]
  (reify verifier/IVerifier
    (-verify [_ _] (swap! calls inc) proposal)))

(def ^:private clean-proposal
  {:confidence 0.99 :ekyc-status :verified :liveness-status :verified
   :watchlist-tier nil :watchlist-stale? false :pep? false :summary "ok"})

(defn- run-case [verifier request phase]
  (let [db (store/mem-store)]
    (store/create-case! db (store/new-case (:case-id request) (:subject request) {:created-at 0}))
    {:db db
     :res (g/run* (op/build db {:verifier verifier}) {:request request :context {:phase phase}} {:thread-id "t"})}))

(deftest a-stale-watchlist-holds-the-case-in-every-phase
  (doseq [phase [1 2 3]
          op [:case/approve :correction/request]]
    (let [{:keys [db res]} (run-case (fixed-verifier (assoc clean-proposal :watchlist-stale? true) (atom 0))
                                     (assoc (clean-request "c") :op op) phase)]
      (is (not= :interrupted (:status res)) "it is not put to a human for approval")
      (is (= :hold (get-in res [:state :disposition])))
      (is (= :held (:case/status (store/case-by-id db "c"))))
      (is (= [:watchlist-stale-gate] (:basis (last (store/ledger db))))))))

(deftest the-real-verifier-with-an-old-sanctions-list-cannot-approve
  (let [now 1700000000000
        index (reify watchlist-ports/IWatchlistIndex
                (entities [_] [])
                (manifests [_] [(watchlist-model/list-manifest
                                 :ofac-sdn {:fetched-at (- now (* 30 86400000)) :entity-count 1})]))
        {:keys [db res]} (run-case (verifier/real-verifier index (constantly now)) (clean-request "c") 3)]
    (is (= :hold (get-in res [:state :disposition])))
    (is (contains? (set (:basis (last (store/ledger db)))) :watchlist-stale-gate))))

(deftest a-real-subject-never-reaches-the-verifier
  (let [calls (atom 0)
        request (assoc (clean-request "c") :subject {:subject/id "did:web:someone.test" :subject/name "Someone"})
        {:keys [db res]} (run-case (fixed-verifier clean-proposal calls) request 3)]
    (is (= 0 @calls))
    (is (= :hold (get-in res [:state :disposition])))
    (is (contains? (set (:basis (last (store/ledger db)))) :real-intake-frozen))))
