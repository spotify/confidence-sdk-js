import { Schema } from './Schema';
import { Value } from './Value';
import { base64FromBytes } from './base64';
import { TypeMismatchError } from './error';
import { publishFlagEvaluation } from './flag-evaluation-global';
import { FlagEvaluation } from './flags';
import { ResolveFlagsResponse } from './generated/confidence/flags/resolver/v1/api';
import { ResolveReason } from './generated/confidence/flags/resolver/v1/types';

const FLAG_PREFIX = 'flags/';

export interface FlagResolution {
  readonly state: 'READY' | 'ERROR';
  readonly context: Value.Struct;
  // readonly flagNames:string[]
  evaluate<T extends Value>(path: string, defaultValue: T): FlagEvaluation.Resolved<T>;
}

export namespace FlagResolution {
  export function ready(
    context: Value.Struct,
    response: ResolveFlagsResponse,
    applier?: Applier,
    onEvaluation?: EvaluationObserver,
  ): FlagResolution {
    return new ReadyFlagResolution(context, response, applier, onEvaluation);
  }

  export function failed(
    context: Value.Struct,
    code: FlagEvaluation.ErrorCode,
    message: string,
    onEvaluation?: EvaluationObserver,
  ): FlagResolution {
    return new FailedFlagResolution(context, code, message, onEvaluation);
  }
}

type ResolvedFlag = {
  schema: Schema;
  value: Value.Struct;
  variant: string;
  reason:
    | 'UNSPECIFIED'
    | 'MATCH'
    | 'NO_SEGMENT_MATCH'
    | 'NO_TREATMENT_MATCH'
    | 'FLAG_ARCHIVED'
    | 'TARGETING_KEY_ERROR'
    | 'MATERIALIZATION_NOT_SUPPORTED'
    | 'ERROR';
  shouldApply: boolean;
  assignmentOrigin: string;
};

export type Applier = (flagName: string) => void;
export type EvaluationObserver = (evaluation: FlagEvaluation.Resolved<Value>) => void;

export class ReadyFlagResolution implements FlagResolution {
  private readonly flags: Map<string, ResolvedFlag> = new Map();
  readonly resolveToken: string;
  declare state: 'READY';

  constructor(
    readonly context: Value.Struct,
    resolveResponse: ResolveFlagsResponse,
    private readonly applier?: Applier,
    private readonly onEvaluation?: EvaluationObserver,
  ) {
    for (const resolvedFlag of resolveResponse.resolvedFlags) {
      const { flag, variant, value, reason, flagSchema, assignmentOrigin } = resolvedFlag;
      const name = flag.slice(FLAG_PREFIX.length);

      const schema = flagSchema ? Schema.parse({ structSchema: flagSchema }) : Schema.ANY;
      this.flags.set(name, {
        schema,
        value: value! as Value.Struct,
        variant,
        reason: toEvaluationReason(reason),
        assignmentOrigin,
        set shouldApply(value) {
          resolvedFlag.shouldApply = value;
        },
        get shouldApply() {
          return resolvedFlag.shouldApply;
        },
      });
    }
    this.resolveToken = base64FromBytes(resolveResponse.resolveToken);
  }

  evaluate<T extends Value>(path: string, defaultValue: T): FlagEvaluation.Resolved<T> {
    let result: FlagEvaluation.Resolved<T>;
    try {
      const [name, ...steps] = path.split('.');
      const flag = this.flags.get(name);
      if (!flag) {
        this.applier?.('');
        result = {
          reason: 'ERROR',
          value: defaultValue,
          errorCode: 'FLAG_NOT_FOUND',
          errorMessage: `Flag "${name}" not found`,
        };
        this.onEvaluation?.(result);
        return result;
      }
      const reason = flag.reason;
      if (reason === 'ERROR') throw new Error('Unknown resolve error');

      this.applier?.(flag.shouldApply ? name : '');
      if (flag.shouldApply) {
        flag.shouldApply = false;
      }

      if (reason !== 'MATCH') {
        result = {
          reason,
          value: defaultValue,
        };
        this.onEvaluation?.(result);
        return result;
      }

      const rawValue = TypeMismatchError.hoist(name, () => Value.get(flag.value, ...steps));

      const schema = flag.schema.get(...steps);
      TypeMismatchError.hoist(['defaultValue', ...steps], () => {
        schema.assertAssignsTo(defaultValue);
      });

      const value = (rawValue === null || rawValue === undefined ? defaultValue : rawValue) as T;

      publishFlagEvaluation(FLAG_PREFIX + name, flag.variant, flag.assignmentOrigin);

      result = {
        reason,
        value,
        variant: flag.variant,
      };
    } catch (e: any) {
      result = {
        reason: 'ERROR',
        value: defaultValue,
        errorCode: e instanceof TypeMismatchError ? 'TYPE_MISMATCH' : 'GENERAL',
        errorMessage: e.message ?? 'Unknown error',
      };
    }
    this.onEvaluation?.(result);
    return result;
  }
}

ReadyFlagResolution.prototype.state = 'READY';

export class FailedFlagResolution implements FlagResolution {
  declare state: 'ERROR';
  constructor(
    readonly context: Value.Struct,
    readonly code: FlagEvaluation.ErrorCode,
    readonly message: string,
    private readonly onEvaluation?: EvaluationObserver,
  ) {}

  evaluate<T extends Value>(_path: string, defaultValue: T): FlagEvaluation.Resolved<T> {
    const result: FlagEvaluation.Resolved<T> = {
      reason: 'ERROR',
      value: defaultValue,
      errorCode: this.code,
      errorMessage: this.message,
    };
    this.onEvaluation?.(result);
    return result;
  }
}
FailedFlagResolution.prototype.state = 'ERROR';

function toEvaluationReason(reason: ResolveReason): Exclude<FlagEvaluation<unknown>['reason'], 'PENDING'> {
  switch (reason) {
    case ResolveReason.RESOLVE_REASON_UNSPECIFIED:
      return 'UNSPECIFIED';
    case ResolveReason.RESOLVE_REASON_MATCH:
      return 'MATCH';
    case ResolveReason.RESOLVE_REASON_NO_SEGMENT_MATCH:
      return 'NO_SEGMENT_MATCH';
    case ResolveReason.RESOLVE_REASON_NO_TREATMENT_MATCH:
      return 'NO_TREATMENT_MATCH';
    case ResolveReason.RESOLVE_REASON_FLAG_ARCHIVED:
      return 'FLAG_ARCHIVED';
    case ResolveReason.RESOLVE_REASON_TARGETING_KEY_ERROR:
      return 'TARGETING_KEY_ERROR';
    case ResolveReason.RESOLVE_REASON_ERROR:
      return 'ERROR';
    case ResolveReason.RESOLVE_REASON_UNRECOGNIZED_TARGETING_RULE:
      // The flag could not be evaluated at all, so the caller is getting a
      // default: that is an ERROR from the caller's perspective.
      return 'ERROR';
    case ResolveReason.RESOLVE_REASON_MATERIALIZATION_NOT_SUPPORTED:
      return 'MATERIALIZATION_NOT_SUPPORTED';
    default:
      return 'UNSPECIFIED';
  }
}
