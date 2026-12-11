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

Call `initSessionRecorder` exactly once per page load, in client code, as soon as the context it needs is known. If the targeting key or user id only exists after login, initialise once it's known (for example in an effect that runs when the user signs in), not at startup with the id missing:

```typescript
import { initSessionRecorder } from '@spotify-confidence/session-recording';

export const recorder = initSessionRecorder({
  clientSecret: '<client secret from the user>',
  masking: { level: 'inputs' },
});
```

- Read the secret from the app's existing config or environment mechanism (for example `import.meta.env.VITE_CONFIDENCE_CLIENT_SECRET` or `process.env.NEXT_PUBLIC_CONFIDENCE_CLIENT_SECRET`). Put the value in the app's local env file that isn't committed, add the variable name with an empty value to its example env file if it has one, and tell the user to set it wherever the app is built or deployed. It is a client secret, meant to ship in browser code, so a public env var is fine.
- In React, make sure strict mode or re-renders don't call it twice: initialise at module level, behind a ref, or in a module that returns the existing recorder on later calls.

### Context

Recording rules in Confidence decide which sessions get recorded by matching on context fields. A rule only matches if the context you pass has the **exact field name** it targets on. If a rule targets a field called `account_key` and you pass `visitor_id`, that rule never matches and those sessions aren't recorded.

- **If the prompt gave you a targeting key**, make sure the context always includes a field with exactly that name, set to a stable user or account id. Pass the other fields the prompt lists too, under the same names.
- **If the prompt gave no targeting key**, the rules don't need one. Don't invent a field to satisfy them; pass the context described below.
- **If the app already uses Confidence flags**, pass the same context to the recorder: the same targeting key field and value, and the same other fields. Share one function or object between the two rather than copying it, so they stay aligned when either changes. Any field you add for recording goes into that shared context too, so flags get it as well. If the prompt's targeting key differs from the one flags use, include both and tell the user about the mismatch.
- **Otherwise**, pass a stable user or account id, and a build version if the app has one, for example `context: { visitor_id: user.id, buildVersion }`.
- **Anonymous visitors:** if there's no logged-in user, use the app's existing anonymous or device id if it has one. Don't invent a new id scheme without asking the user.
- Don't put emails, names or other personal data in context.
- **Logout:** call `recorder.stop()` when the user logs out, so the rest of the session isn't recorded under their targeting key. If another user can log in without a page reload, reload the page on logout so the next login starts a fresh recorder with their context.

## 4. Configure privacy from the code

This is the main privacy check. It covers every screen, including ones a browser session won't reach, such as error states, dialogs, empty states and screens only some roles see.

Ask the user which masking level fits their privacy requirements, and explain the trade-off. If you can't ask, use `text`:

- **`masking.level: 'inputs'`** (default): typed values are masked, page text is recorded. Mask sensitive areas with `data-csr-mask` or `masking.selectors`.
- **`masking.level: 'text'`**: all text is masked; opt safe areas back in with `data-csr-unmask`. Safer when the app shows a lot of personal data.

Then go through the codebase, not just the main pages, for components that render personal data: names, emails, addresses, phone numbers, payment details, account ids and free-text user content. Follow data from API responses, stores and props to where it's rendered. For each one:

- add `data-csr-mask` to elements whose text is personal data,
- add `data-csr-block` to elements that should not be recorded at all (third-party widgets, embedded documents, video). If you also set `blocking.selectors`, keep `'[data-csr-block]'` and `'video'` in the list, because your list replaces the defaults,
- list attributes that hold personal data in `masking.attributes`,
- set `masking.dropdowns: true` if dropdown options contain personal data.

Prefer attributes on components over class-name selectors, since class names can change. Leave `captureConsoleLogs` and `captureNetworkRequests` off unless the user asks for them; if they do, set `sanitize: true`.

Full reference: [Privacy: masking and blocking](./README.md#privacy-masking-and-blocking).

## 5. Spot-check with the privacy review

The [offline privacy review](./README.md#offline-privacy-review) records locally and uploads nothing. It only sees the screens and data that were on the page while recording, so treat it as a check that your masking works, not as proof the app is clean.

In a local or test build only, pass `review: privacyReview` to your `initSessionRecorder` call. The recorder then uploads nothing and shows a floating review panel instead. Load it with a dynamic import behind the app's dev-only check, so it can't reach the production bundle:

```typescript
const review = import.meta.env.DEV
  ? (await import('@spotify-confidence/session-recording/privacy-review')).privacyReview
  : undefined;

initSessionRecorder({ clientSecret, context, masking, blocking, review });
```

Use the app's own dev check if it isn't Vite (for example `process.env.NODE_ENV === 'development'`). The panel sits in a bottom corner and can cover widgets there; minimise it with its collapse arrow when you need to click underneath.

**If you can drive a browser** (Playwright or a browser tool), run the review yourself:

1. Open the app and click **Start recording** in the panel.
2. Go through the main journeys, typing realistic values into forms. If a journey needs a login, ask the user for a test account; never guess credentials.
3. Click **Stop & preview**. While recording, the panel may be minimised to a bar where this button reads **Stop** (accessible name "Stop and preview"). A viewer opens in a new tab with the replay and a leak report listing values that still look like personal data. If the app's Content Security Policy restricts `script-src`, skip the preview: the viewer can't run under it. If the tab doesn't open or closes straight away, the CSP or popup blocking stopped it. In either case click **Download review** instead, and open the downloaded HTML file directly in the browser. It contains the same viewer and events.
4. In the viewer, click **Download events (JSON)** and read the downloaded file. Look for personal data the leak report can't recognise by format, such as names, street addresses, order details or free text, in text nodes, attribute values, typed values, URLs and tags.
5. Fix what you find in the code and run the review again. Delete the downloaded file when you're done, because it contains captured page data.

**Then ask the user to run the same review on their key flows** with realistic data, and to watch the replay as well as reading the leak report. If they give you the events JSON, read it the same way, then tell them to delete it.

Remove `review: privacyReview` before shipping. It must never reach production.

## 6. Content Security Policy

If the app has a CSP, add:

- `connect-src https://recording.confidence.dev wss://recording-ws.confidence.dev`
- `worker-src data: blob:`, or self-host the worker as described in [Content Security Policy](./README.md#content-security-policy-csp).

## 7. Deploy, verify and keep checking

- Remove `review` first, since review mode creates no session. Then run the app locally, set `sessionStorage.setItem('CSR_DEBUG', 'true')` in the browser console and reload. With a valid secret, `[CSR]` logs show a session being established. A blocked worker or blocked request to `recording.confidence.dev` means the CSP needs fixing (step 6). An HTTP 401 on the session request means the secret is wrong or missing: check the env variable, not the code.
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
