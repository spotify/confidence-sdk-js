# OpenFeature Server SDK JavaScript Confidence Provider

![](https://img.shields.io/badge/lifecycle-beta-a0c3d2.svg)

JavaScript implementation of the Confidence OpenFeature server provider, to be used in conjunction with the OpenFeature Server SDK.
This implements the dynamic paradigm of OpenFeature.

# Usage

## Adding the dependencies

To add the packages to your dependencies run:

```sh
yarn add @openfeature/server-sdk @openfeature/core @spotify-confidence/sdk @spotify-confidence/openfeature-server-provider
```

## Enabling the provider, setting the evaluation context and resolving flags

```ts
import { createConfidenceServerProvider } from '@spotify-confidence/openfeature-server-provider';
import { OpenFeature } from '@openfeature/server-sdk';

const provider = createConfidenceServerProvider({
  clientSecret: 'your-client-secret',
  fetchImplementation: fetch,
  timeout: 1000,
});

OpenFeature.setProvider(provider);

const client = OpenFeature.getClient();

client
  .getBooleanValue('flagName.bool', false, {
    targetingKey: `your targeting key`,
  })
  .then(result => {
    console.log('result:', result);
  });
```

## Tracking

With `@openfeature/server-sdk` 1.16.0 or later, events can be tracked with a request-specific evaluation context:

```ts
client.track(
  'checkout',
  { targetingKey: 'your targeting key' },
  {
    value: 42,
    currency: 'SEK',
  },
);
```

Tracking details are added to the Confidence event payload. `context` is reserved for the evaluation context and is ignored when used as a tracking detail key.

## Region

The region option is used to set the region for the network request to the Confidence backend. When the region is not set, the default (global) region will be used.
The current regions are: `eu` and `us`, the region can be set as follows:

```ts
const provider = createConfidenceServerProvider({
  region: 'eu', // or 'us'
  // ... other options
});
```

## Custom base URLs

Set `baseUrl` to route flag resolution, apply, events, and telemetry through one origin. The endpoint-specific
`resolveBaseUrl`, `applyBaseUrl`, and `eventBaseUrl` options take precedence when both are set.

## Timeout

The timeout option is used to set the timeout for the network request to the Confidence backend. When the timeout is reached, default values will be returned.

## Configuring Apply

See [apply concept](../../concepts/apply.md).

Backend apply is the only supported method in the `ConfidenceServerProvider`.

## When used in a Cloudflare Worker

In a Cloudflare Worker each request runs in a short-lived isolate. When your `fetch` handler returns its response the
runtime may reclaim the isolate, cancelling every promise that is still in flight — unless it was registered with
`ctx.waitUntil(promise)`, which tells the runtime to keep the isolate alive until that promise settles.

The provider records exposures and telemetry exactly this way, in the background: after each flag resolve it sends a
separate, debounced apply request, and it periodically uploads telemetry. Neither blocks the resolve response, so flag
values always work — but in a Worker both requests are usually cancelled before they are sent. The failure is silent:
flags keep behaving while the exposure data never reaches Confidence, undercounting your experiment metrics.

Pass the request's `waitUntil` to the SDK so every background request is registered with the execution context.
Because `waitUntil` is per request, the `Confidence` instance is created inside the handler — and with it the provider
registration: the options-object form of `createConfidenceServerProvider` has no `waitUntil` option, and OpenFeature
re-reads the current provider on every evaluation, so replacing it per request is what makes the wiring work.

```ts
import { Confidence } from '@spotify-confidence/sdk';
import { createConfidenceServerProvider } from '@spotify-confidence/openfeature-server-provider';
import { OpenFeature } from '@openfeature/server-sdk';

export default {
  async fetch(request, env, ctx) {
    OpenFeature.setProvider(
      createConfidenceServerProvider(
        Confidence.create({
          clientSecret: env.CONFIDENCE_CLIENT_SECRET,
          environment: 'backend', // required for server-side usage
          timeout: 1000,
          // Keeps the debounced apply and telemetry uploads alive after the response.
          waitUntil: promise => ctx.waitUntil(promise),
        }),
      ),
    );

    // ... handle the request
  },
};
```

By default the provider resolves against the hosted Confidence backend, which plain `fetch` reaches over the public
internet — there is nothing to bind to. When you resolve against your own Confidence Cloudflare resolver instead,
connect through a service binding so traffic stays inside Cloudflare's network. Wrap the binding's `fetch` in an arrow:
the SDK calls `fetchImplementation` without a receiver, and a binding's `fetch` rejects that with
"Illegal invocation".

```ts
fetchImplementation: request => env.ConfidenceBinding.fetch(request),
```

`ctx.waitUntil` is documented in Cloudflare's
[Execution context](https://developers.cloudflare.com/workers/runtime-apis/context/) docs. The
[Cloudflare Workers setup guide](https://confidence.spotify.com/docs/reference/sdks/edge/cloudflare) walks through the
full resolver deployment, and the
[deployer README](https://github.com/spotify/confidence-resolver/blob/main/confidence-cloudflare-resolver/deployer/README.md#service-binding-vs-http-calls)
covers the service-binding details.
