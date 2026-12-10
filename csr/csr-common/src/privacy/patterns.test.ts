import { describe, expect, it } from 'vitest';
import { matchPersonalData } from './patterns';

const types = (text: string) => matchPersonalData(text).map(m => m.dataType);

describe('matchPersonalData', () => {
  it.each([
    ['Signed in as jordan.lee@gmail.com', 'email'],
    ['Call +46 70 123 45 67 for help', 'phone'],
    ['Call (415) 555-0132', 'phone'],
    ['Call +1 (555) 123-4567', 'phone'],
    ['Call +447911123456', 'phone'],
    ['Call +46.70.123.45.67', 'phone'],
    ['Call +46 70 123 45 67.', 'phone'],
    ['Card 4111 1111 1111 1111 saved', 'paymentCard'],
    ['Card 5500-0000-0000-0004', 'paymentCard'],
    ['Pay to SE45 5000 0000 0583 9825 7466', 'iban'],
    ['Pay to GB82WEST12345698765432', 'iban'],
    ['Personnummer 19811218-9876', 'nationalId'],
    ['Personnummer 811218-9876', 'nationalId'],
    ['Jordan,4111111111111111,12/27', 'paymentCard'],
    ['id,card\n1,4111111111111111', 'paymentCard'],
    ['[1,4111111111111111]', 'paymentCard'],
    ['Jordan,19811218-9876,Stockholm', 'nationalId'],
    ['eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U', 'authToken'],
    ['Authorization: Bearer 8f14e45fceea167a5a36dedd4bea2543', 'authToken'],
    ['/reset?token=8f14e45fceea167a5a36dedd4bea2543', 'authToken'],
    ['/register/planinfo?external_transaction_token=8f14e45fceea167a5a36dedd4bea2543', 'authToken'],
    ['/cb?csrf-token=8f14e45fceea167a5a36dedd4bea2543', 'authToken'],
    ['/login?password=hunter2', 'authToken'],
    ['/oauth?client_secret=abc123', 'authToken'],
  ])('flags %s', (text, expected) => {
    expect(types(text)).toEqual([expected]);
  });

  it.each([
    ['Placeholder you@example.com'],
    ['/cb?page_token=abc'],
    ['/list?next_page_token=8f14e45fceea167a5a36dedd4bea2543'],
    ['/p?tokenizer=8f14e45fceea167a5a36dedd4bea2543'],
    ['Order #4111 1111 1111 1112'],
    ['Reference 0000 0000 0000 0000'],
    ['Released 2026-10-16, build 1.24.3.7'],
    ['Total 1 234,56 kr'],
    ['Ticket GB00ABCD12345678901234'],
    ['Invoice 19811318-9876'],
    ['Tracking 1Z999AA10123456784'],
    ['Code 000-12-3456'],
    ['/search?page=2&sort=recent'],
    ['@spotify-internal/csr-analyzer'],
    ['/img/logo@2x.png'],
    ['hero@3x.webp 3x, hero@2x.jpg 2x'],
    ['url(/static/icon@2x.png)'],
    ['0.4111111111111111'],
    ['12.4111111111111111 4.5'],
    ['-3.411111111111111 1'],
    ['4111111111111111.25'],
    ['0.19811218-9876'],
    ['https://cdn.shop.se/covers/4111111111111111.jpg?w=320'],
    ['/hc/en-us/articles/4111111111111111-Reset-your-password'],
    ['asset_4111111111111111'],
    ['ISBN 6610000000000'],
    ['+12.3456789012345%'],
    ['+12.3456789012345'],
    ['Lift +0.0512345678901 (95% CI)'],
    ['+12.34567890123 %'],
  ])('ignores %s', text => {
    expect(types(text)).toEqual([]);
  });

  it("ignores addresses at the page's own domain", () => {
    const context = { hostname: 'app.shop.se' };
    expect(matchPersonalData('Write to hello@shop.se or jordan@gmail.com', context).map(m => m.dataType)).toEqual([
      'email',
    ]);
    expect(matchPersonalData('jordan@shop.se.evil.com', context)).toHaveLength(1);
  });

  it('ignores bare digit runs in URLs but not formatted card numbers', () => {
    const inUrl = { inUrl: true };
    expect(matchPersonalData('https://bat.shop.se/p?ti=7&rn=4111111111111111', inUrl)).toEqual([]);
    expect(matchPersonalData('/pay?card=4111-1111-1111-1111', inUrl).map(m => m.dataType)).toEqual(['paymentCard']);
    expect(types('rn=4111111111111111')).toEqual(['paymentCard']);
  });

  it.each([
    '/pay?card=4111111111111111',
    '/checkout?step=2&cc_number=4111111111111111',
    '/billing#pan=4111111111111111',
    '/pay?cardNumber=4111111111111111',
    '/pay?credit_card_no=4111111111111111',
  ])('flags bare card numbers in card-named URL parameters: %s', url => {
    expect(matchPersonalData(url, { inUrl: true }).map(m => m.dataType)).toEqual(['paymentCard']);
  });

  it.each([
    '/p?account_id=4111111111111111',
    '/p?accountId=4111111111111111',
    '/x?company=4111111111111111',
    '/x?success_ref=4111111111111111',
    '/x?expand=4111111111111111',
  ])('ignores bare ids in parameters that only contain a card keyword: %s', url => {
    expect(matchPersonalData(url, { inUrl: true })).toEqual([]);
  });

  it('reports each value once when patterns overlap', () => {
    expect(types('jordan@gmail.com and +46 70 123 45 67')).toEqual(['email', 'phone']);
  });
});
