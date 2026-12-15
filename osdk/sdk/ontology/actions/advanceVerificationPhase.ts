import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace advanceVerificationPhase {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    caseId: {
      displayName: 'CaseId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    currentPhase: {
      displayName: 'CurrentPhase';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    documentType: {
      displayName: 'DocumentType';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
    isEscalated: {
      displayName: 'IsEscalated';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    subjectName: {
      displayName: 'SubjectName';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    submittedAt: {
      displayName: 'SubmittedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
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
   * Transition the verification case to the next phase in the StateGraph pipeline (mrz, liveness, face-match, watchlist, governor, approval, complete).
   */
  export interface Params {
    readonly caseId: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly currentPhase?: ActionParam.PrimitiveType<'string'> | null;

    readonly documentType: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isEscalated?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly subjectName: ActionParam.PrimitiveType<'string'>;

    readonly submittedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Transition the verification case to the next phase in the StateGraph pipeline (mrz, liveness, face-match, watchlist, governor, approval, complete).
     */
    applyAction<OP extends ApplyActionOptions>(
      args: advanceVerificationPhase.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<advanceVerificationPhase.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Transition the verification case to the next phase in the StateGraph pipeline (mrz, liveness, face-match, watchlist, governor, approval, complete).
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} caseId
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} [currentPhase]
 * @param {ActionParam.PrimitiveType<"string">} documentType
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} [isEscalated]
 * @param {ActionParam.PrimitiveType<"string">} subjectName
 * @param {ActionParam.PrimitiveType<"timestamp">} [submittedAt]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface advanceVerificationPhase extends ActionDefinition<advanceVerificationPhase.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'advanceVerificationPhase';
    description: 'Transition the verification case to the next phase in the StateGraph pipeline (mrz, liveness, face-match, watchlist, governor, approval, complete).';
    displayName: 'Advance Verification Phase';
    modifiedEntities: {
      VerificationCase: {
        created: true;
        modified: false;
      };
    };
    parameters: advanceVerificationPhase.ParamsDefinition;
    rid: 'ri.action.advance-verification-phase';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'advance-verification-phase';

    signatures: advanceVerificationPhase.Signatures;
  };
  apiName: 'advanceVerificationPhase';
  type: 'action';
  unsanitizedApiName: 'advance-verification-phase';
  osdkMetadata: typeof $osdkMetadata;
}

export const advanceVerificationPhase: advanceVerificationPhase = {
  apiName: 'advanceVerificationPhase',
  type: 'action',
  unsanitizedApiName: 'advance-verification-phase',
  osdkMetadata: $osdkMetadata,
};
