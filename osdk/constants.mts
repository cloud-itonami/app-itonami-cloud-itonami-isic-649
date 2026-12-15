export const REPO_FULL_NAME = "cloud-itonami/app-itonami-cloud-itonami-isic-649" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-cloud-itonami-isic-649-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.itonamiekycamlverification" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiCloudItonamiIsic649" as const;
export const ONTOLOGY_DISPLAY_NAME = "Digital Identity Verification Actor" as const;
export const ONTOLOGY_SUMMARY = "Governed ontology for a deterministic eKYC/AML verification pipeline that fans out to MRZ, face-liveness, face-match, and watchlist-screening engines, censors results through an independent Verificati" as const;
export const INTERFACE_API_NAME = "DomainGovernedArtifact" as const;
export const SDK_PACKAGE_NAME = "@itonami/itonami-ekyc-aml-verification-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "VerificationCase": "entityId",
  "DocumentRecord": "entityId",
  "BiometricProfile": "entityId",
  "WatchlistScreening": "entityId",
  "GovernorAdjudication": "entityId",
  "AuditLedgerEntry": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "initiate-verification-case": {
    "objectType": "VerificationCase",
    "primaryKey": "entityId"
  },
  "advance-verification-phase": {
    "objectType": "VerificationCase",
    "primaryKey": "entityId"
  },
  "submit-governor-adjudication": {
    "objectType": "GovernorAdjudication",
    "primaryKey": "entityId"
  },
  "approve-escalated-case": {
    "objectType": "VerificationCase",
    "primaryKey": "entityId"
  },
  "append-audit-ledger-entry": {
    "objectType": "AuditLedgerEntry",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
