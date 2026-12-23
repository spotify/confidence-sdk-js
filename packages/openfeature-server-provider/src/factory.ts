import { Provider } from '@openfeature/server-sdk';
import { ConfidenceServerProvider } from './ConfidenceServerProvider';
import { Confidence } from '@spotify-confidence/sdk';

/**
 * Factory Options for Confidence Server Provider
 * @public */
export type ConfidenceProviderFactoryOptions = {
  region?: 'eu' | 'us';
  fetchImplementation?: typeof fetch;
  clientSecret: string;
  /**
   * How long to wait for flags to resolve, in milliseconds, before returning default values.
   * Intentionally required, because the right value depends on the latency budget of your application.
   */
  timeout: number;
  /** Sets an alternative base URL for all network requests */
  baseUrl?: string;
  /** Sets an alternative resolve url */
  resolveBaseUrl?: string;
  /** Sets an alternative apply url */
  applyBaseUrl?: string;
  /** Sets an alternative events url */
  eventBaseUrl?: string;
};

/**
 * Creates an OpenFeature-adhering Confidence Provider
 * @param options - Options for Confidence Provider
 * @public */
export function createConfidenceServerProvider(options: ConfidenceProviderFactoryOptions): Provider;
/**
 * Creates an OpenFeature-adhering Confidence Provider
 * @param confidence - Confidence instance
 * @public */
export function createConfidenceServerProvider(confidence: Confidence): Provider;
/**
 * Creates an OpenFeature-adhering Confidence Provider
 * @param confidenceOrOptions - Confidence instance or options for Confidence Provider
 * @public */
export function createConfidenceServerProvider(
  confidenceOrOptions: Confidence | ConfidenceProviderFactoryOptions,
): Provider {
  if (confidenceOrOptions instanceof Confidence) {
    // telemetry library tagging is not applied when passing a pre-built Confidence instance
    return new ConfidenceServerProvider(confidenceOrOptions);
  }
  const confidence = Confidence.create({
    ...confidenceOrOptions,
    environment: 'backend',
    library: 'openfeature',
  });
  return new ConfidenceServerProvider(confidence);
}
