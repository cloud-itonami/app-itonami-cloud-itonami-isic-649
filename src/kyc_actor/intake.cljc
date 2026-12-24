(ns kyc-actor.intake
  "Whether this actor may take in a real person's data. It may not while any
   [CONFIRM] item in docs/legal/data-handling.md is open. Until then only
   subjects under did:example: -- identifiers reserved for examples, which name
   nobody -- are accepted."
  (:require [kotoba.lang.text :as str]))

(def open-legal-items
  "One id per open [CONFIRM] item, in the document's order. Removing one is a
   decision of the owner with counsel; the test compares this list with the
   document, so neither can change alone."
  [:minor-protection
   :retention-period
   :legal-basis
   :screening-notice
   :hold-responsibility
   :privacy-policy-and-terms])

(defn frozen? [] (boolean (seq open-legal-items)))

(defn example-subject? [subject]
  (let [id (:subject/id subject)]
    (and (string? id) (str/starts-with? id "did:example:"))))

(defn refused? [subject] (and (frozen?) (not (example-subject? subject))))
