import type { PrivacySurface } from './types';

/** What a masking suggestion needs to know about a finding. */
export interface MaskableFinding {
  surface: PrivacySurface;
  attribute?: string;
  /** CSS selector for the element, when the consumer can build one. */
  selector?: string;
}

/** Paste-ready `masking` options for `initSessionRecorder`; merge them into the existing config. */
export interface SuggestedMaskingConfig {
  masking: {
    selectors: string[];
    attributes: string[];
    /** Present when typed values were recorded unmasked. */
    level?: 'inputs';
  };
}

/** Whether `selector` targets specific elements (by id or class) rather than a whole tag. */
export function isSpecificSelector(selector: string): boolean {
  return /[#.]/.test(selector);
}

/** Masking options that would hide these findings; review them before copying into a config. */
export function suggestMaskingConfig(findings: Iterable<MaskableFinding>): SuggestedMaskingConfig {
  const selectors = new Set<string>();
  const attributes = new Set<string>();
  let inputsLeaked = false;
  for (const { surface, attribute, selector } of findings) {
    if (surface === 'attribute' && attribute) attributes.add(attribute);
    else if (surface === 'inputValue') inputsLeaked = true;
    // A bare tag like `p` would mask every paragraph; those need data-csr-mask on the element instead.
    // URLs, tags, console messages and requests aren't element content; no masking option applies.
    else if (surface === 'textContent' && selector && isSpecificSelector(selector)) selectors.add(selector);
  }
  return {
    masking: {
      selectors: [...selectors],
      attributes: [...attributes],
      ...(inputsLeaked && { level: 'inputs' as const }),
    },
  };
}
