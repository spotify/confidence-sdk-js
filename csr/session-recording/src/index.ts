import { record, type ConsoleCaptureOptions, type NetworkCaptureOptions } from '@spotify-confidence/csr-recorder';
import type { FlagWrite } from './flag-observer';
import { createFlagSet, observeFlagsInto, type FlagAssignment } from './flag-set';
import { flagEvaluationEvent, measureEvent } from './plugin-events';
import { createTagSet, type TagOptions } from './tag-set';
import { buildSessionContext, createUploader, type ClientContext } from '@spotify-confidence/csr-common/uploader';
import { SDK_VERSION } from './version';
import { resolvePrivacyOptions, type PrivacyOptions } from './privacy-options';
import { startLocalReview, type PrivacyReviewModule } from './local-review';
import { whenViewportReady } from './viewport-gate';

export type { MaskingLevel, MaskingOptions, BlockingOptions, PrivacyOptions } from './privacy-options';
export type { PrivacyReviewModule } from './local-review';
export type { FlagAssignment } from './flag-set';
export type { TagOptions } from './tag-set';

const DEFAULT_API_URL = 'https://recording.confidence.dev';
const DEFAULT_WEBSOCKET_URL = 'wss://recording-ws.confidence.dev/sessions/stream';
export interface InitSessionRecorderOptions extends PrivacyOptions {
  /** Per-tenant secret. */
  clientSecret: string;
  /**
   * Capture browser console output. Defaults to `false`.
   * Pass `true` for raw output, or use `sanitize: true` to remove query
   * strings and fragments from URLs. A sanitizer function can apply a
   * customer-defined policy to each payload and trace string.
   */
  captureConsoleLogs?: boolean | ConsoleCaptureOptions;
  /**
   * Capture fetch/XHR metadata (method, URL, status, duration). Defaults to
   * `false`. Pass `true` for raw URLs, or use `sanitize: true` to remove query
   * strings and fragments. A sanitizer function can apply a custom policy.
   */
  captureNetworkRequests?: boolean | NetworkCaptureOptions;
  /** Capture client-side route changes (pathname only). Defaults to `true`. */
  captureRouteChanges?: boolean;
  /**
   * Tag each input event with a `userTriggered` flag derived from the
   * browser's `event.isTrusted` property. When enabled, the analyzer can
   * filter out programmatic input changes. Defaults to `false`.
   */
  userTriggeredOnInput?: boolean;
  /**
   * Transform a raw pathname into a route pattern before it is emitted in
   * route-change and Meta events. For example, `/users/123/profile` becomes
   * `/users/:id/profile`. This ensures per-page metrics are grouped by route
   * rather than by individual page visit.
   *
   * Import `defaultParameterizeRoute` from `@spotify-confidence/csr-recorder`
   * to compose with the built-in rules.
   */
  parameterizeRoute?: (route: string) => string;
  /** Backend base URL. Defaults to the Confidence production endpoint. */
  apiUrl?: string;
  /** WebSocket ingest URL. Defaults to the Confidence production endpoint. */
  websocketUrl?: string;
  /** Application version or commit hash, e.g. "1.2.3" or "abc1234". Stored on the recording for filtering. */
  appVersion?: string;
  /** Custom dimensions merged into the session context alongside auto-collected browser metadata. */
  context?: ClientContext;
  /**
   * `'automatic'` (default) — starts recording as soon as the session is established.
   * `'manual'` — does nothing until `start()` is called, then uses normal backend eligibility.
   */
  mode?: 'automatic' | 'manual';
  /**
   * Review locally instead of recording: pass `privacyReview` from
   * `@spotify-confidence/session-recording/privacy-review`. No session is created and nothing is
   * uploaded; a panel lets you record and replay on this machine with these same privacy options.
   * Only import it in test builds.
   */
  review?: PrivacyReviewModule;
  /**
   * URL of a self-hosted worker script. Required when your Content Security Policy
   * blocks `data:` and `blob:` in `worker-src`. Serve the file exported from
   * `@spotify-confidence/session-recording/worker` at a same-origin route and pass
   * its URL here.
   *
   * The worker version must match the SDK version — a mismatch may cause silent failures.
   */
  workerUrl?: string;
  /** Verbose tracer for debugging — called with one-line lifecycle/transport messages. */
  debugLogger?: (msg: string) => void;
}

export interface SessionRecorder {
  /** Start recording. In `automatic` mode this is a no-op. In `manual` mode it establishes a session and begins recording. */
  start(): void;
  /** Stop recording permanently. Idempotent. */
  stop(): void;
  /**
   * Attach a custom tag to this recording. Tags with the same key accumulate values. Omit value for a valueless
   * marker. Tags added before recording starts are sent once it does.
   *
   * A tag belongs to the recording it was added in: a recording that replaces an expired session starts
   * without it. Pass `{ persist: true }` for tags that describe the whole visit, such as the signed-in
   * organization, to also send them into every later recording. Each persistent key keeps its latest value.
   */
  tag(key: string, value?: string, options?: TagOptions): void;
  /** Record a numeric measurement. Measurements with the same key are summed. Omit value to count occurrences (each call adds 1). */
  measure(key: string, value?: number): void;
  /**
   * Record the flag variants this session was assigned, keyed by flag name. Calls merge, and a
   * flag is only sent again when its variant changes. Assignments set before recording starts
   * are sent once it does.
   */
  setFlags(flags: Record<string, FlagAssignment>): void;
  /** Whether the recorder is actively capturing events. */
  readonly isRecording: boolean;
}

function csrDebugLogger(): ((msg: string) => void) | undefined {
  try {
    if (sessionStorage.getItem('CSR_DEBUG')) {
      // Debug logger intentionally uses console — only active when CSR_DEBUG is set.
      // eslint-disable-next-line no-console
      return (msg: string) => console.log(msg);
    }
  } catch (_e) {
    // sessionStorage may be unavailable (sandboxed iframe, etc.)
  }
  return undefined;
}

/**
 * Create a session recorder. In `automatic` mode (default) recording begins
 * as soon as a session is established. In `manual` mode nothing happens
 * until {@link SessionRecorder.start} is called.
 *
 * Always returns a {@link SessionRecorder} — safe to call, never throws.
 */
/** The caller's context plus SDK metadata. The uploader adds browser metadata on top. */
function sessionContext(options: InitSessionRecorderOptions): ClientContext {
  return {
    ...options.context,
    _csr_sdk_version: SDK_VERSION,
    ...(options.appVersion ? { _app_version: options.appVersion } : {}),
  };
}

export function initSessionRecorder(options: InitSessionRecorderOptions): SessionRecorder {
  const userLogger = options.debugLogger ?? csrDebugLogger();
  const debugLogger = userLogger ? (msg: string) => userLogger(`[CSR] ${msg}`) : undefined;
  if (options.review) {
    return startLocalReview(options, options.review, buildSessionContext(sessionContext(options)), debugLogger);
  }

  let stopRecorder: (() => void) | null = null;
  let closeUploader: (() => void) | null = null;
  let stopObservingFlags: (() => void) | null = null;
  let sendEvent: ((event: unknown) => void) | null = null;
  let cancelViewportWait: (() => void) | null = null;
  let started = false;
  let stopped = false;
  const flags = createFlagSet(debugLogger);
  const tags = createTagSet(debugLogger);

  const recordingConfig = {
    ...resolvePrivacyOptions(options, debugLogger),
    captureConsoleLogs: options.captureConsoleLogs,
    captureNetworkRequests: options.captureNetworkRequests,
    captureRouteChanges: options.captureRouteChanges,
    parameterizeRoute: options.parameterizeRoute,
    userTriggeredOnInput: options.userTriggeredOnInput,
    debugLogger,
  };

  function emitFlagEvaluation(write: FlagWrite): void {
    sendEvent?.(flagEvaluationEvent(write));
  }

  async function initAndRecord() {
    try {
      const uploader = await createUploader({
        apiUrl: options.apiUrl ?? DEFAULT_API_URL,
        websocketUrl: options.websocketUrl ?? DEFAULT_WEBSOCKET_URL,
        clientSecret: options.clientSecret,
        context: sessionContext(options),
        workerUrl: options.workerUrl,
        debugLogger,
        onTerminate: ({ reason }) => {
          debugLogger?.(`Recording terminated: ${reason}`);
          stopObservingFlags?.();
          stopObservingFlags = null;
          stopRecorder?.();
          stopRecorder = null;
          stopped = true;
        },
        onSessionRestart: () => {
          if (stopped || sendEvent === null) return;
          stopRecorder?.();
          stopRecorder = record(sendEvent, recordingConfig);
          // `observeFlagsInto` replays the current flag assignments on setup, so re-establishing
          // it is what carries them into the replacement recording. Without this the new
          // recording only sees flags evaluated after the restart, missing the assignments
          // that shaped the experience being recorded.
          stopObservingFlags?.();
          stopObservingFlags = observeFlagsInto(flags, emitFlagEvaluation);
          tags.startRecording().forEach(sendEvent);
        },
      });

      if (stopped) {
        uploader?.close();
        return;
      }

      if (uploader === null) {
        debugLogger?.('Recording skipped by backend');
        return;
      }

      closeUploader = () => uploader.close();

      sendEvent = event => {
        try {
          uploader(event);
        } catch (err) {
          debugLogger?.(`Event dropped: ${err instanceof Error ? err.message : String(err)}`);
        }
      };

      stopRecorder = record(sendEvent, recordingConfig);

      stopObservingFlags = observeFlagsInto(flags, emitFlagEvaluation);
      tags.startRecording().forEach(sendEvent);
    } catch (err) {
      debugLogger?.(`Recording disabled: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  function beginWhenViewportReady() {
    cancelViewportWait = whenViewportReady(() => {
      cancelViewportWait = null;
      if (!stopped) void initAndRecord();
    }, debugLogger);
  }

  const mode = options.mode ?? 'automatic';

  if (mode === 'automatic') {
    started = true;
    beginWhenViewportReady();
  }

  return {
    start() {
      if (started || stopped) return;
      started = true;
      beginWhenViewportReady();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      cancelViewportWait?.();
      cancelViewportWait = null;
      stopObservingFlags?.();
      stopObservingFlags = null;
      stopRecorder?.();
      stopRecorder = null;
      sendEvent = null;
      closeUploader?.();
      closeUploader = null;
    },
    tag(key: string, value?: string, options?: TagOptions) {
      if (stopped) return;
      const event = tags.tag(key, value, options);
      if (event) sendEvent?.(event);
    },
    measure(key: string, value?: number) {
      const event = measureEvent(key, value, debugLogger);
      if (event) sendEvent?.(event);
    },
    setFlags(assignments: Record<string, FlagAssignment>) {
      if (stopped) return;
      flags.set(assignments).forEach(emitFlagEvaluation);
    },
    get isRecording() {
      return stopRecorder !== null;
    },
  };
}
