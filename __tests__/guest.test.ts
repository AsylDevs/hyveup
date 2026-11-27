import { describe, expect, it } from '@jest/globals';

import { GUEST_TABS, guestSavesText, signInSubtitle } from '@/lib/guest';

describe('signing in from a guest', () => {
  it('says why the login is needed, and the usual line otherwise', () => {
    expect(signInSubtitle('voucher')).toBe('Melde dich an, um dir den Voucher zu sichern.');
    expect(signInSubtitle(['save'])).toMatch(/Events zu speichern/);
    expect(signInSubtitle(undefined)).toMatch(/entdecke spannende Events/);
    expect(signInSubtitle('toString')).toMatch(/entdecke spannende Events/);
    expect(signInSubtitle('nonsense')).toMatch(/entdecke spannende Events/);
  });

  it('uses the same reasons on the tabs', () => {
    expect(GUEST_TABS.profile.text).toBe(signInSubtitle('profile'));
    expect(GUEST_TABS.create.text).toBe(signInSubtitle('create'));
  });
});

describe('guestSavesText', () => {
  it('says nothing without saves', () => {
    expect(guestSavesText(0)).toBeNull();
  });

  it('counts the saves on this device', () => {
    expect(guestSavesText(1)).toMatch(/^Du hast 1 Event gemerkt\./);
    expect(guestSavesText(3)).toMatch(/^Du hast 3 Events gemerkt\./);
  });
});
