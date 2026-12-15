import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});
export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode.",
});
export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress posture (false by default).",
});
export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance state.",
});

export const domainGovernedArtifact = defineInterface({
  apiName: "DomainGovernedArtifact",
  displayName: "DomainGovernedArtifact",
  description: "Common governed interface for cloud-itonami/app-itonami-cloud-itonami-isic-649 under ADR-2608130100 and ADR-0093.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: domainGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objVerificationCase = defineObject({
  apiName: "VerificationCase",
  displayName: "Verification Case",
  pluralDisplayName: "Verification Cases",
  description: "A single identity-verification request that traverses the full StateGraph pipeline from document intake through governor adjudication.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    caseId: str(),
    subjectName: str(),
    documentType: str(),
    submittedAt: ts(),
    currentPhase: str(),
    isEscalated: bool(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objDocumentRecord = defineObject({
  apiName: "DocumentRecord",
  displayName: "Document Record",
  pluralDisplayName: "Document Records",
  description: "An identity document artifact processed through MRZ decoding and checksum validation per ICAO 9303.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    documentId: str(),
    mrzDecoded: bool(),
    checksumValid: bool(),
    issuingCountry: str(),
    documentNumber: str(),
    processedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objBiometricProfile = defineObject({
  apiName: "BiometricProfile",
  displayName: "Biometric Profile",
  pluralDisplayName: "Biometric Profiles",
  description: "Biometric data artifact capturing liveness detection and face-match results from verification engines.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    profileId: str(),
    livenessResult: str(),
    faceMatchScore: dbl(),
    livenessEngine: str(),
    faceMatchEngine: str(),
    capturedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objWatchlistScreening = defineObject({
  apiName: "WatchlistScreening",
  displayName: "Watchlist Screening",
  pluralDisplayName: "Watchlist Screenings",
  description: "Sanctions and watchlist screening result against OFAC SDN and UN Consolidated List.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    screeningId: str(),
    ofacMatch: bool(),
    unListMatch: bool(),
    pepFlag: bool(),
    screeningEngine: str(),
    screenedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objGovernorAdjudication = defineObject({
  apiName: "GovernorAdjudication",
  displayName: "Governor Adjudication",
  pluralDisplayName: "Governor Adjudications",
  description: "Result of the independent VerificationGovernor policy evaluation including hard gates and confidence floors.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    adjudicationId: str(),
    sanctionsHardGate: bool(),
    livenessRequiredGate: bool(),
    accreditationClaimGate: bool(),
    confidenceFloorBreached: bool(),
    adjudicationVerdict: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objAuditLedgerEntry = defineObject({
  apiName: "AuditLedgerEntry",
  displayName: "Audit Ledger Entry",
  pluralDisplayName: "Audit Ledger Entrys",
  description: "Append-only immutable ledger entry recording a state transition or decision in the verification pipeline.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    ledgerEntryId: str(),
    caseId: str(),
    eventType: str(),
    actorId: str(),
    eventTimestamp: ts(),
    payloadHash: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkCaseDocumentRecord = defineLink({
  apiName: "caseDocumentRecord",
  one: {
    object: objVerificationCase,
    metadata: {
      apiName: "documentRecords",
      displayName: "documentRecords",
      pluralDisplayName: "documentRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objDocumentRecord,
    metadata: {
      apiName: "parentCase",
      displayName: "parentCase",
      pluralDisplayName: "parentCase",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkCaseBiometricProfile = defineLink({
  apiName: "caseBiometricProfile",
  one: {
    object: objVerificationCase,
    metadata: {
      apiName: "biometricProfiles",
      displayName: "biometricProfiles",
      pluralDisplayName: "biometricProfiles",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objBiometricProfile,
    metadata: {
      apiName: "parentCase",
      displayName: "parentCase",
      pluralDisplayName: "parentCase",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkCaseWatchlistScreening = defineLink({
  apiName: "caseWatchlistScreening",
  one: {
    object: objVerificationCase,
    metadata: {
      apiName: "watchlistScreenings",
      displayName: "watchlistScreenings",
      pluralDisplayName: "watchlistScreenings",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objWatchlistScreening,
    metadata: {
      apiName: "parentCase",
      displayName: "parentCase",
      pluralDisplayName: "parentCase",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkCaseGovernorAdjudication = defineLink({
  apiName: "caseGovernorAdjudication",
  one: {
    object: objVerificationCase,
    metadata: {
      apiName: "governorAdjudications",
      displayName: "governorAdjudications",
      pluralDisplayName: "governorAdjudications",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objGovernorAdjudication,
    metadata: {
      apiName: "parentCase",
      displayName: "parentCase",
      pluralDisplayName: "parentCase",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkCaseAuditLedgerEntry = defineLink({
  apiName: "caseAuditLedgerEntry",
  one: {
    object: objVerificationCase,
    metadata: {
      apiName: "auditLedgerEntries",
      displayName: "auditLedgerEntries",
      pluralDisplayName: "auditLedgerEntries",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAuditLedgerEntry,
    metadata: {
      apiName: "parentCase",
      displayName: "parentCase",
      pluralDisplayName: "parentCase",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const actionInitiateVerificationCase = defineCreateObjectAction({
  objectType: objVerificationCase,
  apiName: "initiate-verification-case",
  displayName: "Initiate Verification Case",
  description: "Create a new verification case from a submitted identity document, initializing the StateGraph at the intake phase.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    caseId: reqStr(),
    subjectName: reqStr(),
    documentType: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionAdvanceVerificationPhase = defineCreateObjectAction({
  objectType: objVerificationCase,
  apiName: "advance-verification-phase",
  displayName: "Advance Verification Phase",
  description: "Transition the verification case to the next phase in the StateGraph pipeline (mrz, liveness, face-match, watchlist, governor, approval, complete).",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    caseId: reqStr(),
    subjectName: reqStr(),
    documentType: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionSubmitGovernorAdjudication = defineCreateObjectAction({
  objectType: objGovernorAdjudication,
  apiName: "submit-governor-adjudication",
  displayName: "Submit Governor Adjudication",
  description: "Record the VerificationGovernor policy evaluation result including sanctions-hard-gate, liveness-required-gate, and accreditation-claim-gate outcomes.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    adjudicationId: reqStr(),
    sanctionsHardGate: reqBool(),
    livenessRequiredGate: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionApproveEscalatedCase = defineCreateObjectAction({
  objectType: objVerificationCase,
  apiName: "approve-escalated-case",
  displayName: "Approve Escalated Case",
  description: "Human-in-the-loop approval of a case that was escalated by the governor due to confidence floor breach or PEP flag.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    caseId: reqStr(),
    subjectName: reqStr(),
    documentType: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionAppendAuditLedgerEntry = defineCreateObjectAction({
  objectType: objAuditLedgerEntry,
  apiName: "append-audit-ledger-entry",
  displayName: "Append Audit Ledger Entry",
  description: "Append an immutable entry to the audit ledger recording a state transition, engine result, or human decision.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    ledgerEntryId: reqStr(),
    caseId: reqStr(),
    eventType: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
