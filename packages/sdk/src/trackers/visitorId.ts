import { Trackable } from '../Trackable';
import { uuid, Cookie } from '../utils';

const COOKIE_NAME = 'cnfdVisitorId';

/**
 * Options for the visitor identity tracker.
 * @public
 */
export type VisitorIdentityOptions = {
  /** Set the cookie domain to share the visitor ID across subdomains (e.g. '.example.com'). */
  domain?: string;
};

/**
 * Visitor Identity which can be used in Cookies
 * @public  */
export const visitorIdentity =
  ({ domain }: VisitorIdentityOptions = {}): Trackable.Manager =>
  controller => {
    if (typeof document === 'undefined') return undefined;
    const cookieOptions: Parameters<typeof Cookie.set>[2] = {
      maxAge: 60 * 60 * 24 * 365 * 5,
      path: '/',
    };
    if (domain) {
      cookieOptions.domain = domain;
    }
    // Older versions set the cookie without a path, leaving copies scoped to the
    // folder of the landing page. Cookie order isn't guaranteed, so remove those
    // copies before reading: whatever is left is the root cookie.
    const folderValue = Cookie.get(COOKIE_NAME);
    let value = folderValue;
    if (folderValue !== undefined) {
      removeFolderCopies(domain);
      value = Cookie.get(COOKIE_NAME) ?? folderValue;
      // A root copy written before `domain` was configured would otherwise stay
      // alongside the domain cookie.
      if (domain) Cookie.set(COOKIE_NAME, '', { expires: new Date(0), path: '/' });
    }
    value ??= uuid();
    Cookie.set(COOKIE_NAME, value, cookieOptions);
    controller.setContext({ visitor_id: value });
    return () => {
      controller.setContext({ visitor_id: undefined });
    };
  };

/**
 * Deletes the visitor ID cookie wherever visitorIdentity wrote it, for example when a visitor declines cookies.
 * Pass the same options as to visitorIdentity. Close the visitorIdentity tracker first to also remove `visitor_id`
 * from the context.
 * @public
 */
export function forgetVisitorIdentity({ domain }: VisitorIdentityOptions = {}): void {
  if (typeof document === 'undefined') return;
  removeFolderCopies(domain);
  Cookie.set(COOKIE_NAME, '', { expires: new Date(0), path: '/' });
  if (domain) Cookie.set(COOKIE_NAME, '', { expires: new Date(0), path: '/', domain });
}

function removeFolderCopies(domain: string | undefined) {
  const segments = window.location.pathname.split('/').filter(Boolean);
  for (let i = 1; i <= segments.length; i++) {
    const path = `/${segments.slice(0, i).join('/')}`;
    Cookie.set(COOKIE_NAME, '', { expires: new Date(0), path });
    if (domain) Cookie.set(COOKIE_NAME, '', { expires: new Date(0), path, domain });
  }
}
