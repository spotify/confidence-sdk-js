# @spotify-confidence/csr-common

![](https://img.shields.io/badge/lifecycle-beta-a0c3d2.svg)

Shared types, event definitions, and utilities for the Confidence session recording SDK. This package is a foundation dependency — most consumers should use `@spotify-confidence/session-recording` directly.

## What's in here

- **Event types** — `RecordingEvent`, `RecordingEventType`, `IncrementalSource`, and custom event data types used across the recording pipeline.
- **Validation** — `validateKey`, `validateTagValue`, `validateMeasureValue` for custom tags and measurements.
- **Uploader** — `createUploader` factory and WebSocket transport for streaming recording frames to the Confidence backend. Available via the `csr-common/uploader` subpath export.
- **Privacy detection** — `findPersonalData`, `PrivacyScanner` and `suggestMaskingConfig` find values that look like personal data in recorded events and suggest masking options for them. The session recording privacy review and Confidence's recording analysis use the same detection. Available via the `csr-common/privacy` subpath export.
- **Client context** — `collectUserAgentContext` for auto-collecting browser/OS/screen metadata.

## License

Apache 2.0 — see [LICENSE](../../LICENSE).
