import { createElementPrivacyClassifier, DEFAULT_BLOCK_SELECTORS } from '@spotify-confidence/csr-recorder';
import { resolvePrivacyOptions } from '../privacy-options';
import { OVERLAY_COLORS, startMaskingOverlay, type MaskingOverlay } from './overlay';
import {
  REVIEW_PANEL_SELECTOR,
  startPrivacyReviewRecording,
  type PrivacyReviewOptions,
  type PrivacyReviewRecording,
} from './recorder';
import type { RecordingEvent } from '@spotify-confidence/csr-common';

type PanelState = 'idle' | 'recording' | 'opening' | 'previewed' | 'saved';

/** [start enabled, preview enabled, download enabled, default status] */
const PANEL_STATES: Record<PanelState, [boolean, boolean, boolean, string]> = {
  idle: [true, false, false, 'Ready to record.'],
  recording: [false, true, true, 'Recording locally. Explore the page, then preview it.'],
  opening: [false, false, false, 'Opening local preview…'],
  previewed: [true, false, true, ''],
  saved: [true, false, false, 'Review saved. Open the HTML file in your browser to replay it.'],
};

const PANEL_STYLES = `
  :host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; }
  * { box-sizing: border-box; }
  .panel { max-width: min(360px, calc(100vw - 32px)); padding: 14px; border: 1px solid #bed0c0;
    border-radius: 12px; background: #fff; color: #17382c; box-shadow: 0 8px 28px #0003;
    font: 14px/1.4 system-ui, sans-serif; position: relative; }
  strong { display: block; margin-bottom: 4px; font-size: 15px; }
  p { margin: 0 0 10px; }
  .buttons, .legend { display: flex; flex-wrap: wrap; gap: 6px; }
  button { padding: 7px 9px; border: 1px solid #577661; border-radius: 7px; background: #f5f8f2;
    color: #17382c; font: inherit; cursor: pointer; }
  button:disabled { opacity: .5; cursor: default; }
  button.on { background: #17382c; color: #fff; }
  .overlay { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; }
  .legend { margin-top: 8px; align-items: center; font-size: 12px; }
  .legend[hidden] { display: none; }
  .legend button { padding: 3px 7px; font-size: 12px; }
  .legend button::before { content: ''; display: inline-block; width: 10px; height: 10px; margin-right: 5px;
    vertical-align: -1px; border-radius: 2px; border: 2px solid ${OVERLAY_COLORS.visible}; }
  [role=status] { margin: 9px 0 0; font-size: 12px; }
`;

export interface PrivacyReviewControlsOptions extends PrivacyReviewOptions {
  /** Nonce for the panel's stylesheet when the application uses a style-src nonce. */
  styleNonce?: string;
  /** Called each time a review recording starts. */
  onRecordingStart?: () => void;
}

export interface PrivacyReviewControls {
  /** Add an event (e.g. a tag) to the review if one is recording. */
  addEvent(event: RecordingEvent): void;
  /** Stop any active capture and remove the panel. */
  destroy(): void;
}

/** Add a local review panel to a temporary test page or local-only build. */
export function mountPrivacyReviewControls(options: PrivacyReviewControlsOptions = {}): PrivacyReviewControls {
  const { styleNonce, onRecordingStart, ...recordingOptions } = options;
  const host = document.createElement('div');
  host.setAttribute('data-confidence-privacy-review-controls', '');
  const shadow = host.attachShadow({ mode: 'open' });
  // Static markup only: nothing from the page or the user is interpolated.
  shadow.innerHTML = `
    <style>${PANEL_STYLES}</style>
    <canvas class="overlay"></canvas>
    <div class="panel">
      <strong>Privacy review</strong>
      <p>Record a short journey and replay it locally. Nothing is sent to Confidence.</p>
      <div class="buttons">
        <button id="start" type="button">Start recording</button>
        <button id="preview" type="button">Stop &amp; preview</button>
        <button id="download" type="button">Download review</button>
        <button id="show-masking" type="button">Preview masking</button>
      </div>
      <div class="legend" hidden>
        <span id="counts"></span>
        <button id="outline" type="button">Outline recorded as-is</button>
      </div>
      <p id="status" role="status"></p>
    </div>`;
  if (styleNonce) shadow.querySelector('style')!.nonce = styleNonce;
  const $ = <T extends Element = HTMLButtonElement>(selector: string) => shadow.querySelector<T>(selector)!;
  const [start, preview, download, showMasking] = ['#start', '#preview', '#download', '#show-masking'].map(id => $(id));
  const canvas = $<HTMLCanvasElement>('canvas');
  const legend = $<HTMLElement>('.legend');
  const status = $<HTMLElement>('#status');
  const counts = $<HTMLElement>('#counts');
  const outline = $('#outline');
  document.body.appendChild(host);

  let review: PrivacyReviewRecording | undefined;
  let overlay: MaskingOverlay | undefined;

  const setState = (state: PanelState, message?: string) => {
    const [canStart, canPreview, canDownload, text] = PANEL_STATES[state];
    start.disabled = !canStart;
    preview.disabled = !canPreview;
    download.disabled = !canDownload;
    status.textContent = message ?? text;
  };
  setState('idle');

  // Paints what the replay would look like over the live page, without recording or changing it.
  const classifier = createElementPrivacyClassifier(resolvePrivacyOptions(recordingOptions));
  showMasking.addEventListener('click', () => {
    if (overlay) {
      overlay.stop();
      overlay = undefined;
    } else {
      overlay = startMaskingOverlay(canvas, classifier, ({ visible, masked, blocked }) => {
        counts.textContent = `On screen: ${visible} recorded as-is, ${masked} masked, ${blocked} blocked.`;
      });
      overlay.outlineRecorded(outline.classList.contains('on'));
    }
    legend.hidden = !overlay;
    showMasking.textContent = overlay ? 'Stop preview' : 'Preview masking';
    showMasking.classList.toggle('on', Boolean(overlay));
  });
  outline.addEventListener('click', () => {
    overlay?.outlineRecorded(outline.classList.toggle('on'));
  });

  start.addEventListener('click', () => {
    review = startPrivacyReviewRecording({
      ...recordingOptions,
      blocking: {
        selectors: [
          ...(recordingOptions.blocking?.selectors ?? recordingOptions.blockSelectors ?? DEFAULT_BLOCK_SELECTORS),
          REVIEW_PANEL_SELECTOR,
        ],
      },
    });
    onRecordingStart?.();
    setState('recording');
  });

  preview.addEventListener('click', async () => {
    if (!review) return;
    setState('opening');
    const result = await review.preview();
    if (result === 'empty') {
      review = undefined;
      setState('idle', 'Nothing was captured yet. Record for a little longer before previewing.');
      return;
    }
    const leaks = review.findings().length;
    const leakSummary = leaks
      ? ` ${leaks} possible personal data ${leaks === 1 ? 'value was' : 'values were'} recorded; see the review.`
      : ' No common personal data formats were found.';
    setState(
      'previewed',
      (result === 'opened'
        ? 'Preview opened in a new tab. Download a copy if you want to keep it.'
        : 'Your browser blocked the preview. Download the review to open it locally.') + leakSummary,
    );
  });

  download.addEventListener('click', () => {
    if (!review) return;
    review.download();
    review = undefined;
    setState('saved');
  });

  return {
    addEvent(event) {
      review?.addEvent(event);
    },
    destroy() {
      overlay?.stop();
      overlay = undefined;
      review?.stop();
      review = undefined;
      host.remove();
    },
  };
}
