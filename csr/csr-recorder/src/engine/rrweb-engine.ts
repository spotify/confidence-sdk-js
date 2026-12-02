import { RecordingPluginName, stripUrlQueryAndHash, type RecordingEvent } from '@spotify-confidence/csr-common';
import {
  RecordingConfig,
  DEFAULT_MASK_SELECTORS,
  DEFAULT_BLOCK_SELECTORS,
  type UrlAttribute,
  type UrlMasking,
} from '../types';
import { RecordingEngine } from './index';
import { EventType, IncrementalSource, MouseInteractions, record, takeFullSnapshot, type recordOptions } from 'rrweb';
import { getConsoleCapturePlugin } from './console-capture-plugin';
import { createOnceLogger } from '../capture-sanitizer';
import { isElement, isMasked, maskingFor, maskWithStars, type Masking } from './masking';

// rrweb's text masking never reaches attributes, so these are masked wherever text is.
const TEXT_ATTRIBUTES = new Set(['title', 'placeholder', 'aria-label', 'alt']);
// Only navigation URLs: stylesheet, sprite and media URLs need their query or fragment to replay.
const LINK_URL_ATTRIBUTES: [string, UrlAttribute][] = [
  ['href', 'href'],
  ['xlink:href', 'href'],
  ['ping', 'ping'],
];
const URL_ATTRIBUTES_BY_TAG: Record<string, [string, UrlAttribute][]> = {
  a: LINK_URL_ATTRIBUTES,
  area: LINK_URL_ATTRIBUTES,
  form: [['action', 'action']],
  button: [['formaction', 'formaction']],
  input: [['formaction', 'formaction']],
};
// When the element can't be identified, strip every URL attribute rather than record it unredacted.
const ALL_URL_ATTRIBUTES = [
  ...new Map(
    Object.values(URL_ATTRIBUTES_BY_TAG)
      .flat()
      .map(entry => [entry[0], entry]),
  ).values(),
];
const CONTACT_URL = /^\s*(mailto|tel):/i;

type RrwebPlugin = NonNullable<recordOptions<RecordingEvent>['plugins']>[number];

type ClickModifiers = Pick<MouseEvent, 'button' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>;

const BLOCKED_ELEMENT_ATTRIBUTE = 'data-csr-blocked-element';

type SerializedNode = {
  id?: number;
  type: number;
  tagName?: string;
  attributes?: Record<string, unknown>;
  childNodes?: SerializedNode[];
};

type SerializedNodeTracker = {
  blockedIframeIds: Set<number>;
  childIdsByParent: Map<number, Set<number>>;
  parentIdByNode: Map<number, number>;
};

function labelBlockedElement(node: SerializedNode, tracker: SerializedNodeTracker, parentId?: number): void {
  if (node.id !== undefined && parentId !== undefined) {
    const previousParentId = tracker.parentIdByNode.get(node.id);
    if (previousParentId !== undefined && previousParentId !== parentId) {
      tracker.childIdsByParent.get(previousParentId)?.delete(node.id);
    }
    tracker.parentIdByNode.set(node.id, parentId);
    const childIds = tracker.childIdsByParent.get(parentId) ?? new Set<number>();
    childIds.add(node.id);
    tracker.childIdsByParent.set(parentId, childIds);
  }

  const isBlockedElement =
    node.type === 2 &&
    node.tagName !== undefined &&
    node.attributes !== undefined &&
    typeof node.attributes.rr_width === 'string' &&
    typeof node.attributes.rr_height === 'string';

  if (isBlockedElement) {
    if (node.tagName === 'iframe' && node.id !== undefined) {
      tracker.blockedIframeIds.add(node.id);
    }
    node.attributes![BLOCKED_ELEMENT_ATTRIBUTE] = node.tagName;
    node.tagName = 'div';
  }

  node.childNodes?.forEach(child => labelBlockedElement(child, tracker, node.id ?? parentId));
}

function removeSerializedSubtree(rootId: number, parentId: number, tracker: SerializedNodeTracker): void {
  tracker.childIdsByParent.get(parentId)?.delete(rootId);
  const pendingIds = [rootId];

  while (pendingIds.length > 0) {
    const id = pendingIds.pop()!;
    const childIds = tracker.childIdsByParent.get(id);
    if (childIds) pendingIds.push(...childIds);
    tracker.blockedIframeIds.delete(id);
    tracker.childIdsByParent.delete(id);
    tracker.parentIdByNode.delete(id);
  }
}

/**
 * rrweb strips blocked elements down to their dimensions, but retains their
 * original tag name. Rebuild them as inert divs and keep the tag name as safe
 * metadata so players can render a useful placeholder label.
 */
function blockedElementLabelsPlugin(): RrwebPlugin {
  const tracker: SerializedNodeTracker = {
    blockedIframeIds: new Set<number>(),
    childIdsByParent: new Map<number, Set<number>>(),
    parentIdByNode: new Map<number, number>(),
  };

  return {
    name: RecordingPluginName.BlockedElementLabels,
    options: {},
    observer: () => () => {},
    eventProcessor: event => {
      if (event.type === EventType.FullSnapshot) {
        tracker.blockedIframeIds.clear();
        tracker.childIdsByParent.clear();
        tracker.parentIdByNode.clear();
        labelBlockedElement(event.data.node as SerializedNode, tracker);
      } else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Mutation) {
        if (event.data.isAttachIframe) {
          event.data.adds = event.data.adds.filter(add => !tracker.blockedIframeIds.has(add.parentId));
        }
        event.data.removes.forEach(remove => removeSerializedSubtree(remove.id, remove.parentId, tracker));
        event.data.adds.forEach(add => labelBlockedElement(add.node as SerializedNode, tracker, add.parentId));
      }

      return event;
    },
  };
}

type ClipboardAction = 'copy' | 'cut' | 'paste';

/**
 * Record clipboard actions and their DOM target without reading clipboard
 * contents. The resulting rrweb Plugin events can explain otherwise
 * surprising input changes during analysis.
 */
function clipboardActionsPlugin(): RrwebPlugin {
  let getId: ((node: Node) => number) | undefined;

  return {
    name: RecordingPluginName.Clipboard,
    options: {},
    getMirror: ({ nodeMirror }) => {
      getId = node => nodeMirror.getId(node);
    },
    observer: (callback, win) => {
      const actions: ClipboardAction[] = ['copy', 'cut', 'paste'];
      const handlers = actions.map(action => {
        const handler = (event: Event) => {
          const targetId = event.target instanceof win.Node ? getId?.(event.target) ?? -1 : -1;
          callback({ action, targetId });
        };

        win.document.addEventListener(action, handler, true);
        return () => win.document.removeEventListener(action, handler, true);
      });

      return () => handlers.forEach(remove => remove());
    },
  };
}

/**
 * rrweb does not include modifier keys in mouse-interaction events. Capture
 * the native click first, then add its safe, non-text metadata to the rrweb
 * event emitted during the same browser event dispatch.
 */
function clickModifiersPlugin(): RrwebPlugin {
  let pendingClick: ClickModifiers | null = null;

  return {
    name: RecordingPluginName.ClickModifiers,
    options: {},
    observer: (_callback, win) => {
      const onClick = (event: Event) => {
        const click = event as MouseEvent;
        const modifiers = {
          button: click.button,
          altKey: click.altKey,
          ctrlKey: click.ctrlKey,
          metaKey: click.metaKey,
          shiftKey: click.shiftKey,
        };
        pendingClick = modifiers;
        win.setTimeout(() => {
          if (pendingClick === modifiers) pendingClick = null;
        }, 0);
      };

      win.addEventListener('click', onClick, true);
      return () => win.removeEventListener('click', onClick, true);
    },
    eventProcessor: event => {
      if (
        pendingClick &&
        event.type === EventType.IncrementalSnapshot &&
        event.data.source === IncrementalSource.MouseInteraction &&
        event.data.type === MouseInteractions.Click
      ) {
        const click = pendingClick;
        pendingClick = null;
        return {
          ...event,
          data: { ...event.data, ...click },
        };
      }
      return event;
    },
  };
}

// Attributes shown to the user as text, or holding the same data, which maskInputs does not cover.
function isTextValue(name: string, element: Element | null): boolean {
  switch (element?.tagName) {
    // An option's label replaces its text in the list, and its value is often the same data.
    case 'OPTION':
      return name === 'value' || name === 'label';
    case 'OPTGROUP':
      return name === 'label';
    case 'BUTTON':
      return name === 'value';
    case 'INPUT':
      return name === 'value' && ['submit', 'button', 'reset'].includes(element.getAttribute('type') ?? '');
    default:
      return false;
  }
}

type UrlRewriter = (url: string, attribute: UrlAttribute, element: Element | null) => string;

function urlRewriter(maskUrls: UrlMasking | undefined, warn: (message: string) => void): UrlRewriter | null {
  if (maskUrls === 'keep') return null;
  if (typeof maskUrls !== 'function') {
    if (maskUrls !== undefined && maskUrls !== 'strip-query') {
      warn(`SECURITY: unknown maskUrls '${String(maskUrls)}'; stripping URL queries`);
    }
    return url => stripUrlQueryAndHash(url);
  }
  return (url, attribute, element) => {
    try {
      const result = maskUrls(url, { attribute, element });
      if (typeof result === 'string') return result;
      warn('SECURITY: maskUrls returned a non-string; stripping URL queries');
    } catch (_error) {
      warn('SECURITY: maskUrls threw; stripping URL queries');
    }
    return stripUrlQueryAndHash(url);
  };
}

function rewriteUrls(
  attributes: Record<string, unknown>,
  tagName: string | undefined,
  element: Element | null,
  rewrite: UrlRewriter,
): void {
  const tag = (tagName ?? element?.localName)?.toLowerCase();
  const urlAttributes = tag === undefined ? ALL_URL_ATTRIBUTES : URL_ATTRIBUTES_BY_TAG[tag];
  if (!urlAttributes) return;
  for (const [name, attribute] of urlAttributes) {
    const value = attributes[name];
    if (typeof value !== 'string' || CONTACT_URL.test(value)) continue;
    attributes[name] =
      attribute === 'ping'
        ? value
            .split(/\s+/)
            .filter(Boolean)
            .map(url => rewrite(url, attribute, element))
            .join(' ')
        : rewrite(value, attribute, element);
  }
}

function maskAttributes(
  attributes: Record<string, unknown>,
  element: Element | null,
  masking: Masking,
  rewriteUrl: UrlRewriter | null,
  tagName?: string,
): void {
  if (rewriteUrl) rewriteUrls(attributes, tagName, element, rewriteUrl);
  const followsText = (name: string) => TEXT_ATTRIBUTES.has(name) || isTextValue(name, element);
  const names = Object.keys(attributes).filter(
    name => typeof attributes[name] === 'string' && (followsText(name) || masking.maskAttributes.has(name)),
  );
  // Most elements carry none of these, so skip the ancestor walks for them.
  if (names.length === 0) return;
  const textMasked = isMasked(element, masking);
  // Listed attributes are masked everywhere except under a nearer data-csr-unmask.
  const listedMasked = textMasked || isMasked(element, { ...masking, maskAllText: true });
  for (const name of names) {
    if (masking.maskAttributes.has(name) ? listedMasked : textMasked) {
      attributes[name] = maskWithStars(attributes[name] as string);
    }
  }
}

function maskAttributesInTree(
  node: SerializedNode,
  getNode: (id: number) => Element | null,
  masking: Masking,
  rewriteUrl: UrlRewriter | null,
): void {
  if (node.type === 2 && node.attributes && node.id !== undefined) {
    maskAttributes(node.attributes, getNode(node.id), masking, rewriteUrl, node.tagName);
  }
  node.childNodes?.forEach(child => maskAttributesInTree(child, getNode, masking, rewriteUrl));
}

function maskedAttributesPlugin(masking: Masking, rewriteUrl: UrlRewriter | null): RrwebPlugin {
  let getNode: (id: number) => Element | null = () => null;

  return {
    name: 'csr/masked-attributes@1',
    options: {},
    observer: () => () => {},
    getMirror: ({ nodeMirror }) => {
      getNode = id => {
        const node = nodeMirror.getNode(id);
        return isElement(node) ? node : null;
      };
    },
    eventProcessor: event => {
      if (event.type === EventType.FullSnapshot) {
        maskAttributesInTree(event.data.node as SerializedNode, getNode, masking, rewriteUrl);
      } else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Mutation) {
        event.data.adds.forEach(add => maskAttributesInTree(add.node as SerializedNode, getNode, masking, rewriteUrl));
        event.data.attributes.forEach(change =>
          maskAttributes(change.attributes as Record<string, unknown>, getNode(change.id), masking, rewriteUrl),
        );
      }
      return event;
    },
  };
}

function maskTextOptions(masking: Masking) {
  if (masking.maskAllText) {
    // '*' makes rrweb ask maskTextFn about every text node.
    return {
      maskTextSelector: '*',
      maskTextFn: (text: string, element: HTMLElement | null) =>
        isMasked(element, masking) ? maskWithStars(text) : text,
    };
  }
  return masking.maskSelector ? { maskTextSelector: masking.maskSelector } : {};
}

/**
 * rrweb adapter — bundles rrweb so consumers don't take a peer-dep on it.
 */
export class RrwebEngine implements RecordingEngine {
  private stopFn: (() => void) | null = null;

  start(config: RecordingConfig, onEvent: (event: RecordingEvent) => void): void {
    const maskSelectors = config.maskSelectors ?? DEFAULT_MASK_SELECTORS;
    const blockSelectors = config.blockSelectors ?? DEFAULT_BLOCK_SELECTORS;

    const masking = maskingFor(config, maskSelectors);
    const rewriteUrl = urlRewriter(config.maskUrls, createOnceLogger(config.debugLogger));
    if (masking.maskAllText && config.maskInputs === false) {
      createOnceLogger(config.debugLogger)(
        'SECURITY: maskAllText is on but maskInputs is false, so typed and pre-filled input values are recorded unmasked',
      );
    }

    const plugins: RrwebPlugin[] = [
      clickModifiersPlugin(),
      clipboardActionsPlugin(),
      blockedElementLabelsPlugin(),
      maskedAttributesPlugin(masking, rewriteUrl),
    ];
    const consoleCapturePlugin = getConsoleCapturePlugin(config.captureConsoleLogs, config.debugLogger);
    if (consoleCapturePlugin) plugins.push(consoleCapturePlugin);

    this.stopFn =
      record<RecordingEvent>({
        emit: onEvent,
        maskAllInputs: config.maskInputs ?? true,
        ...maskTextOptions(masking),
        ...(blockSelectors.length ? { blockSelector: blockSelectors.join(',') } : {}),
        ...(plugins.length ? { plugins } : {}),
        ...(config.userTriggeredOnInput ? { userTriggeredOnInput: true } : {}),
        sampling: {
          mousemove: 100,
          input: 'last',
        },
        slimDOMOptions: 'all',
      }) ?? null;
  }

  takeFullSnapshot(): void {
    takeFullSnapshot(true);
  }

  stop(): void {
    this.stopFn?.();
    this.stopFn = null;
  }
}
