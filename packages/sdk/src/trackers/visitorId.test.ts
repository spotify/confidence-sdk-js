/**
 * @jest-environment jsdom
 */
import { Trackable } from '../Trackable';
import { forgetVisitorIdentity, visitorIdentity } from './visitorId';

function createController() {
  return { setContext: jest.fn() } as unknown as jest.Mocked<Trackable.Controller>;
}

function clearCookies() {
  for (const path of ['/', '/blog', '/blog/post', '/docs']) {
    document.cookie = `cnfdVisitorId=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
}

describe('visitorIdentity', () => {
  beforeEach(() => {
    clearCookies();
    history.replaceState(null, '', '/blog/post');
  });

  it('sets the cookie on the root path when first visiting a nested page', () => {
    const controller = createController();
    visitorIdentity()(controller);
    const id = controller.setContext.mock.calls[0][0].visitor_id;

    history.replaceState(null, '', '/pricing');
    expect(document.cookie).toBe(`cnfdVisitorId=${id}`);
  });

  it('does not write expiring cookies for a new visitor', () => {
    const writes: string[] = [];
    const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
    jest.spyOn(document, 'cookie', 'set').mockImplementation(v => {
      writes.push(v);
      descriptor.set!.call(document, v);
    });
    visitorIdentity({ domain: 'localhost' })(createController());
    jest.restoreAllMocks();

    expect(writes).toHaveLength(1);
    expect(writes[0]).not.toContain('1970');
  });

  it('keeps an existing visitor id', () => {
    document.cookie = 'cnfdVisitorId=existing; path=/';
    const controller = createController();
    visitorIdentity()(controller);
    expect(controller.setContext).toHaveBeenCalledWith({ visitor_id: 'existing' });
  });

  it('moves the id from a folder-scoped cookie to the root path', () => {
    document.cookie = 'cnfdVisitorId=legacy; path=/blog';
    visitorIdentity()(createController());

    history.replaceState(null, '', '/pricing');
    expect(document.cookie).toBe('cnfdVisitorId=legacy');
  });

  it('keeps the root id when a folder-scoped copy also exists', () => {
    document.cookie = 'cnfdVisitorId=root; path=/';
    document.cookie = 'cnfdVisitorId=legacy; path=/blog';
    const controller = createController();
    visitorIdentity()(controller);

    expect(controller.setContext).toHaveBeenCalledWith({ visitor_id: 'root' });
    expect(document.cookie).toBe('cnfdVisitorId=root');
  });

  it('keeps the root id stable across sections with different folder copies', () => {
    document.cookie = 'cnfdVisitorId=root; path=/';
    document.cookie = 'cnfdVisitorId=blog; path=/blog';
    document.cookie = 'cnfdVisitorId=docs; path=/docs';
    const ids: unknown[] = [];
    for (const page of ['/blog/post', '/docs/start', '/pricing', '/blog/other']) {
      history.replaceState(null, '', page);
      const controller = createController();
      visitorIdentity()(controller);
      ids.push(controller.setContext.mock.calls[0][0].visitor_id);
    }

    expect(ids).toEqual(['root', 'root', 'root', 'root']);
    expect(document.cookie).toBe('cnfdVisitorId=root');
  });

  it('removes visitor_id from the context and keeps the cookie when closed', () => {
    document.cookie = 'cnfdVisitorId=existing; path=/';
    const controller = createController();
    const close = Trackable.setup(controller, visitorIdentity());

    close();

    expect(controller.setContext).toHaveBeenLastCalledWith({ visitor_id: undefined });
    expect(document.cookie).toBe('cnfdVisitorId=existing');
  });
});

describe('forgetVisitorIdentity', () => {
  beforeEach(() => {
    clearCookies();
    history.replaceState(null, '', '/blog/post');
  });

  it('deletes the root cookie and folder copies', () => {
    document.cookie = 'cnfdVisitorId=root; path=/';
    document.cookie = 'cnfdVisitorId=legacy; path=/blog';

    forgetVisitorIdentity();

    expect(document.cookie).toBe('');
  });

  it('deletes the cookie set with a domain', () => {
    const writes: string[] = [];
    const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
    jest.spyOn(document, 'cookie', 'set').mockImplementation(v => {
      writes.push(v);
      descriptor.set!.call(document, v);
    });
    forgetVisitorIdentity({ domain: '.example.com' });
    jest.restoreAllMocks();

    expect(writes).toContainEqual(expect.stringMatching(/1970.*domain=\.example\.com; path=\/$/));
  });
});
