export { Recorder } from './recorder';
export { type RecordingEngine } from './engine';
export { RrwebEngine } from './engine/rrweb-engine';
export {
  type RecorderOptions,
  type RecordingConfig,
  type CaptureSanitizer,
  type ConsoleCaptureOptions,
  type NetworkCaptureOptions,
  type UrlAttribute,
  type UrlMasking,
  RecorderState,
  DEFAULT_MASK_SELECTORS,
  DEFAULT_BLOCK_SELECTORS,
} from './types';
export { record } from './start-recording';
export { createElementPrivacyClassifier, maskWithStars, type ElementPrivacyClassifier } from './engine/masking';
export { defaultParameterizeRoute } from './route-parameterizer';
