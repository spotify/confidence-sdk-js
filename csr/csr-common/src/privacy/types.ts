export const PRIVACY_DATA_TYPES = ['email', 'phone', 'paymentCard', 'iban', 'nationalId', 'authToken'] as const;
export type PrivacyDataType = (typeof PRIVACY_DATA_TYPES)[number];

export type PrivacyConfidence = 'low' | 'medium' | 'high';

/**
 * Where a value was recorded: element text, an attribute, a typed input value, the page URL
 * (including route changes), a `tag()` value, a console message, or a network request URL.
 */
export type PrivacySurface = 'textContent' | 'attribute' | 'inputValue' | 'url' | 'tag' | 'console' | 'network';
