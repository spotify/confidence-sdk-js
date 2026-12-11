import { describe, expect, it } from 'vitest';
import { IncrementalSource, RecordingEventType, RecordingPluginName, type RecordingEvent } from '../events';
import { findPersonalData } from './scanner';
import { suggestMaskingConfig } from './suggest';

const el = (id: number, tagName: string, attributes: Record<string, string> = {}, childNodes: unknown[] = []) => ({
  id,
  type: 2,
  tagName,
  attributes,
  childNodes,
});
const text = (id: number, textContent: string) => ({ id, type: 3, textContent });

function recording(body: unknown[], later: object[] = [], href = 'https://shop.test/account') {
  return [
    { type: RecordingEventType.Meta, timestamp: 1_000, data: { href, width: 1, height: 1 } },
    {
      type: RecordingEventType.FullSnapshot,
      timestamp: 1_000,
      data: { node: { id: 1, type: 0, childNodes: [el(2, 'html', {}, [el(3, 'body', {}, body)])] } },
    },
    ...later,
  ] as RecordingEvent[];
}

const mutation = (timestamp: number, data: object) => ({
  type: RecordingEventType.IncrementalSnapshot,
  timestamp,
  data: { source: IncrementalSource.Mutation, adds: [], removes: [], texts: [], attributes: [], ...data },
});
const plugin = (plugin: string, payload: object) => ({
  type: RecordingEventType.Plugin,
  timestamp: 2_000,
  data: { plugin, payload },
});

const where = (events: RecordingEvent[]) =>
  findPersonalData(events).map(({ dataType, surface, nodeId, attribute, source, confidence }) => ({
    dataType,
    surface,
    nodeId,
    attribute,
    source,
    confidence,
  }));

describe('findPersonalData', () => {
  it('points text findings at their element and attribute findings at the attribute', () => {
    expect(
      where(
        recording([
          el(4, 'p', {}, [text(5, 'jordan.lee@gmail.com')]),
          el(6, 'img', { alt: 'Card 4111 1111 1111 1111' }),
        ]),
      ),
    ).toEqual([
      expect.objectContaining({ dataType: 'email', surface: 'textContent', nodeId: 4 }),
      expect.objectContaining({ dataType: 'paymentCard', surface: 'attribute', nodeId: 6, attribute: 'alt' }),
    ]);
  });

  it('finds values in mutations and typed input', () => {
    const events = recording(
      [el(4, 'p', {}, [text(5, 'Ready')]), el(6, 'input', {})],
      [
        mutation(2_000, {
          adds: [{ parentId: 3, node: el(7, 'b', {}, [text(8, 'later@gmail.com')]) }],
          texts: [{ id: 5, value: 'Sent to +46 70 123 45 67' }],
          attributes: [{ id: 6, attributes: { title: 'jordan@gmail.com' } }],
        }),
        {
          type: RecordingEventType.IncrementalSnapshot,
          timestamp: 3_000,
          data: { source: IncrementalSource.Input, id: 6, text: 'typed@gmail.com' },
        },
      ],
    );
    expect(where(events)).toEqual([
      expect.objectContaining({ dataType: 'email', surface: 'textContent', nodeId: 7 }),
      expect.objectContaining({ dataType: 'phone', surface: 'textContent', nodeId: 4 }),
      expect.objectContaining({ dataType: 'email', surface: 'attribute', attribute: 'title' }),
      expect.objectContaining({ dataType: 'email', surface: 'inputValue', nodeId: 6 }),
    ]);
  });

  it('ignores masked values, scripts, SVG geometry and rrweb attributes', () => {
    const events = recording(
      [
        el(4, 'input', { value: '********' }),
        el(5, 'script', {}, [text(6, 'const a = "jordan@gmail.com"')]),
        el(7, 'path', { d: 'M4111111111111111 0', 'stroke-dasharray': '4111111111111111' }),
        el(8, 'style', { _cssText: '.a{content:"jordan@gmail.com"}' }),
      ],
      [
        {
          type: RecordingEventType.IncrementalSnapshot,
          timestamp: 2_000,
          data: { source: IncrementalSource.Input, id: 4, text: '****' },
        },
      ],
    );
    expect(findPersonalData(events)).toEqual([]);
  });

  it('ignores placeholders and attributes added by Chrome on iOS or extensions', () => {
    expect(
      where(
        recording([
          el(4, 'input', { placeholder: 'you@company.com' }),
          el(5, 'body', { 'data-__gcrweb-annotatedpagecontent-processed': 'GB82WEST12345698765432' }),
          el(6, 'div', { 'data-extension-id': 'jordan.lee@gmail.com' }),
          el(7, 'div', { 'data-__user': 'jordan.lee@gmail.com' }),
        ]),
      ),
    ).toEqual([expect.objectContaining({ dataType: 'email', attribute: 'data-__user', nodeId: 7 })]);
  });

  it('reports contact links at low confidence and skips their href', () => {
    expect(where(recording([el(4, 'a', { href: 'mailto:jordan@gmail.com' }, [text(5, 'jordan@gmail.com')])]))).toEqual([
      expect.objectContaining({ dataType: 'email', confidence: 'low' }),
    ]);
  });

  it("skips addresses at the recorded site's own domain", () => {
    const events = recording([el(4, 'p', {}, [text(5, 'Write to help@shop.se')])], [], 'https://www.shop.se/');
    expect(findPersonalData(events)).toEqual([]);
  });

  it('ignores bare ids in URL attributes but not in text', () => {
    const events = recording([
      el(4, 'img', { src: 'https://bat.shop.test/p?rn=4111111111111111' }),
      el(5, 'p', {}, [text(6, '4111111111111111')]),
    ]);
    expect(where(events)).toEqual([expect.objectContaining({ dataType: 'paymentCard', surface: 'textContent' })]);
  });

  it('finds values in the page URL, route changes, requests, tags and console messages', () => {
    const events = recording(
      [],
      [
        plugin(RecordingPluginName.RouteChange, { from: '/', to: '/users/jordan%40gmail.com' }),
        plugin(RecordingPluginName.NetworkRequest, { initiator: 'fetch', method: 'GET', url: '/api?q=a@gmail.com' }),
        plugin(RecordingPluginName.Tag, { key: 'customer', value: 'b@gmail.com' }),
        plugin(RecordingPluginName.ConsoleLog, { level: 'log', payload: ['"c@gmail.com"'], trace: [] }),
      ],
      'https://shop.test/reset?token=8f14e45fceea167a5a36dedd4bea2543',
    );
    expect(where(events)).toEqual([
      expect.objectContaining({ dataType: 'authToken', surface: 'url', source: 'page' }),
      expect.objectContaining({ dataType: 'email', surface: 'url', source: 'route' }),
      expect.objectContaining({ dataType: 'email', surface: 'network', source: 'fetch GET' }),
      expect.objectContaining({ dataType: 'email', surface: 'tag', source: 'customer' }),
      expect.objectContaining({ dataType: 'email', surface: 'console', source: 'console.log' }),
    ]);
  });

  it('decodes escapes around a stray percent sign', () => {
    const events = recording([], [], 'https://shop.test/?q=100%&e=bob%40gmail.com');
    expect(where(events)).toEqual([expect.objectContaining({ dataType: 'email', surface: 'url' })]);
  });

  it('survives malformed mutation entries', () => {
    const events = [
      mutation(1, { texts: [null], attributes: [null], adds: 'x', removes: [null] }),
      ...recording([el(4, 'p', {}, [text(5, 'jordan@gmail.com')])]),
    ] as unknown as RecordingEvent[];
    expect(findPersonalData(events)).toHaveLength(1);
  });

  it('survives malformed events', () => {
    const events = [
      null,
      { type: RecordingEventType.FullSnapshot, timestamp: 1, data: {} },
      mutation(2, { adds: [null], attributes: [{ id: 99, attributes: null }] }),
      { type: RecordingEventType.Plugin, timestamp: 3, data: { plugin: RecordingPluginName.Tag } },
    ] as unknown as RecordingEvent[];
    expect(findPersonalData(events)).toEqual([]);
  });
});

describe('suggestMaskingConfig', () => {
  it('suggests specific selectors, attributes and input masking, but never a bare tag', () => {
    expect(
      suggestMaskingConfig([
        { surface: 'textContent', selector: '#greeting' },
        { surface: 'textContent', selector: 'p' },
        { surface: 'textContent' },
        { surface: 'attribute', attribute: 'aria-label' },
        { surface: 'inputValue' },
        { surface: 'url' },
        { surface: 'console' },
      ]),
    ).toEqual({ masking: { selectors: ['#greeting'], attributes: ['aria-label'], level: 'inputs' } });
  });
});
