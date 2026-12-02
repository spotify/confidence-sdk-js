import type { CaptureSanitizer } from './capture-sanitizer';

export interface RecorderOptions {
  /** Engine used to capture DOM events (defaults to rrweb). */
  engine: import('./engine').RecordingEngine;
  /** Called for each recorded event. */
  onEvent: (event: import('@spotify-confidence/csr-common').RecordingEvent) => void;
}

export const DEFAULT_MASK_SELECTORS: string[] = ['[data-csr-mask]'];
export const DEFAULT_BLOCK_SELECTORS: string[] = ['[data-csr-block]', 'video'];

export type { CaptureSanitizer };

export interface ConsoleCaptureOptions {
  levels?: import('@spotify-confidence/csr-common').ConsoleLogLevel[];
  sanitize?: CaptureSanitizer;
}

export interface NetworkCaptureOptions {
  sanitize?: CaptureSanitizer;
}

export interface RecordingConfig {
  /**
   * CSS selectors for text content that should be masked. Joined with `,` and
   * passed to rrweb as `maskTextSelector`. Text inside matching elements is
   * replaced with `*` of the same length on the wire.
   */
  maskSelectors?: string[];
  /**
   * Mask all text, plus `value` on options and on submit and button inputs, except inside
   * `data-csr-unmask`. The nearer of a mask and `data-csr-unmask` wins.
   * Typed and pre-filled input values still follow `maskInputs`: with
   * `maskInputs: false` they are recorded unmasked. Defaults to `false`.
   */
  maskAllText?: boolean;
  /**
   * Attributes to mask on every element, except under a nearer
   * `data-csr-unmask`. `title`, `placeholder`, `aria-label` and `alt` are
   * always masked wherever text is.
   */
  maskAttributes?: string[];
  /**
   * Attributes to mask wherever text is masked, in addition to `title`,
   * `placeholder`, `aria-label` and `alt`. Unlike `maskAttributes`, these stay
   * readable on elements whose text is recorded.
   */
  maskTextAttributes?: string[];
  /**
   * Mask the option text and `label` / `value` attributes of every `<select>` and
   * `<datalist>`. Defaults to `false`; the selected value of a `<select>`
   * already follows `maskInputs`.
   */
  maskDropdowns?: boolean;
  /**
   * CSS selectors for elements whose subtree should be blocked entirely.
   * Joined with `,` and passed to rrweb as `blockSelector`. Matching elements
   * are replaced with a same-sized placeholder; their contents are never
   * serialized — stronger than masking, use for media, third-party widgets,
   * or anything that shouldn't leave the page at all.
   */
  blockSelectors?: string[];
  /**
   * Mask the values of every `<input>` / `<textarea>` / `contenteditable`.
   * Defaults to `true` — typed PII (emails, names, search queries) doesn't
   * leave the page. Pass `false` to record raw input values; `<input
   * type="password">` is masked by rrweb regardless.
   */
  maskInputs?: boolean;
  /**
   * Capture browser console output during the recording. Defaults to `false`
   * because console output frequently contains PII, tokens, and other
   * sensitive data that should not be ingested into the recording pipeline
   * without explicit opt-in.
   *
   * - `true` — capture all levels (log, warn, error, debug, info).
   * - `{ levels: [...] }` — capture only the listed levels.
   * - Add `sanitize: true` to remove query strings and fragments from URLs,
   *   or provide a function to sanitize each captured payload and trace.
   */
  captureConsoleLogs?: boolean | ConsoleCaptureOptions;
  /**
   * Capture network requests (fetch and XMLHttpRequest) during the recording.
   * Defaults to `false` because request URLs and metadata can contain PII,
   * tokens, or other sensitive data.
   *
   * Only metadata is captured (method, URL, status, duration, sizes) — no
   * headers or bodies are recorded.
   *
   * - `true` — capture raw URLs, preserving existing behavior.
   * - `{ sanitize: true }` — remove query strings and fragments.
   * - `{ sanitize: value => ... }` — apply a custom sanitizer.
   */
  captureNetworkRequests?: boolean | NetworkCaptureOptions;
  /** Optional diagnostic logger used for fail-closed sanitizer warnings. */
  debugLogger?: (message: string) => void;
  /**
   * Capture client-side route changes during the recording. Defaults to
   * `true`. Only the pathname is recorded; origin, query strings, and
   * hashes are stripped.
   */
  captureRouteChanges?: boolean;
  /**
   * Transform a raw pathname into a route pattern before it is emitted in
   * route-change and Meta events. For example, `/users/123/profile` becomes
   * `/users/:id/profile`. This ensures per-page metrics are grouped by route
   * rather than by individual page visit.
   *
   * The default implementation replaces common dynamic segments:
   * - UUIDs → `:uuid`
   * - Numeric IDs → `:id`
   * - AIP-122 IDs → `:id`
   * - Long hex strings (20+ chars, e.g. MongoDB ObjectIDs) → `:id`
   *
   * Provide a custom function to handle application-specific patterns.
   * Import `defaultParameterizeRoute` to compose with the built-in rules.
   */
  parameterizeRoute?: (route: string) => string;
  /**
   * Tag each input event with a `userTriggered` flag derived from the
   * browser's `event.isTrusted` property. Defaults to `false`.
   */
  userTriggeredOnInput?: boolean;
}

export enum RecorderState {
  Idle = 'idle',
  Recording = 'recording',
  Stopped = 'stopped',
}
