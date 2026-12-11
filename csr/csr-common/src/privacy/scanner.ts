import { IncrementalSource, RecordingEventType, RecordingPluginName, type RecordingEvent } from '../events';
import { matchPersonalData, type PatternMatch } from './patterns';
import type { PrivacySurface } from './types';

/** The parts of a recorded DOM node the scanner reads. */
export interface PrivacyNode {
  tagName?: string;
  attributes?: Record<string, unknown>;
}

/**
 * Looks up recorded nodes by id. It must have processed an event before the scanner sees it,
 * so a consumer with its own DOM mirror can share it instead of keeping a second one.
 */
export interface PrivacyNodeLookup {
  getNode(id: number): PrivacyNode | undefined;
  getParent(id: number): number | undefined;
}

/** Suspected personal data in a recording. `value` is the data itself: never store or send it. */
export interface PrivacyFinding extends PatternMatch {
  surface: PrivacySurface;
  /** Event timestamp (ms since epoch). */
  timestamp: number;
  /** The element holding the value; text findings point at their parent element. */
  nodeId?: number;
  /** Attribute name, when `surface` is `attribute`. */
  attribute?: string;
  /**
   * What recorded a non-DOM value: `page` or `route` for URLs, the key for tags, the level for
   * console messages (`console.error`), and the initiator and method for requests (`fetch GET`).
   */
  source?: string;
}

type SerializedNode = PrivacyNode & {
  id?: number;
  type?: number;
  textContent?: string;
  childNodes?: SerializedNode[];
};

type MutationData = {
  source: number;
  adds?: { parentId: number; node: SerializedNode }[];
  removes?: { id: number }[];
  texts?: { id: number; value: string | null }[];
  attributes?: { id: number; attributes: Record<string, unknown> }[];
};

type InputData = { source: number; id: number; text?: string };

type PluginData = { plugin?: string; payload?: Record<string, unknown> };

const ELEMENT_NODE = 2;
const TEXT_NODE = 3;
const NON_CONTENT_TAGS = new Set(['script', 'style', 'noscript', 'template']);
// Identifiers, styling and (mostly SVG) geometry, whose digit runs look like card and phone numbers.
const NON_CONTENT_ATTRIBUTES = new Set([
  'class',
  'id',
  'style',
  'xmlns',
  'd',
  'points',
  'viewBox',
  'transform',
  'gradientTransform',
  'patternTransform',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'dx',
  'dy',
  'width',
  'height',
  'offset',
  'rotate',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-width',
  'path',
  'values',
  'keyTimes',
  'keySplines',
  'kernelMatrix',
  'tableValues',
  // Example text the page author wrote, not data about the visitor.
  'placeholder',
  // Added by browser extensions.
  'data-extension-id',
]);
const URL_ATTRIBUTES = new Set(['href', 'src', 'srcset', 'action', 'formaction', 'poster', 'data', 'cite', 'ping']);
// Often a published support contact, so personal data shown in one is reported at low confidence.
const CONTACT_LINK = /^\s*(mailto|tel):/i;

const isMasked = (value: string) => /^\*+$/.test(value);

// Decodes each escape on its own, so one stray `%` doesn't leave the rest of a URL encoded.
function decodeUrl(value: string): string {
  return value.replace(/(?:%[0-9a-f]{2})+/gi, run => {
    try {
      return decodeURIComponent(run);
    } catch (_error) {
      return run;
    }
  });
}

function hostnameOf(href: string): string | undefined {
  try {
    return new URL(href).hostname;
  } catch (_error) {
    return undefined;
  }
}

/**
 * Finds suspected personal data in recording events, one event at a time and in recording order:
 * element text and attributes, typed input values, page URLs, `tag()` values, console messages and
 * request URLs. Masked values never match. Pattern matching finds common formats only; finding
 * nothing does not prove a recording is clean.
 */
export class PrivacyScanner {
  private hostname: string | undefined;
  private timestamp = 0;

  constructor(
    private readonly nodes: PrivacyNodeLookup,
    private readonly onFinding: (finding: PrivacyFinding) => void,
  ) {}

  process(event: RecordingEvent): void {
    // A malformed event must never break a scan.
    try {
      this.processEvent(event);
    } catch (_error) {
      // Skip the rest of a malformed event.
    }
  }

  private processEvent(event: RecordingEvent): void {
    if (!event || typeof event !== 'object') return;
    this.timestamp = event.timestamp;
    if (event.type === RecordingEventType.Meta) {
      const href = (event.data as { href?: unknown } | undefined)?.href;
      if (typeof href !== 'string') return;
      this.hostname = hostnameOf(href) ?? this.hostname;
      this.scanUrl(href, 'url', 'page');
    } else if (event.type === RecordingEventType.FullSnapshot) {
      this.scanTree((event.data as { node?: SerializedNode } | undefined)?.node);
    } else if (event.type === RecordingEventType.IncrementalSnapshot) {
      const data = event.data as (MutationData & InputData) | undefined;
      if (data?.source === IncrementalSource.Mutation) {
        data.adds?.forEach(add => this.scanTree(add?.node));
        data.texts?.forEach(({ id, value }) => {
          const owner = this.nodes.getParent(id);
          if (value && owner !== undefined) this.scanText(value, owner);
        });
        data.attributes?.forEach(({ id, attributes }) => {
          for (const [name, value] of Object.entries(attributes ?? {})) this.scanAttribute(name, value, id);
        });
      } else if (data?.source === IncrementalSource.Input && typeof data.text === 'string') {
        if (!isMasked(data.text)) this.scan(data.text, { surface: 'inputValue', nodeId: data.id });
      }
    } else if (event.type === RecordingEventType.Plugin) {
      this.scanPlugin(event.data as PluginData | undefined);
    }
  }

  private scanPlugin(data: PluginData | undefined): void {
    const payload = data?.payload;
    if (!payload || typeof payload !== 'object') return;
    switch (data.plugin) {
      case RecordingPluginName.RouteChange:
        if (typeof payload.to === 'string') this.scanUrl(payload.to, 'url', 'route');
        break;
      case RecordingPluginName.NetworkRequest:
        if (typeof payload.url === 'string') {
          this.scanUrl(payload.url, 'network', `${String(payload.initiator)} ${String(payload.method)}`);
        }
        break;
      case RecordingPluginName.Tag:
        if (typeof payload.value === 'string') {
          this.scan(payload.value, { surface: 'tag', source: String(payload.key) });
        }
        break;
      case RecordingPluginName.ConsoleLog: {
        const source = `console.${String(payload.level)}`;
        for (const list of [payload.payload, payload.trace]) {
          if (!Array.isArray(list)) continue;
          for (const value of list) if (typeof value === 'string') this.scan(value, { surface: 'console', source });
        }
        break;
      }
      default:
    }
  }

  private scanUrl(url: string, surface: PrivacySurface, source: string): void {
    this.scan(decodeUrl(url), { surface, source, inUrl: true });
  }

  private scanTree(node: SerializedNode | undefined): void {
    if (!node || typeof node !== 'object') return;
    if (node.type === ELEMENT_NODE) {
      if (node.tagName && NON_CONTENT_TAGS.has(node.tagName)) return;
      if (node.id !== undefined) {
        for (const [name, value] of Object.entries(node.attributes ?? {})) this.scanAttribute(name, value, node.id);
      }
    } else if (node.type === TEXT_NODE && node.textContent && node.id !== undefined) {
      const owner = this.nodes.getParent(node.id);
      if (owner !== undefined) this.scanText(node.textContent, owner);
    }
    node.childNodes?.forEach(child => this.scanTree(child));
  }

  private scanText(text: string, ownerId: number): void {
    const tagName = this.nodes.getNode(ownerId)?.tagName;
    if (tagName && NON_CONTENT_TAGS.has(tagName)) return;
    this.scan(text, { surface: 'textContent', nodeId: ownerId, lowConfidence: this.inContactLink(ownerId) });
  }

  private inContactLink(id: number): boolean {
    for (let p: number | undefined = id; p !== undefined; p = this.nodes.getParent(p)) {
      const node = this.nodes.getNode(p);
      if (node?.tagName === 'a') {
        const href = node.attributes?.href;
        return typeof href === 'string' && CONTACT_LINK.test(href);
      }
    }
    return false;
  }

  private scanAttribute(name: string, value: unknown, id: number): void {
    if (typeof value !== 'string' || !value || isMasked(value)) return;
    // rrweb's own attributes, such as inlined stylesheets (`_cssText`) and `rr_*` state.
    if (NON_CONTENT_ATTRIBUTES.has(name) || name.startsWith('rr_') || name.startsWith('_')) return;
    // Added by the browser, such as Chrome on iOS's `data-__gcrweb-*` ids, which can pass an IBAN check.
    if (name.startsWith('data-__')) return;
    if (name === 'href' && CONTACT_LINK.test(value)) return;
    const tagName = this.nodes.getNode(id)?.tagName;
    if (name === 'value' && (tagName === 'input' || tagName === 'textarea')) {
      this.scan(value, { surface: 'inputValue', nodeId: id });
      return;
    }
    this.scan(value, { surface: 'attribute', nodeId: id, attribute: name, inUrl: URL_ATTRIBUTES.has(name) });
  }

  private scan(
    text: string,
    where: {
      surface: PrivacySurface;
      nodeId?: number;
      attribute?: string;
      source?: string;
      inUrl?: boolean;
      lowConfidence?: boolean;
    },
  ): void {
    const { surface, nodeId, attribute, source, inUrl, lowConfidence } = where;
    for (const match of matchPersonalData(text, { hostname: this.hostname, inUrl })) {
      this.onFinding({
        ...match,
        ...(lowConfidence && { confidence: 'low' as const }),
        surface,
        timestamp: this.timestamp,
        ...(nodeId !== undefined && { nodeId }),
        ...(attribute !== undefined && { attribute }),
        ...(source !== undefined && { source }),
      });
    }
  }
}

/**
 * A minimal mirror of the recorded DOM: each node's tag, attributes and parent. Process each
 * event with it before the scanner sees the event.
 */
export class PrivacyNodeMirror implements PrivacyNodeLookup {
  private readonly nodes = new Map<number, PrivacyNode & { parentId?: number }>();

  getNode(id: number): PrivacyNode | undefined {
    return this.nodes.get(id);
  }

  getParent(id: number): number | undefined {
    return this.nodes.get(id)?.parentId;
  }

  processEvent(event: RecordingEvent): void {
    try {
      this.apply(event);
    } catch (_error) {
      // Skip the rest of a malformed event.
    }
  }

  private apply(event: RecordingEvent): void {
    if (!event || typeof event !== 'object') return;
    if (event.type === RecordingEventType.FullSnapshot) {
      this.nodes.clear();
      this.add((event.data as { node?: SerializedNode } | undefined)?.node);
    } else if (event.type === RecordingEventType.IncrementalSnapshot) {
      const data = event.data as MutationData | undefined;
      if (data?.source !== IncrementalSource.Mutation) return;
      data.removes?.forEach(remove => this.nodes.delete(remove?.id));
      data.adds?.forEach(add => this.add(add?.node, add?.parentId));
      data.attributes?.forEach(({ id, attributes }) => {
        const node = this.nodes.get(id);
        if (node) node.attributes = { ...node.attributes, ...attributes };
      });
    }
  }

  private add(node: SerializedNode | undefined, parentId?: number): void {
    if (!node || typeof node !== 'object') return;
    if (node.id !== undefined) {
      this.nodes.set(node.id, { tagName: node.tagName, attributes: { ...node.attributes }, parentId });
    }
    node.childNodes?.forEach(child => this.add(child, node.id ?? parentId));
  }
}

/** Every suspected personal data value in `events`, in recording order. Runs entirely locally. */
export function findPersonalData(events: Iterable<RecordingEvent>): PrivacyFinding[] {
  const mirror = new PrivacyNodeMirror();
  const findings: PrivacyFinding[] = [];
  const scanner = new PrivacyScanner(mirror, finding => findings.push(finding));
  for (const event of events) {
    mirror.processEvent(event);
    scanner.process(event);
  }
  return findings;
}
