// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';
import type { RecordingEvent } from '@spotify-confidence/csr-common';
import { RrwebEngine } from './rrweb-engine';
import type { RecordingConfig } from '../types';

// Uses the real rrweb so these assertions cover what is actually serialized.
async function recordedText(
  config: RecordingConfig,
  page: string | (() => void),
  mutate?: () => void,
): Promise<string> {
  if (typeof page === 'string') document.body.innerHTML = page;
  else page();
  const events: RecordingEvent[] = [];
  const engine = new RrwebEngine();
  engine.start(config, event => events.push(event));
  mutate?.();
  // rrweb emits mutations asynchronously.
  await new Promise(resolve => setTimeout(resolve, 0));
  engine.stop();
  return JSON.stringify(events);
}

describe('maskAllText', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('masks text outside data-csr-unmask and keeps text inside it', async () => {
    const wire = await recordedText(
      { maskAllText: true },
      '<p>jane@example.com</p><nav data-csr-unmask><a>Checkout</a></nav>',
    );
    expect(wire).not.toContain('jane@example.com');
    expect(wire).toContain('****************');
    expect(wire).toContain('Checkout');
  });

  it('lets maskSelectors override data-csr-unmask', async () => {
    const wire = await recordedText(
      { maskAllText: true, maskSelectors: ['.pii'] },
      '<section data-csr-unmask><h1>Account</h1><span class="pii">Jane Doe</span></section>',
    );
    expect(wire).toContain('Account');
    expect(wire).not.toContain('Jane Doe');
  });

  it('masks text added after the initial snapshot', async () => {
    const wire = await recordedText({ maskAllText: true }, '<div id="root"></div>', () => {
      document.getElementById('root')!.textContent = 'secret-order-123';
    });
    expect(wire).not.toContain('secret-order-123');
    expect(wire).toContain('*'.repeat('secret-order-123'.length));
  });

  it('masks everything when a maskSelector is invalid', async () => {
    const wire = await recordedText(
      { maskAllText: true, maskSelectors: ['[[invalid'] },
      '<p data-csr-unmask>Visible title</p>',
    );
    expect(wire).not.toContain('Visible title');
  });

  it('leaves text unmasked when maskAllText is off', async () => {
    expect(await recordedText({}, '<p>Plain copy</p>')).toContain('Plain copy');
  });

  it('lets the nearer of mask and unmask win, in both directions', async () => {
    const wire = await recordedText(
      { maskAllText: true, maskSelectors: ['.pii'] },
      '<section class="pii"><h2 data-csr-unmask>Order summary</h2><p>Jane Doe</p></section>',
    );
    expect(wire).toContain('Order summary');
    expect(wire).not.toContain('Jane Doe');
  });

  it('keeps data-csr-mask working alongside custom maskSelectors', async () => {
    const wire = await recordedText(
      { maskAllText: true, maskSelectors: ['.pii'] },
      '<section data-csr-unmask><h1>Orders</h1><span data-csr-mask>Jane Doe</span></section>',
    );
    expect(wire).toContain('Orders');
    expect(wire).not.toContain('Jane Doe');
  });

  it('masks the default attributes and button values, and leaves other attributes', async () => {
    const wire = await recordedText(
      { maskAllText: true },
      '<img alt="jane-alt"><button title="jane-title" aria-label="jane-label">x</button>' +
        '<input placeholder="jane-placeholder"><input type="submit" value="Pay as jane-submit">' +
        '<a href="/help" class="link">?</a><span data-csr-unmask title="Help centre">?</span>',
    );
    for (const leaked of ['jane-alt', 'jane-title', 'jane-label', 'jane-placeholder', 'jane-submit']) {
      expect(wire).not.toContain(leaked);
    }
    expect(wire).toContain('/help');
    expect(wire).toContain('"class":"link"');
    expect(wire).toContain('Help centre');
  });

  it('masks attributes set after the initial snapshot', async () => {
    const wire = await recordedText({ maskAllText: true }, '<button id="b">x</button>', () => {
      document.getElementById('b')!.setAttribute('title', 'jane@example.com');
      document.body.insertAdjacentHTML('beforeend', '<img alt="Jane Doe">');
    });
    expect(wire).not.toContain('jane@example.com');
    expect(wire).not.toContain('Jane Doe');
    expect(wire).toContain('*'.repeat('jane@example.com'.length));
  });

  it('masks option values along with their labels', async () => {
    const wire = await recordedText(
      { maskAllText: true },
      '<select><option value="jane@example.com">Jane Doe</option><option value="GB" selected>United Kingdom</option></select>',
    );
    for (const leaked of ['jane@example.com', 'Jane Doe', '"GB"', 'United Kingdom']) {
      expect(wire).not.toContain(leaked);
    }
  });

  it('warns once when maskInputs is off under maskAllText', async () => {
    const messages: string[] = [];
    await recordedText({ maskAllText: true, maskInputs: false, debugLogger: m => messages.push(m) }, '<p>x</p>');
    await recordedText({ maskAllText: true, debugLogger: m => messages.push(m) }, '<p>x</p>');
    expect(messages).toEqual([expect.stringMatching(/^SECURITY: maskAllText is on but maskInputs is false/)]);
  });

  it('leaves text input values to maskInputs', async () => {
    const wire = await recordedText(
      { maskAllText: true, maskInputs: false },
      '<input type="email" value="typed@example.com">',
    );
    expect(wire).toContain('typed@example.com');
  });

  function shadowHost(hostAttributes: string, shadowHtml: string, doc: Document = document): void {
    doc.body.innerHTML = `<div id="host" ${hostAttributes}></div>`;
    doc.getElementById('host')!.attachShadow({ mode: 'open' }).innerHTML = shadowHtml;
  }

  it('applies data-csr-unmask on a shadow host to its shadow content', async () => {
    const wire = await recordedText({ maskAllText: true }, () => shadowHost('data-csr-unmask', '<p>Shadow title</p>'));
    expect(wire).toContain('Shadow title');
  });

  it('lets a mask inside a shadow root win over data-csr-unmask on its host', async () => {
    const wire = await recordedText({ maskAllText: true, maskSelectors: ['.pii'] }, () =>
      shadowHost('data-csr-unmask', '<h3>Profile</h3><span class="pii" title="Jane title">Jane Doe</span>'),
    );
    expect(wire).toContain('Profile');
    expect(wire).not.toContain('Jane Doe');
    expect(wire).not.toContain('Jane title');
  });

  it('crosses shadow boundaries inside same-origin iframes', async () => {
    const wire = await recordedText({ maskAllText: true, maskSelectors: ['.pii'] }, () => {
      const frame = document.createElement('iframe');
      document.body.appendChild(frame);
      shadowHost('data-csr-unmask', '<h3>Profile</h3><span class="pii">Jane Doe</span>', frame.contentDocument!);
    });
    expect(wire).toContain('Profile');
    expect(wire).not.toContain('Jane Doe');
  });
});

describe('maskAttributes', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('masks attributes only where text is masked when maskAllText is off', async () => {
    const wire = await recordedText(
      { maskSelectors: ['.pii'] },
      '<p title="Public tooltip">Plain copy</p><span class="pii" title="jane-title"><img alt="jane-alt"></span>',
    );
    expect(wire).toContain('Plain copy');
    expect(wire).toContain('Public tooltip');
    expect(wire).not.toContain('jane-title');
    expect(wire).not.toContain('jane-alt');
  });

  it('leaves attributes alone with the default config outside data-csr-mask', async () => {
    const wire = await recordedText({}, '<img alt="Team photo" title="Team tooltip">');
    expect(wire).toContain('Team photo');
    expect(wire).toContain('Team tooltip');
  });

  it('masks listed attributes on every element and keeps the defaults where text is masked', async () => {
    const wire = await recordedText(
      { maskAttributes: ['href', 'data-user'] },
      '<a href="mailto:jane@example.com" data-user="jane-user" title="Help">e</a>' +
        '<p data-csr-mask title="jane-title">x</p>',
    );
    expect(wire).not.toContain('jane@example.com');
    expect(wire).not.toContain('jane-user');
    expect(wire).toContain('Help');
    expect(wire).not.toContain('jane-title');
  });

  it('keeps listed attributes under a nearer data-csr-unmask', async () => {
    const wire = await recordedText({ maskAttributes: ['href'] }, '<nav data-csr-unmask><a href="/orders">o</a></nav>');
    expect(wire).toContain('/orders');
  });
});

describe('maskDropdowns', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const dropdown =
    '<select><option value="saved-address-id">12 Jane Street</option></select>' +
    '<datalist id="cities"><option value="Stockholm">Stockholm</option></datalist>';

  it('records dropdowns as they are by default', async () => {
    const wire = await recordedText({}, dropdown);
    expect(wire).toContain('12 Jane Street');
    expect(wire).toContain('saved-address-id');
  });

  it('masks option labels and values when set', async () => {
    const wire = await recordedText({ maskDropdowns: true }, dropdown);
    expect(wire).not.toContain('12 Jane Street');
    expect(wire).not.toContain('saved-address-id');
    expect(wire).not.toContain('Stockholm');
  });

  it('masks options added after the initial snapshot', async () => {
    const wire = await recordedText({ maskDropdowns: true }, '<select id="s"></select>', () => {
      const option = document.createElement('option');
      option.value = 'late-value';
      option.textContent = 'Late label';
      document.getElementById('s')!.appendChild(option);
    });
    expect(wire).not.toContain('late-value');
    expect(wire).not.toContain('Late label');
  });

  it('masks option and group labels when set', async () => {
    const wire = await recordedText(
      { maskDropdowns: true },
      '<select><optgroup label="group-secret"><option label="label-secret" value="v"></option></optgroup></select>',
    );
    expect(wire).not.toContain('group-secret');
    expect(wire).not.toContain('label-secret');
  });
});

describe('button values', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('are masked only where text is masked', async () => {
    const wire = await recordedText(
      { maskSelectors: ['[data-pii]'] },
      '<div data-pii><button value="pii-button"></button><input type="submit" value="pii-submit"></div>' +
        '<button value="public-button"></button><input type="submit" value="public-submit">',
    );
    expect(wire).not.toContain('pii-button');
    expect(wire).not.toContain('pii-submit');
    expect(wire).toContain('public-button');
    expect(wire).toContain('public-submit');
  });
});

describe('combined selector and attribute masking', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('masks every listed PII location and keeps public text', async () => {
    const wire = await recordedText(
      {
        maskSelectors: ['[data-pii]', '[aria-label^="Account menu for"]', '[class*="AddressCard_root"]'],
        maskDropdowns: true,
      },
      '<h1>Order summary</h1>' +
        '<input value="typed-email@example.com"><textarea>typed-note</textarea>' +
        '<button aria-label="Account menu for avatar-user" title="avatar-title"><img alt="avatar-alt"></button>' +
        '<section class="AddressCard_root__x1y2"><p>Saved address line</p></section>' +
        '<span data-pii title="pii-title" data-x="1"><img alt="pii-alt"><input placeholder="pii-placeholder">' +
        '<button value="pii-button-value">Pay</button></span>' +
        '<select><option value="option-value">Option label</option></select>' +
        '<button value="public-value" title="Public tooltip">Continue</button>',
    );
    for (const secret of [
      'typed-email@example.com',
      'typed-note',
      'avatar-user',
      'avatar-title',
      'avatar-alt',
      'Saved address line',
      'pii-title',
      'pii-alt',
      'pii-placeholder',
      'pii-button-value',
      'option-value',
      'Option label',
    ]) {
      expect(wire).not.toContain(secret);
    }
    expect(wire).toContain('Order summary');
    expect(wire).toContain('Continue');
    expect(wire).toContain('public-value');
    expect(wire).toContain('Public tooltip');
  });
});

describe('maskUrls', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const page =
    '<a href="/register/planinfo?external_transaction_token=tok123#plan">Plans</a>' +
    '<form action="/search?session=abc"><button formaction="/save?id=42">Save</button></form>';

  it('strips queries and fragments from href, action and formaction by default', async () => {
    const wire = await recordedText({}, page);
    expect(wire).toContain('/register/planinfo');
    expect(wire).not.toContain('tok123');
    expect(wire).not.toContain('#plan');
    expect(wire).toContain('/search');
    expect(wire).not.toContain('session=abc');
    expect(wire).toContain('/save');
    expect(wire).not.toContain('id=42');
  });

  it('strips queries from links added and changed after the snapshot', async () => {
    const wire = await recordedText({}, '<div id="root"><a id="link" href="/a">A</a></div>', () => {
      document.getElementById('root')!.insertAdjacentHTML('beforeend', '<a href="/b?added=tok456">B</a>');
      document.getElementById('link')!.setAttribute('href', '/a?changed=tok789');
    });
    expect(wire).not.toContain('tok456');
    expect(wire).not.toContain('tok789');
  });

  it('leaves stylesheet, sprite and media URLs alone so the replay still loads them', async () => {
    const wire = await recordedText(
      {},
      '<link rel="stylesheet" href="https://fonts.example.com/css2?family=Inter">' +
        '<svg><use href="#icon-search"></use><use href="/sprite.svg#icon-x"></use></svg>',
    );
    expect(wire).toContain('family=Inter');
    expect(wire).toContain('#icon-search');
    expect(wire).toContain('/sprite.svg#icon-x');
  });

  it('strips area, SVG link and ping URLs', async () => {
    const wire = await recordedText(
      {},
      '<map><area href="/a?area_token=tok1"></map>' +
        '<svg><a xlink:href="/b?svg_token=tok2"><text>x</text></a></svg>' +
        '<a href="/c" ping="/p?ping_token=tok3 https://t.example.com/q?id=tok4">c</a>',
    );
    expect(wire).not.toContain('tok1');
    expect(wire).not.toContain('tok2');
    expect(wire).not.toContain('tok3');
    expect(wire).not.toContain('tok4');
    expect(wire).toContain('https://t.example.com/q');
  });

  it('leaves src, mailto and tel links alone', async () => {
    const wire = await recordedText(
      {},
      '<img src="/cover.jpg?w=320"><a href="mailto:help@example.com?subject=Hi">Mail</a><a href="tel:+46123">Call</a>',
    );
    expect(wire).toContain('/cover.jpg?w=320');
    expect(wire).toContain('mailto:help@example.com?subject=Hi');
    expect(wire).toContain('tel:+46123');
  });

  it("records URLs as they are with 'keep'", async () => {
    const wire = await recordedText({ maskUrls: 'keep' }, page);
    expect(wire).toContain('external_transaction_token=tok123');
    expect(wire).toContain('session=abc');
  });

  it('applies a custom function with the attribute name', async () => {
    const seen: string[] = [];
    const wire = await recordedText(
      {
        maskUrls: (url, { attribute }) => {
          seen.push(attribute);
          return url.replace(/external_transaction_token=[^&#]*/, 'external_transaction_token=REDACTED');
        },
      },
      page,
    );
    expect(wire).toContain('external_transaction_token=REDACTED');
    expect(wire).not.toContain('tok123');
    expect(seen).toEqual(expect.arrayContaining(['href', 'action', 'formaction']));
  });

  it('strips queries when the custom function throws or returns a non-string', async () => {
    const logs: string[] = [];
    const throwing = await recordedText(
      {
        maskUrls: () => {
          throw new Error('boom');
        },
        debugLogger: message => logs.push(message),
      },
      page,
    );
    expect(throwing).not.toContain('tok123');
    expect(throwing).toContain('/register/planinfo');
    expect(logs.some(log => log.includes('maskUrls threw'))).toBe(true);

    const nonString = await recordedText({ maskUrls: (() => undefined) as never }, page);
    expect(nonString).not.toContain('tok123');
  });

  it('strips queries for an unknown setting', async () => {
    const wire = await recordedText({ maskUrls: 'strip' as never }, page);
    expect(wire).not.toContain('tok123');
  });

  it('still masks the whole value when href is in maskAttributes', async () => {
    const wire = await recordedText({ maskAttributes: ['href'] }, page);
    expect(wire).not.toContain('/register/planinfo');
  });
});
