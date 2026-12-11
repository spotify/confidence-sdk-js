# Set up Confidence session recording (instructions for coding agents)

You are adding [Confidence](https://confidence.spotify.com) session recording to a web app. The user gave you a **client secret** with these instructions. Do not invent one. If you can't find it in the user's message, stop and ask.

Work through the steps in order. Do not skip the privacy steps, because recordings capture what users see and type.

## 1. Understand the app

- Find the package manager (`npm`, `yarn`, `pnpm` or `bun`) from the lockfile.
- Find the framework and where client-side code first runs: for example `src/main.tsx` (Vite), `pages/_app.tsx` or a client component in `app/layout.tsx` (Next.js), `src/index.tsx` (Create React App), or a plain `<script>` entry.
- The SDK runs in the browser only. In server-rendered frameworks, initialise it in client-only code (for example inside `useEffect`, or a module marked `'use client'` and guarded by `typeof window !== 'undefined'`).
- Check whether the app sets a Content Security Policy (meta tag, server headers or framework config).
- Check whether the app already uses Confidence for feature flags: look for `@spotify-confidence/sdk`, `@spotify-confidence/react` or `@spotify-confidence/openfeature-web-provider` in its dependencies. If it does, find where it builds its evaluation context (the targeting key and other fields). You'll reuse that context in step 3.

## 2. Install

```bash
npm install @spotify-confidence/session-recording
```

Use the app's own package manager.

## 3. Initialise once

Call `initSessionRecorder` exactly once per page load, as early as possible in client code:

```typescript
import { initSessionRecorder } from '@spotify-confidence/session-recording';

export const recorder = initSessionRecorder({
  clientSecret: '<client secret from the user>',
  masking: { level: 'inputs' },
});
```

- Read the secret from the app's existing config or environment mechanism if it has one (for example `import.meta.env.VITE_CONFIDENCE_CLIENT_SECRET` or `process.env.NEXT_PUBLIC_CONFIDENCE_CLIENT_SECRET`). It is a client secret, meant to ship in browser code, so a public env var is fine.
- In React, make sure strict mode or re-renders don't call it twice: initialise at module level or behind a ref.
### Context

Recording rules in Confidence decide which sessions get recorded by matching on context fields. A rule only matches if the context you pass has the **exact field name** it targets on. If a rule targets a field called `account_key` and you pass `visitor_id`, that rule never matches and those sessions aren't recorded.

- **If the prompt gave you a targeting key**, make sure the context always includes a field with exactly that name, set to a stable user or account id. Pass the other fields the prompt lists too, under the same names.
- **If the prompt gave no targeting key**, the rules don't need one. Don't invent a field to satisfy them; pass the context described below.
- **If the app already uses Confidence flags**, pass the same context to the recorder: the same targeting key field and value, and the same other fields. Share one function or object between the two rather than copying it, so they stay aligned when either changes. If the prompt's targeting key differs from the one flags use, include both and tell the user about the mismatch.
- **Otherwise**, pass a stable user or account id, and a build version if the app has one, for example `context: { visitor_id: user.id, buildVersion }`.
- **Anonymous visitors:** if there's no logged-in user, use the app's existing anonymous or device id if it has one. Don't invent a new id scheme without asking the user.
- Add `environment` (for example `production` or `staging`) if the app knows it, so test traffic can be filtered out.
- Don't put emails, names or other personal data in context.

## 4. Configure privacy from the code

This is the main privacy check. It covers every screen, including ones a browser session won't reach, such as error states, dialogs, empty states and screens only some roles see.

Ask the user which masking level fits their privacy requirements, and explain the trade-off:

- **`masking.level: 'inputs'`** (default): typed values are masked, page text is recorded. Mask sensitive areas with `data-csr-mask` or `masking.selectors`.
- **`masking.level: 'text'`**: all text is masked; opt safe areas back in with `data-csr-unmask`. Safer when the app shows a lot of personal data.

Then go through the codebase, not just the main pages, for components that render personal data: names, emails, addresses, phone numbers, payment details, account ids and free-text user content. Follow data from API responses, stores and props to where it's rendered. For each one:

- add `data-csr-mask` to elements whose text is personal data,
- add `data-csr-block` to elements that should not be recorded at all (third-party widgets, embedded documents, video),
- list attributes that hold personal data in `masking.attributes`,
- set `masking.dropdowns: true` if dropdown options contain personal data.

Prefer attributes on components over class-name selectors, since class names can change. Leave `captureConsoleLogs` and `captureNetworkRequests` off unless the user asks for them; if they do, set `sanitize: true`.

Full reference: [Privacy: masking and blocking](./README.md#privacy-masking-and-blocking).

## 5. Spot-check with the privacy review

The [offline privacy review](./README.md#offline-privacy-review) records locally and uploads nothing. It only sees the screens and data that were on the page while recording, so treat it as a check that your masking works, not as proof the app is clean.

**If you can drive a browser** (Playwright or a browser tool), do a quick check yourself. In a local build only, start a review and expose it:

```typescript
import { startPrivacyReviewRecording } from '@spotify-confidence/session-recording/privacy-review';

if (import.meta.env.DEV) {
  window.__csrReview = startPrivacyReviewRecording({ masking, blocking });
}
```

Click through the main journeys, then read the events with `page.evaluate(() => window.__csrReview.stop())` and scan them with `findPotentialPii(events)`. Also read the events yourself for personal data the scan can't recognise by format, such as names, street addresses, order details or free text, in text nodes, attribute values, typed values, URLs and tags. Fix what you find in the code, check again, then remove the snippet. If a journey needs a login, ask the user for a test account; never guess credentials.

**Then ask the user to run the review on their key flows**, with realistic data, by adding `review: privacyReview` to `initSessionRecorder` in a local or test build:

```typescript
import { privacyReview } from '@spotify-confidence/session-recording/privacy-review';

initSessionRecorder({ clientSecret, masking, blocking, review: privacyReview });
```

They should watch the replay and fix anything the leak report finds. If they click **Download events (JSON)** and give you the file, read it the same way as above, then tell them to delete it, because it contains captured page data. Never ship `review` to production.

## 6. Content Security Policy

If the app has a CSP, add:

- `connect-src https://recording.confidence.dev wss://recording-ws.confidence.dev`
- `worker-src data: blob:`, or self-host the worker as described in [Content Security Policy](./README.md#content-security-policy-csp).

## 7. Deploy, verify and keep checking

- Run the app locally, set `sessionStorage.setItem('CSR_DEBUG', 'true')` in the browser console and reload. `[CSR]` logs should show a session being established.
- If you can deploy, deploy the change the way this repo normally ships. Otherwise tell the user what to merge and deploy.
- Tell the user to open Session recordings in Confidence: the first recordings appear a few minutes after real traffic hits the deployed app.
- Tell the user to check the **privacy signals** on recordings during the first days live. Confidence runs the same detection on real sessions, so it covers screens and data that no local check reached. Ask them to send you any findings, and mask or block the elements they point to.

## 8. Report back

Summarise for the user:

- the files you changed,
- the context fields you pass and where their values come from,
- the masking level chosen and every element or selector you masked or blocked,
- what the browser check found, if you ran one, and which journeys it covered,
- anything you weren't sure was personal data,
- whether CSP changes were needed,
- what they still need to do: run the privacy review on their key flows, deploy, and check privacy signals once recordings arrive.
