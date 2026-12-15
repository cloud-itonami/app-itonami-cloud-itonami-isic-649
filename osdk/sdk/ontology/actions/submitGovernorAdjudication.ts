import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace submitGovernorAdjudication {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    accreditationClaimGate: {
      displayName: 'AccreditationClaimGate';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    adjudicationId: {
      displayName: 'AdjudicationId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    adjudicationVerdict: {
      displayName: 'AdjudicationVerdict';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    confidenceFloorBreached: {
      displayName: 'ConfidenceFloorBreached';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    entityId: {
      displayName: 'EntityId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    livenessRequiredGate: {
      displayName: 'LivenessRequiredGate';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    sanctionsHardGate: {
      displayName: 'SanctionsHardGate';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Record the VerificationGovernor policy evaluation result including sanctions-hard-gate, liveness-required-gate, and accreditation-claim-gate outcomes.
   */
  export interface Params {
    readonly accreditationClaimGate?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly adjudicationId: ActionParam.PrimitiveType<'string'>;

    readonly adjudicationVerdict?: ActionParam.PrimitiveType<'string'> | null;

    readonly confidenceFloorBreached?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly livenessRequiredGate: ActionParam.PrimitiveType<'boolean'>;

    readonly sanctionsHardGate: ActionParam.PrimitiveType<'boolean'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Record the VerificationGovernor policy evaluation result including sanctions-hard-gate, liveness-required-gate, and accreditation-claim-gate outcomes.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: submitGovernorAdjudication.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<submitGovernorAdjudication.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Record the VerificationGovernor policy evaluation result including sanctions-hard-gate, liveness-required-gate, and accreditation-claim-gate outcomes.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"boolean">} [accreditationClaimGate]
 * @param {ActionParam.PrimitiveType<"string">} adjudicationId
 * @param {ActionParam.PrimitiveType<"string">} [adjudicationVerdict]
 * @param {ActionParam.PrimitiveType<"boolean">} [confidenceFloorBreached]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} livenessRequiredGate
 * @param {ActionParam.PrimitiveType<"boolean">} sanctionsHardGate
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface submitGovernorAdjudication extends ActionDefinition<submitGovernorAdjudication.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'submitGovernorAdjudication';
    description: 'Record the VerificationGovernor policy evaluation result including sanctions-hard-gate, liveness-required-gate, and accreditation-claim-gate outcomes.';
    displayName: 'Submit Governor Adjudication';
    modifiedEntities: {
      GovernorAdjudication: {
        created: true;
        modified: false;
      };
    };
    parameters: submitGovernorAdjudication.ParamsDefinition;
    rid: 'ri.action.submit-governor-adjudication';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'submit-governor-adjudication';

    signatures: submitGovernorAdjudication.Signatures;
  };
  apiName: 'submitGovernorAdjudication';
  type: 'action';
  unsanitizedApiName: 'submit-governor-adjudication';
  osdkMetadata: typeof $osdkMetadata;
}

export const submitGovernorAdjudication: submitGovernorAdjudication = {
  apiName: 'submitGovernorAdjudication',
  type: 'action',
  unsanitizedApiName: 'submit-governor-adjudication',
  osdkMetadata: $osdkMetadata,
};
