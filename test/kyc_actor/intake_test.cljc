(ns kyc-actor.intake-test
  (:require [kotoba.test :refer [deftest is]]
            [kotoba.lang.text :as str]
            [kyc-actor.intake :as intake]))

(deftest the-freeze-lasts-as-long-as-the-document-has-open-items
  (let [document (slurp "docs/legal/data-handling.md")
        open-items (count (filter #(str/starts-with? % "- `[CONFIRM:") (str/split document #"\n")))]
    (is (= open-items (count intake/open-legal-items))
        "an item closed in the document or in the code alone changes nothing")
    (is (= (pos? open-items) (intake/frozen?)))))

(deftest only-example-subjects-are-accepted-while-frozen
  (is (false? (intake/refused? {:subject/id "did:example:demo"})))
  (doseq [id ["did:web:someone.test" "did:examples:x" "DID:EXAMPLE:x" " did:example:x" "" nil 7]]
    (is (true? (intake/refused? {:subject/id id})) (pr-str id)))
  (with-redefs [intake/open-legal-items []]
    (is (false? (intake/refused? {:subject/id "did:web:someone.test"})))))
