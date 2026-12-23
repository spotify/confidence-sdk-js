import { FetchingFlagResolverClient, FlagResolverClient, PendingResolution, ResolveError } from './FlagResolverClient';
import { EventSenderEngine } from './EventSenderEngine';
import { Value } from './Value';
import { EventData, EventSender } from './events';
import { Context } from './context';
import { Logger } from './logger';
import { FlagEvaluation, FlagResolver, State, StateObserver } from './flags';
import { SdkId } from './generated/confidence/flags/resolver/v1/types';
import { Trackable } from './Trackable';
import { Closer } from './Closer';
import { Subscribe, Observer, subject, changeObserver } from './observing';
import { WaitUntil } from './types';
import { FlagResolution } from './FlagResolution';
import { AccessiblePromise } from './AccessiblePromise';
import { EvaluationObserver } from './FlagResolution';
import { Telemetry, TraceConsumer } from './Telemetry';
import {
  LibraryTraces_Library,
  LibraryTraces_TraceId,
  LibraryTraces_Trace_EvaluationTrace,
  LibraryTraces_Trace_EvaluationTrace_EvaluationErrorCode,
  LibraryTraces_Trace_EvaluationTrace_EvaluationReason,
} from './generated/confidence/telemetry/v1/telemetry';
import { SimpleFetch } from './fetch-util';
import { CacheOptions, CacheProvider, FlagCache } from './flag-cache';
import { utf8ToBase64 } from './utils';

type EvaluationTrace = Omit<LibraryTraces_Trace_EvaluationTrace, '$type'>;

/**
 * Confidence options, to be used for easier initialization of Confidence
 * @public
 *  */
export interface ConfidenceOptions {
  /** Client secret, to be found in Confidence console*/
  clientSecret: string;
  /** Region in which Confidence will operate */
  region?: 'eu' | 'us';
  /** Environment: can be either client of backend */
  environment: 'client' | 'backend';
  /** Fetch implementation */
  fetchImplementation?: SimpleFetch;
  /** Resolve timeout */
  timeout: number;
  /** Debug logger */
  logger?: Logger;
  /** Sets an alternative base URL for all network requests */
  baseUrl?: string;
  /** Sets an alternative resolve url */
  resolveBaseUrl?: string;
  /** Sets an alternative apply url */
  applyBaseUrl?: string;
  /** Sets an alternative events url */
  eventBaseUrl?: string;
  /** Disable telemetry */
  disableTelemetry?: boolean;
  /** Allows you to debounce the apply message. Set in ms. 0 is treated as synchronous */
  applyDebounce?: number;
  /**
   * A function that, if supplied, will be used by Confidence to register asynchronous side-effects, such as logging exposure.
   * This is particularly useful in serverless environments where you need to ensure certain operations complete before the environment is reclaimed.
   */
  waitUntil?: WaitUntil;
  /**
   * Configuration options for the Confidence SDK's flag caching system.
   * @see {@link CacheOptions}
   */
  cache?: CacheOptions;
  /**
   * @internal
   * Used by Confidence integration libraries (e.g. OpenFeature providers) to tag telemetry.
   * Not intended for direct use by application code.
   */
  library?: 'openfeature' | 'react';
  context?: Context;
  /**
   * Top-level context keys that are sent when resolving flags but left out of tracked events,
   * for example personal data used only for targeting, such as `['email', 'name']`.
   */
  privateContextKeys?: string[];
}

/**
 * Confidence configuration
 */
export interface Configuration extends ConfidenceOptions {
  /** Debug logger */
  readonly logger: Logger;
  /** Event Sender Engine
   * @internal */
  readonly eventSenderEngine: EventSenderEngine;
  /** Flag Resolver Client
   * @internal */
  readonly flagResolverClient: FlagResolverClient;
  /* @internal */
  readonly clientSecret: string;
  readonly cacheProvider: CacheProvider;
  /** @internal */
  readonly onClose?: () => void;
  /** @internal */
  readonly staleFlagTraceConsumer: TraceConsumer;
  /** @internal */
  readonly emitEvaluationTrace: (trace: EvaluationTrace) => void;
}

/**
 * Class containing main Confidence APIs
 * @public
 */
export class Confidence implements EventSender, Trackable, FlagResolver {
  /** Internal Confidence configurations */
  readonly config: Configuration;
  private readonly parent?: Confidence;
  private _context: Map<string, Value>;
  private contextChanged?: Observer<string[]>;

  /**
   * Emits Closers on context change
   * @internal */
  readonly contextChanges: Subscribe<string[]>;

  private currentFlags?: FlagResolution;
  private pendingFlags?: PendingResolution<void>;

  private readonly flagStateSubject: Subscribe<State>;

  /** @internal */
  constructor({ context = {}, ...config }: Configuration, parent?: Confidence) {
    this.config = config;
    this.parent = parent;
    this._context = new Map(Object.entries(context));
    this.contextChanges = subject(observer => {
      let parentSubscription: Closer | void;
      if (parent) {
        parentSubscription = parent.contextChanges(keys => {
          const visibleKeys = keys.filter(key => !this._context.has(key));
          if (visibleKeys.length) observer(visibleKeys);
        });
      }
      this.contextChanged = observer;
      return () => {
        parentSubscription?.();
        this.contextChanged = undefined;
      };
    });

    this.flagStateSubject = subject(observer => {
      const reportState = () => observer(this.flagState);
      if (!this.currentFlags || !Value.equal(this.currentFlags.context, this.getContext())) {
        this.resolveFlags().then(reportState);
      }
      const close = this.contextChanges(() => {
        if (this.flagState === 'READY' || this.flagState === 'ERROR') observer('STALE');
        this.resolveFlags().then(reportState);
      });

      return () => {
        close();
        this.pendingFlags?.abort();
        this.pendingFlags = undefined;
      };
    });
  }

  /** Returns currently used environment */
  get environment(): string {
    return this.config.environment;
  }

  private sendEvent(name: string, data?: EventData): void {
    this.config.eventSenderEngine.send(this.eventContext(), name, data);
  }

  private eventContext(): Context {
    const context = this.getContext();
    const { privateContextKeys = [] } = this.config;
    if (privateContextKeys.length === 0) return context;
    const eventContext: Record<string, Value> = {};
    for (const key of Object.keys(context)) {
      if (!privateContextKeys.includes(key)) eventContext[key] = context[key];
    }
    return Object.freeze(eventContext);
  }

  private *contextEntries(): Iterable<[key: string, value: Value]> {
    if (this.parent) {
      // all parent entries except the ones child also has
      for (const entry of this.parent.contextEntries()) {
        if (!this._context.has(entry[0])) {
          yield entry;
        }
      }
    }
    // all child entries except undefined
    for (const entry of this._context.entries()) {
      if (typeof entry[1] !== 'undefined') {
        yield entry;
      }
    }
  }

  /** Returns context of the current Confidence instance */
  getContext(): Context {
    const context: Record<string, Value> = {};
    for (const [key, value] of this.contextEntries()) {
      context[key] = value;
    }
    return Object.freeze(context);
  }

  /** Set Confidence context */
  setContext(context: Context): boolean {
    const current = this.getContext();
    const changedKeys: string[] = [];
    for (const key of Object.keys(context)) {
      if (Value.equal(current[key], context[key])) continue;
      changedKeys.push(key);
      this._context.set(key, Value.clone(context[key]));
    }
    if (this.contextChanged && changedKeys.length > 0) {
      this.contextChanged(changedKeys);
    }
    return changedKeys.length > 0;
  }

  /** Clears context of current Confidence instance */
  clearContext(): void {
    const oldContext = this.getContext();
    this._context.clear();
    if (this.contextChanged) {
      const newContext = this.getContext();
      const unionKeys = Array.from(new Set([...Object.keys(oldContext), ...Object.keys(newContext)]));
      const changedKeys = unionKeys.filter(key => !Value.equal(oldContext[key], newContext[key]));
      if (changedKeys.length) this.contextChanged(changedKeys);
    }
  }

  /**
   * Creates a new Confidence instance with context
   * @param context - Confidence context
   * @returns Confidence instance
   */
  withContext(context: Context): Confidence {
    const child = new Confidence(this.config, this);
    child.setContext(context);
    // child.resolveFlags();
    return child;
  }

  /**
   * Tracks an event
   * @param name - event name
   * @param data - data to track */
  track(name: string, data?: EventData): void;
  /**
   * Sets up a Trackable.Manager to manage event tracking or context changes.
   * @param manager - event manager
   */
  track(manager: Trackable.Manager): Closer;
  /**
   * Tracks an event
   * @param nameOrManager - event name of event manager
   * @param data - data to track
   * @returns - Closer
   */
  track(nameOrManager: string | Trackable.Manager, data?: EventData): Closer | undefined {
    if (typeof nameOrManager === 'function') {
      return Trackable.setup(this, nameOrManager);
    }
    this.sendEvent(nameOrManager, data);
    return undefined;
  }

  /**
   * Immediately sends all queued events, skipping the debounce. Requests use `keepalive` so they can complete
   * even if the page navigates away right after, e.g. before an auth redirect.
   * @returns - a promise resolving to true if every queued event was uploaded successfully
   */
  flush(): Promise<boolean> {
    return this.config.eventSenderEngine.flush({ keepalive: true });
  }

  /** Resolves all flags in cache */
  protected resolveFlags(): AccessiblePromise<void> {
    const context = this.getContext();
    if (!this.pendingFlags || !Value.equal(this.pendingFlags.context, context)) {
      this.pendingFlags?.abort();
      const pending = this.config.flagResolverClient.resolve(context, []);
      this.pendingFlags = pending
        .then(resolution => {
          this.currentFlags = resolution;
        })
        .catch(e => {
          if (e.name !== 'AbortError') {
            this.config.logger.info?.('Resolve failed.', e);
          }
          // only set failed state if this resolve hasn't been superseded
          if (this.pendingFlags?.signal === pending.signal) {
            const errorCode: FlagEvaluation.ErrorCode = e instanceof ResolveError ? e.code : 'GENERAL';
            this.currentFlags = FlagResolution.failed(context, errorCode, e.message || 'Resolve failed');
          }
        });
    }
    if (this.pendingFlags.status !== 'pending') {
      this.pendingFlags = undefined;
      return AccessiblePromise.resolve();
    }
    return this.pendingFlags;
  }

  /**
   * Shows flag state
   * @returns flag state - READY, NOT_READY, STALE or ERROR
   */
  get flagState(): State {
    if (this.currentFlags) {
      if (this.pendingFlags?.status === 'pending') return 'STALE';
      return this.currentFlags.state;
    }
    return 'NOT_READY';
  }

  /** Subscribe to flag changes in Confidence */
  subscribe(onStateChange: StateObserver = () => {}): () => void {
    const observer = changeObserver(onStateChange);
    const close = this.flagStateSubject(observer);
    observer(this.flagState);
    return close;
  }

  private evaluateFlagAsync<T extends Value>(path: string, defaultValue: T): Promise<FlagEvaluation.Resolved<T>> {
    let close: () => void;
    return new Promise<FlagEvaluation.Resolved<T>>(resolve => {
      close = this.subscribe(state => {
        // when state is ready we can be sure currentFlags exist
        if (state === 'READY' || state === 'ERROR') {
          // evaluate() emits the evaluation trace via onEvaluation callback
          resolve(this.currentFlags!.evaluate(path, defaultValue));
        }
      });
    }).finally(close!);
  }

  /** Evaluates a flag */
  evaluateFlag(path: string, defaultValue: string): FlagEvaluation<string>;
  evaluateFlag(path: string, defaultValue: boolean): FlagEvaluation<boolean>;
  evaluateFlag(path: string, defaultValue: number): FlagEvaluation<number>;
  evaluateFlag<T extends Value>(path: string, defaultValue: T): FlagEvaluation<T>;
  evaluateFlag<T extends Value>(path: string, defaultValue: T): FlagEvaluation<T> {
    let evaluation: FlagEvaluation<T>;
    // resolveFlags might update state synchronously
    if (!this.currentFlags && !this.pendingFlags) this.resolveFlags();
    if (!this.currentFlags) {
      evaluation = {
        reason: 'ERROR',
        errorCode: 'NOT_READY',
        errorMessage: 'Flags are not yet ready',
        value: defaultValue,
      };
      this.config.emitEvaluationTrace({
        reason: LibraryTraces_Trace_EvaluationTrace_EvaluationReason.EVALUATION_REASON_ERROR,
        errorCode: LibraryTraces_Trace_EvaluationTrace_EvaluationErrorCode.EVALUATION_ERROR_CODE_PROVIDER_NOT_READY,
      });
    } else {
      this.showLoggerLink(path, this.getContext());
      // evaluate() emits the evaluation trace via onEvaluation callback
      evaluation = this.currentFlags.evaluate(path, defaultValue);
    }
    if (!this.currentFlags || !Value.equal(this.currentFlags.context, this.getContext())) {
      this.config.staleFlagTraceConsumer({});
      const then: PromiseLike<FlagEvaluation.Resolved<T>>['then'] = (onfulfilled?, onrejected?) =>
        this.evaluateFlagAsync(path, defaultValue).then(onfulfilled, onrejected);
      const staleEvaluation = {
        ...evaluation,
        then,
      };
      return staleEvaluation;
    }
    return evaluation;
  }

  /** Returns flag value for a given flag */
  getFlag(path: string, defaultValue: string): Promise<string>;
  getFlag(path: string, defaultValue: boolean): Promise<boolean>;
  getFlag(path: string, defaultValue: number): Promise<number>;
  getFlag<T extends Value>(path: string, defaultValue: T): Promise<T>;
  async getFlag<T extends Value>(path: string, defaultValue: any): Promise<T> {
    return (await this.evaluateFlag(path, defaultValue)).value;
  }

  private showLoggerLink(flag: string, context: Context) {
    const data = {
      clientKey: this.config.clientSecret,
      flag: `flags/${flag}`,
      context,
    };
    const jsonString = JSON.stringify(data);
    const base64 =
      typeof window !== 'undefined' && typeof TextEncoder !== 'undefined'
        ? utf8ToBase64(jsonString)
        : Buffer.from(jsonString).toString('base64');
    this.config.logger.info?.(
      `Check your flag evaluation for '${flag}' by copy-pasting the payload to the Resolve tester: ${base64}`,
    );
  }

  /** Flushes pending telemetry and releases resources */
  close(): void {
    this.config.onClose?.();
  }

  toOptions(): ConfidenceOptions {
    const cache = this.config.cacheProvider(this.config.clientSecret).toOptions();
    return {
      clientSecret: this.config.clientSecret,
      region: this.config.region,
      timeout: this.config.timeout,
      environment: this.config.environment,
      baseUrl: this.config.baseUrl,
      resolveBaseUrl: this.config.resolveBaseUrl,
      applyBaseUrl: this.config.applyBaseUrl,
      eventBaseUrl: this.config.eventBaseUrl,
      cache,
      context: this.getContext(),
    };
  }

  /**
   * Creates a Confidence instance
   * @param clientSecret - clientSecret found on the Confidence console
   * @param region - region in which Confidence will operate
   * @param timeout - timeout for flag resolves
   * @param environment - can be either "client" or "backend"
   * @param fetchImplementation - fetch implementation
   * @param logger - debug logger
   * @param baseUrl - custom URL for all network requests
   * @param resolveBaseUrl - custom backend resolve URL
   * @param eventBaseUrl - custom events URL
   * @returns
   */
  static create(options: ConfidenceOptions): Confidence {
    const {
      clientSecret,
      region,
      timeout,
      environment,
      fetchImplementation = defaultFetchImplementation(),
      logger = defaultLogger(),
      baseUrl,
      resolveBaseUrl,
      applyBaseUrl,
      eventBaseUrl,
      disableTelemetry = false,
      applyDebounce = 10,
      waitUntil,
      cache = {},
      library,
    } = options;
    if (environment !== 'client' && environment !== 'backend') {
      throw new Error(`Invalid environment: ${environment}. Must be 'client' or 'backend'.`);
    }
    const sdk = {
      id: SdkId.SDK_ID_JS_CONFIDENCE,
      version: '0.3.28', // x-release-please-version
    } as const;
    let libraryEnum = LibraryTraces_Library.LIBRARY_CONFIDENCE;
    if (library === 'openfeature') {
      libraryEnum = LibraryTraces_Library.LIBRARY_OPEN_FEATURE;
    } else if (library === 'react') {
      libraryEnum = LibraryTraces_Library.LIBRARY_REACT;
    }
    const telemetry = new Telemetry({
      disabled: disableTelemetry,
      environment,
      library: libraryEnum,
    });
    const evaluationTraceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: sdk.version,
      id: LibraryTraces_TraceId.TRACE_ID_FLAG_EVALUATION,
    });
    const emitEvaluationTrace = (trace: EvaluationTrace) => {
      evaluationTraceConsumer({ evaluationTrace: trace });
    };
    const onEvaluation: EvaluationObserver = evaluation => {
      emitEvaluationTrace(evaluationTraceFromResult(evaluation));
    };
    const staleFlagTraceConsumer = telemetry.registerLibraryTraces({
      library: LibraryTraces_Library.LIBRARY_CONFIDENCE,
      version: sdk.version,
      id: LibraryTraces_TraceId.TRACE_ID_STALE_FLAG,
    });
    if (!clientSecret) {
      logger.error?.(`Confidence: confidence cannot be instantiated without a client secret`);
    }
    const cacheProvider = FlagCache.provider(clientSecret, cache);
    const flagResolverClient: FlagResolverClient = new FetchingFlagResolverClient({
      clientSecret,
      fetchImplementation,
      sdk,
      environment,
      resolveTimeout: timeout,
      region,
      baseUrl,
      resolveBaseUrl,
      applyBaseUrl,
      telemetry,
      logger,
      applyDebounce,
      waitUntil,
      cacheProvider,
      onEvaluation,
    });
    const estEventSizeKb = 1;
    const flushTimeoutMilliseconds = 500;
    // default grpc payload limit is 4MB, so we aim for a 1MB batch-size
    const maxBatchSize = Math.floor(1024 / estEventSizeKb);
    const eventSenderEngine = new EventSenderEngine({
      clientSecret,
      sdk,
      maxBatchSize,
      flushTimeoutMilliseconds,
      fetchImplementation,
      region,
      baseUrl,
      eventBaseUrl,
      // we set rate limit to support the flushTimeout
      // on backend, the rate limit would be ∞
      rateLimitRps: environment === 'client' ? 1000 / flushTimeoutMilliseconds : Number.POSITIVE_INFINITY,
      // the request is queued or in flight in memory to be sent.
      // max memory consumption is 50MB
      maxOpenRequests: (50 * 1024) / (estEventSizeKb * maxBatchSize),
      logger,
    });
    const onClose = !disableTelemetry ? () => telemetry.onFlush?.() : undefined;
    return new Confidence({
      ...options,
      flagResolverClient,
      eventSenderEngine,
      logger,
      cacheProvider,
      staleFlagTraceConsumer,
      emitEvaluationTrace,
      onClose,
    });
  }
}

function defaultFetchImplementation(): typeof fetch {
  if (!globalThis.fetch) {
    throw new TypeError(
      'No default fetch implementation found. Please provide provide the fetchImplementation option to createConfidenceWebProvider.',
    );
  }
  return globalThis.fetch.bind(globalThis);
}

function evaluationTraceFromResult(evaluation: FlagEvaluation.Resolved<Value>): EvaluationTrace {
  const EvalReason = LibraryTraces_Trace_EvaluationTrace_EvaluationReason;
  const EvalError = LibraryTraces_Trace_EvaluationTrace_EvaluationErrorCode;

  switch (evaluation.reason) {
    case 'MATCH':
      return {
        reason: EvalReason.EVALUATION_REASON_TARGETING_MATCH,
        errorCode: EvalError.EVALUATION_ERROR_CODE_UNSPECIFIED,
      };
    case 'NO_SEGMENT_MATCH':
    case 'NO_TREATMENT_MATCH':
      return { reason: EvalReason.EVALUATION_REASON_DEFAULT, errorCode: EvalError.EVALUATION_ERROR_CODE_UNSPECIFIED };
    case 'FLAG_ARCHIVED':
      return { reason: EvalReason.EVALUATION_REASON_DISABLED, errorCode: EvalError.EVALUATION_ERROR_CODE_UNSPECIFIED };
    case 'TARGETING_KEY_ERROR':
      return {
        reason: EvalReason.EVALUATION_REASON_ERROR,
        errorCode: EvalError.EVALUATION_ERROR_CODE_TARGETING_KEY_MISSING,
      };
    case 'ERROR':
      switch (evaluation.errorCode) {
        case 'FLAG_NOT_FOUND':
          return {
            reason: EvalReason.EVALUATION_REASON_ERROR,
            errorCode: EvalError.EVALUATION_ERROR_CODE_FLAG_NOT_FOUND,
          };
        case 'TYPE_MISMATCH':
          return {
            reason: EvalReason.EVALUATION_REASON_ERROR,
            errorCode: EvalError.EVALUATION_ERROR_CODE_TYPE_MISMATCH,
          };
        case 'NOT_READY':
          return {
            reason: EvalReason.EVALUATION_REASON_ERROR,
            errorCode: EvalError.EVALUATION_ERROR_CODE_PROVIDER_NOT_READY,
          };
        case 'GENERAL':
        case 'TIMEOUT':
        default:
          return { reason: EvalReason.EVALUATION_REASON_ERROR, errorCode: EvalError.EVALUATION_ERROR_CODE_GENERAL };
      }
    case 'UNSPECIFIED':
    default:
      return {
        reason: EvalReason.EVALUATION_REASON_UNSPECIFIED,
        errorCode: EvalError.EVALUATION_ERROR_CODE_UNSPECIFIED,
      };
  }
}

function defaultLogger(): Logger {
  try {
    if (process.env.NODE_ENV === 'development') {
      return Logger.withLevel(console, 'info');
    }
  } catch (e) {
    // ignore
  }
  return Logger.noOp();
}
