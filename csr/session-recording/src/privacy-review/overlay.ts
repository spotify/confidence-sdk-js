import { maskWithStars, type ElementPrivacyClassifier } from '@spotify-confidence/csr-recorder';
import { REVIEW_PANEL_SELECTOR } from './recorder';

/** `visible`: recorded as-is. `masked`: recorded as stars. `blocked`: not recorded, a placeholder replays instead. */
export type OverlayState = 'visible' | 'masked' | 'blocked';

export type OverlayCounts = Record<OverlayState, number>;

export interface MaskingOverlay {
  /** Outline text and values that would be recorded as-is. */
  outlineRecorded(on: boolean): void;
  stop(): void;
}

type Rect = { left: number; top: number; width: number; height: number };
type Box = { state: OverlayState; rect: Rect; element: Element; offsetX: number; offsetY: number };
/** Remembers each element's state until the page changes, so scrolling only re-measures. */
export type StateCache = WeakMap<Element, OverlayState | null>;

export const OVERLAY_COLORS = { visible: '#d9480f' };

const SKIPPED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'META', 'LINK']);
const NON_VALUE_INPUTS = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio']);
// Button-like inputs show their value as a label, which is masked with text, not with inputs.
const LABEL_INPUTS = new Set(['submit', 'button', 'reset']);
// Past this a page is too dense for outlines to be readable anyway.
const MAX_BOXES = 3000;

const inputType = (element: Element) => (element.getAttribute('type') ?? '').toLowerCase();

function isFormValue(element: Element): boolean {
  if (element.tagName === 'TEXTAREA' || element.tagName === 'SELECT') return true;
  return element.tagName === 'INPUT' && !NON_VALUE_INPUTS.has(inputType(element));
}

function hasOwnText(element: Element): boolean {
  if (element.tagName === 'INPUT' && LABEL_INPUTS.has(inputType(element)))
    return Boolean(element.getAttribute('value'));
  for (const child of element.childNodes) {
    if (child.nodeType === 3 && child.textContent?.trim()) return true;
  }
  return false;
}

function classify(element: Element, classifier: ElementPrivacyClassifier): OverlayState | null {
  if (classifier.isBlocked(element)) return 'blocked';
  if (isFormValue(element)) return classifier.isInputMasked(element) ? 'masked' : 'visible';
  if (hasOwnText(element)) return classifier.isTextMasked(element) ? 'masked' : 'visible';
  return null;
}

function onScreen(rect: Rect, view: Window): boolean {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.top + rect.height > 0 &&
    rect.left + rect.width > 0 &&
    rect.top < view.innerHeight &&
    rect.left < view.innerWidth
  );
}

/** Classify every element on screen, walking into open shadow roots and same-origin iframes. */
export function collectBoxes(
  doc: Document,
  classifier: ElementPrivacyClassifier,
  cache: StateCache = new WeakMap(),
): Box[] {
  const boxes: Box[] = [];
  const view = doc.defaultView ?? window;

  const visit = (element: Element, offsetX: number, offsetY: number) => {
    if (boxes.length >= MAX_BOXES || SKIPPED_TAGS.has(element.tagName)) return;
    if (element.matches(REVIEW_PANEL_SELECTOR)) return;
    let state = cache.get(element);
    if (state === undefined) cache.set(element, (state = classify(element, classifier)));
    if (state) {
      const r = element.getBoundingClientRect();
      const rect = { left: r.left + offsetX, top: r.top + offsetY, width: r.width, height: r.height };
      if (onScreen(rect, view)) boxes.push({ state, rect, element, offsetX, offsetY });
    }
    // A blocked element's subtree isn't recorded at all.
    if (state === 'blocked') return;
    if (element.shadowRoot) for (const child of element.shadowRoot.children) visit(child, offsetX, offsetY);
    if (element.tagName === 'IFRAME') {
      try {
        const inner = (element as HTMLIFrameElement).contentDocument?.documentElement;
        const frame = element.getBoundingClientRect();
        if (inner) visit(inner, offsetX + frame.left + element.clientLeft, offsetY + frame.top + element.clientTop);
      } catch (_error) {
        // Cross-origin frames aren't recorded either.
      }
    }
    for (const child of element.children) visit(child, offsetX, offsetY);
  };

  if (doc.body) visit(doc.body, 0, 0);
  return boxes;
}

function isTransparent(color: string): boolean {
  return !color || color === 'transparent' || /rgba\(.*,\s*0\)$/.test(color);
}

/** The colour behind an element, so a masked box blends into the page. */
function backgroundOf(element: Element): string {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (!isTransparent(color)) return color;
  }
  return '#fff';
}

function setTextStyle(context: CanvasRenderingContext2D, style: CSSStyleDeclaration) {
  context.fillStyle = style.color || '#000';
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = 'middle';
}

function starsFor(context: CanvasRenderingContext2D, width: number): string {
  return '*'.repeat(Math.max(1, Math.floor(width / context.measureText('*').width)));
}

/** Masked form values and button labels: cover the field's content and draw its value as stars. */
function paintMaskedValue(context: CanvasRenderingContext2D, { rect, element }: Box) {
  const style = getComputedStyle(element);
  const value = isFormValue(element) ? (element as HTMLInputElement).value ?? '' : element.getAttribute('value') ?? '';
  const inset = 2;
  context.fillStyle = backgroundOf(element);
  context.fillRect(rect.left + inset, rect.top + inset, rect.width - inset * 2, rect.height - inset * 2);
  context.save();
  context.beginPath();
  context.rect(rect.left, rect.top, rect.width, rect.height);
  context.clip();
  setTextStyle(context, style);
  context.fillText(
    maskWithStars(value),
    rect.left + (parseFloat(style.paddingLeft) || inset),
    rect.top + rect.height / 2,
  );
  context.restore();
}

/** Masked text: cover each line of the element's own text, leaving unmasked children readable. */
function paintMaskedText(context: CanvasRenderingContext2D, { element, offsetX, offsetY }: Box) {
  const style = getComputedStyle(element);
  const background = backgroundOf(element);
  const range = element.ownerDocument.createRange();
  for (const child of element.childNodes) {
    if (child.nodeType !== 3 || !child.textContent?.trim()) continue;
    range.selectNodeContents(child);
    for (const line of range.getClientRects()) {
      const left = line.left + offsetX;
      const top = line.top + offsetY;
      context.fillStyle = background;
      context.fillRect(left, top, line.width, line.height);
      setTextStyle(context, style);
      context.fillText(starsFor(context, line.width), left, top + line.height / 2);
    }
  }
}

function paintBlocked(context: CanvasRenderingContext2D, { rect }: Box) {
  context.fillStyle = '#d0d0d0';
  context.fillRect(rect.left, rect.top, rect.width, rect.height);
  // Label only boxes it fits in; a small blocked avatar would otherwise spill the label over its neighbours.
  context.font = '12px system-ui, sans-serif';
  const label = 'Blocked';
  if (context.measureText(label).width + 12 > rect.width || rect.height < 24) return;
  context.fillStyle = '#555';
  context.textBaseline = 'top';
  context.fillText(label, rect.left + 6, rect.top + 6);
}

/**
 * The popup (menu, tooltip, dialog) covering the element's centre, if any, in canvas coordinates.
 * Painting over it would hide what's on screen, so it's cut out of the paint.
 */
function coveringRect({ element, rect, offsetX, offsetY }: Box): Rect | undefined {
  const root = element.getRootNode() as Document | ShadowRoot;
  if (typeof root.elementFromPoint !== 'function') return undefined;
  let hit = root.elementFromPoint(rect.left - offsetX + rect.width / 2, rect.top - offsetY + rect.height / 2);
  if (!hit || hit === element || element.contains(hit) || hit.contains(element)) return undefined;
  // Climb to the popup's outermost element that doesn't also contain this one.
  while (hit.parentElement && !hit.parentElement.contains(element)) hit = hit.parentElement;
  const r = hit.getBoundingClientRect();
  return { left: r.left + offsetX, top: r.top + offsetY, width: r.width, height: r.height };
}

function withCutout(context: CanvasRenderingContext2D, box: Box, paint: () => void) {
  const cutout = coveringRect(box);
  if (!cutout) {
    paint();
    return;
  }
  context.save();
  context.beginPath();
  context.rect(0, 0, context.canvas.width, context.canvas.height);
  context.rect(cutout.left, cutout.top, cutout.width, cutout.height);
  context.clip('evenodd');
  paint();
  context.restore();
}

/** Paint what the replay would look like over the live page: masked text as stars, blocked elements as placeholders. */
export function startMaskingOverlay(
  canvas: HTMLCanvasElement,
  classifier: ElementPrivacyClassifier,
  onCounts?: (counts: OverlayCounts) => void,
): MaskingOverlay {
  let frame = 0;
  let cache: StateCache = new WeakMap();
  let outline = false;

  const draw = () => {
    frame = 0;
    const boxes = collectBoxes(document, classifier, cache);
    const counts: OverlayCounts = { visible: 0, masked: 0, blocked: 0 };
    for (const { state } of boxes) counts[state]++;
    onCounts?.(counts);

    const ratio = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Blocked first: masked elements can't sit inside them, but recorded ones may sit on top of either.
    for (const box of boxes) if (box.state === 'blocked') withCutout(context, box, () => paintBlocked(context, box));
    for (const box of boxes) {
      if (box.state !== 'masked') continue;
      const isValue = box.element.tagName === 'INPUT' || isFormValue(box.element);
      withCutout(context, box, () => (isValue ? paintMaskedValue(context, box) : paintMaskedText(context, box)));
    }
    if (!outline) return;
    context.lineWidth = 2;
    context.strokeStyle = OVERLAY_COLORS.visible;
    for (const { state, rect } of boxes)
      if (state === 'visible') context.strokeRect(rect.left, rect.top, rect.width, rect.height);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const changed = () => {
    cache = new WeakMap();
    schedule();
  };

  // The canvas lives in the panel's shadow root, so drawing doesn't trigger this observer.
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true });
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  draw();

  return {
    outlineRecorded(on) {
      outline = on;
      schedule();
    },
    stop() {
      observer.disconnect();
      window.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
      canvas.width = canvas.height = 0;
    },
  };
}
