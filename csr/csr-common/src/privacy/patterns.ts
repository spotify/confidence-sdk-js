import type { PrivacyConfidence, PrivacyDataType } from './types';

export interface PatternMatch {
  dataType: PrivacyDataType;
  confidence: PrivacyConfidence;
  /** Shape of the match only, e.g. "16-digit Luhn-valid number"; safe to store. */
  patternDescription: string;
  /** The matched text. Personal data: never store or send it. */
  value: string;
  /** Offset of `value` in the scanned text. */
  index: number;
}

interface Pattern {
  dataType: PrivacyDataType;
  regex: RegExp;
  classify(
    match: string,
    context: MatchContext,
    before: string,
  ): Pick<PatternMatch, 'confidence' | 'patternDescription'> | null;
}

export interface MatchContext {
  /** Hostname of the recorded page, if known. */
  hostname?: string;
  /** The text is a URL, where bare digit runs are usually ids, not card numbers. */
  inUrl?: boolean;
}

// Second-level labels under a country code, as in shop.co.uk or shop.com.au.
const SECOND_LEVEL = /^(co|com|net|org|gov|ac|edu)$/;

// The brand label of a domain: "nextory" for nextory.se, mail.nextory.com and nextory.co.uk.
function brandOf(domain: string): string {
  const labels = domain.split('.');
  const tld = labels.length - 1;
  const brand = labels.length > 2 && labels[tld].length === 2 && SECOND_LEVEL.test(labels[tld - 1]) ? tld - 2 : tld - 1;
  return labels[brand] ?? '';
}

// The site's own domain, a subdomain of it, or a sister domain of the same brand.
function isSiteDomain(domain: string, hostname: string | undefined): boolean {
  if (!hostname) return false;
  const host = hostname.toLowerCase();
  const own = domain.toLowerCase();
  if (host === own || host.endsWith(`.${own}`)) return true;
  const brand = brandOf(own);
  return brand.length >= 3 && brand === brandOf(host);
}

// RFC 2606 / 6761 reserved names: placeholders, never a real person's address.
const RESERVED_EMAIL_DOMAIN = /(^|\.)(example\.(com|org|net)|test|invalid|localhost)$/i;
// Retina asset names such as logo@2x.png look like addresses.
const ASSET_NAME_DOMAIN = /^\d+x\.|\.(png|jpe?g|gif|webp|avif|svg)$/i;

// A URL parameter named for a card, e.g. "?card=", "&cc_number=" or "&cardNumber=", but not "?account_id=".
const CARD_PARAMETER = /[?&;#](?:[\w-]*[_-])?(?:credit[_-]?)?(?:card|cc|pan)(?:[_-]?(?:num(?:ber)?|no))?=$/i;

function digitsOf(value: string): string {
  return value.replace(/\D/g, '');
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function allSameDigit(digits: string): boolean {
  return /^(\d)\1*$/.test(digits);
}

function ibanValid(value: string): boolean {
  const compact = value.replace(/\s/g, '').toUpperCase();
  const rearranged = compact.slice(4) + compact.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const n = ch >= 'A' ? ch.charCodeAt(0) - 55 : Number(ch);
    remainder = Number(`${remainder}${n}`) % 97;
  }
  return remainder === 1;
}

function validDate(yy: number, mm: number, dd: number): boolean {
  if (mm < 1 || mm > 12) return false;
  // Swedish coordination numbers add 60 to the day.
  const day = dd > 60 ? dd - 60 : dd;
  const date = new Date(Date.UTC(2000 + yy, mm - 1, day));
  return date.getUTCMonth() === mm - 1 && date.getUTCDate() === day;
}

const PATTERNS: Pattern[] = [
  {
    dataType: 'authToken',
    regex: /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}/g,
    classify: () => ({
      confidence: 'high',
      patternDescription: 'JSON Web Token',
    }),
  },
  {
    dataType: 'authToken',
    regex: /\bBearer\s+[\w.~+/-]{20,}=*/g,
    classify: () => ({
      confidence: 'high',
      patternDescription: 'bearer credential',
    }),
  },
  {
    dataType: 'authToken',
    regex: /[?&#](?![\w-]*page[_-]token=)(?:[\w-]*[_-]token|token|api_key|apikey|session|sessionid)=([\w.~%-]{16,})/gi,
    classify: () => ({
      confidence: 'medium',
      patternDescription: 'credential-named URL parameter',
    }),
  },
  {
    dataType: 'authToken',
    regex: /[?&#](?:password|passwd|pwd|[\w-]*secret)=([^&#\s]+)/gi,
    classify: () => ({
      confidence: 'medium',
      patternDescription: 'password or secret URL parameter',
    }),
  },
  {
    dataType: 'email',
    regex: /\b[\w.%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})\b/g,
    classify(match, { hostname }) {
      const domain = match.slice(match.indexOf('@') + 1);
      if (RESERVED_EMAIL_DOMAIN.test(domain)) return null;
      if (ASSET_NAME_DOMAIN.test(domain)) return null;
      // An address at the site's own domain is one it publishes about itself.
      if (isSiteDomain(domain, hostname)) return null;
      return { confidence: 'high', patternDescription: 'address at an external domain' };
    },
  },
  {
    dataType: 'iban',
    regex: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g,
    classify(match) {
      const length = match.replace(/\s/g, '').length;
      if (length < 15 || length > 34 || !ibanValid(match)) return null;
      return {
        confidence: 'high',
        patternDescription: `${length}-character checksum-valid IBAN`,
      };
    },
  },
  {
    dataType: 'paymentCard',
    // Not part of a path segment, file name or slug such as "/4111….jpg".
    regex: /(?<![\w./-])[3-6]\d{3}(?:[ -]?\d){9,15}\b(?![./_-]?\w)/g,
    classify(match, { inUrl }, before) {
      const digits = digitsOf(match);
      if (digits.length < 13 || digits.length > 19) return null;
      if (inUrl && digits.length === match.length && !CARD_PARAMETER.test(before)) {
        return null;
      }
      // Only legacy Visa issued 13-digit cards; others are EANs and ISBNs.
      if (digits.length === 13 && digits[0] !== '4') return null;
      if (allSameDigit(digits) || !luhnValid(digits)) return null;
      return {
        confidence: 'high',
        patternDescription: `${digits.length}-digit Luhn-valid number`,
      };
    },
  },
  {
    dataType: 'nationalId',
    // Swedish personnummer: (YY)YYMMDD-NNNN, Luhn over the last ten digits.
    regex: /(?<![\d.])\b(?:19|20)?(\d{2})(\d{2})(\d{2})[-+]\d{4}\b(?!\.?\d)/g,
    classify(match) {
      const digits = digitsOf(match).slice(-10);
      const [yy, mm, dd] = [0, 2, 4].map(i => Number(digits.slice(i, i + 2)));
      if (!validDate(yy, mm, dd) || !luhnValid(digits)) return null;
      return {
        confidence: 'high',
        patternDescription: 'checksum-valid Swedish personal identity number',
      };
    },
  },
  {
    dataType: 'phone',
    // International form only: a leading + avoids order numbers and dates.
    regex: /(?<![\w+])\+\d{1,3}(?:[ .-]?\(?\d{1,4}\)?){2,5}(?![\w%]|\.\d)/g,
    classify(match) {
      // A signed decimal such as a result delta, e.g. "+12.3456789012345".
      if (/^\+\d+\.\d+$/.test(match)) return null;
      const digits = digitsOf(match);
      if (digits.length < 8 || digits.length > 15) return null;
      return {
        confidence: 'high',
        patternDescription: 'international phone number',
      };
    },
  },
  {
    dataType: 'phone',
    regex: /(?<![\w+])\(\d{3}\) ?\d{3}-\d{4}(?!\w)/g,
    classify: () => ({
      confidence: 'medium',
      patternDescription: 'North American phone number',
    }),
  },
];

/** Every suspected match in `text`, with overlapping lower-priority matches removed. */
export function matchPersonalData(text: string, context: MatchContext = {}): PatternMatch[] {
  const claimed: [number, number][] = [];
  const out: PatternMatch[] = [];
  for (const pattern of PATTERNS) {
    for (const m of text.matchAll(pattern.regex)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (claimed.some(([s, e]) => start < e && end > s)) continue;
      const result = pattern.classify(m[0], context, text.slice(Math.max(0, start - 40), start));
      if (!result) continue;
      claimed.push([start, end]);
      out.push({ dataType: pattern.dataType, ...result, value: m[0], index: start });
    }
  }
  return out;
}
