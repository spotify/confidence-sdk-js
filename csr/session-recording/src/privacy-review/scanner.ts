import type { RecordingEvent } from '@spotify-confidence/csr-common';
import {
  PrivacyNodeMirror,
  PrivacyScanner,
  suggestMaskingConfig as suggestFromFindings,
  type PrivacyConfidence,
  type PrivacyDataType,
  type PrivacyFinding,
  type PrivacyNodeLookup,
  type PrivacySurface,
  type SuggestedMaskingConfig,
} from '@spotify-confidence/csr-common/privacy';

export { isSpecificSelector } from '@spotify-confidence/csr-common/privacy';
export type { SuggestedMaskingConfig };

export type PiiKind = 'email' | 'phone' | 'card' | 'iban' | 'nationalId' | 'token';

export interface PiiFinding {
  kind: PiiKind;
  /** How likely the value is real personal data; `low` for contact details shown in a contact link. */
  confidence?: PrivacyConfidence;
  /**
   * Where the value was recorded: element text, an attribute, an input value, the page URL,
   * a `tag()` value, a console message, a network request URL, or a route change path.
   */
  location: 'text' | 'attribute' | 'input' | 'url' | 'tag' | 'console' | 'network' | 'route';
  /** Attribute name, when `location` is `attribute`. */
  attribute?: string;
  /**
   * CSS selector for the element, as specific as the recorded id and classes allow. For other
   * locations: the tag key, the console level (`console.error`), the request (`fetch GET`), `page` or `route`.
   */
  selector: string;
  /** Event timestamp (ms since epoch) when the value was first recorded. */
  timestamp: number;
  /** Recorded node id of the element (absent for tags), for locating it in a replay. */
  nodeId?: number;
  /** The matched value with most characters hidden, safe to show in a report. */
  preview: string;
}

const KINDS: Record<PrivacyDataType, PiiKind> = {
  email: 'email',
  phone: 'phone',
  paymentCard: 'card',
  iban: 'iban',
  nationalId: 'nationalId',
  authToken: 'token',
};

const LOCATIONS: Record<Exclude<PrivacySurface, 'url'>, PiiFinding['location']> = {
  textContent: 'text',
  attribute: 'attribute',
  inputValue: 'input',
  tag: 'tag',
  console: 'console',
  network: 'network',
};

function preview(value: string): string {
  const visible = Math.min(2, Math.floor(value.length / 4));
  return (
    value.slice(0, visible) + '•'.repeat(Math.max(3, value.length - visible * 2)) + value.slice(value.length - visible)
  );
}

function cssEscape(value: string): string {
  return value.replace(/[^\w-]/g, char => `\\${char}`);
}

function selectorFor(id: number | undefined, nodes: PrivacyNodeLookup): string {
  const node = id === undefined ? undefined : nodes.getNode(id);
  if (!node?.tagName) return '*';
  const elementId = node.attributes?.id;
  if (typeof elementId === 'string' && elementId) return `#${cssEscape(elementId)}`;
  const className = node.attributes?.class;
  const classes = typeof className === 'string' ? className.trim().split(/\s+/) : [];
  return (
    node.tagName +
    classes
      .filter(Boolean)
      .map(c => `.${cssEscape(c)}`)
      .join('')
  );
}

function locationOf(finding: PrivacyFinding): PiiFinding['location'] {
  if (finding.surface === 'url') return finding.source === 'route' ? 'route' : 'url';
  return LOCATIONS[finding.surface];
}

/**
 * Scan recorded events for values that look like personal data or credentials: email
 * addresses, phone numbers, card numbers (Luhn-checked), IBANs, Swedish personal identity
 * numbers, tokens and credential-named URL parameters. Masked values (`***`) never match.
 * Runs entirely locally, with the same detection Confidence uses for recordings.
 *
 * Pattern matching finds common formats only; an empty result does not prove a page is clean.
 */
export function findPotentialPii(events: RecordingEvent[]): PiiFinding[] {
  const nodes = new PrivacyNodeMirror();
  const findings: PiiFinding[] = [];
  const seen = new Set<string>();
  const scanner = new PrivacyScanner(nodes, finding => {
    const location = locationOf(finding);
    const isElement = finding.nodeId !== undefined;
    // Selectors are built when the value is found, before its element can be removed.
    const selector = isElement ? selectorFor(finding.nodeId, nodes) : finding.source ?? location;
    const kind = KINDS[finding.dataType];
    // Report each value once per place, not on every re-render.
    const key = [kind, location, finding.attribute ?? '', selector, finding.value].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({
      kind,
      confidence: finding.confidence,
      location,
      ...(finding.attribute !== undefined && { attribute: finding.attribute }),
      selector,
      timestamp: finding.timestamp,
      ...(isElement && { nodeId: finding.nodeId }),
      preview: preview(finding.value),
    });
  });
  for (const event of events) {
    nodes.processEvent(event);
    scanner.process(event);
  }
  return findings;
}

const SURFACES: Record<PiiFinding['location'], PrivacySurface> = {
  text: 'textContent',
  attribute: 'attribute',
  input: 'inputValue',
  url: 'url',
  route: 'url',
  tag: 'tag',
  console: 'console',
  network: 'network',
};

/** Masking options that would hide these findings; review them before copying into your config. */
export function suggestMaskingConfig(findings: PiiFinding[]): SuggestedMaskingConfig {
  return suggestFromFindings(
    findings.map(({ location, attribute, selector }) => ({ surface: SURFACES[location], attribute, selector })),
  );
}
