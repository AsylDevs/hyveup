import { describe, expect, it } from '@jest/globals';

import { socialProviders } from '@/lib/socialLogin';

describe('socialProviders', () => {
  it('shows both buttons on the mock backend, as in the design', () => {
    expect(socialProviders('mock', undefined, 'web')).toEqual(['google', 'apple']);
    expect(socialProviders('mock', '', 'ios')).toEqual(['google', 'apple']);
  });

  it('hides them on Supabase until providers are switched on', () => {
    expect(socialProviders('supabase', undefined, 'android')).toEqual([]);
    expect(socialProviders('supabase', '  ', 'web')).toEqual([]);
  });

  it('shows the listed providers in a fixed order and ignores unknown ones', () => {
    expect(socialProviders('supabase', 'Apple, google,facebook', 'android')).toEqual(['google', 'apple']);
    expect(socialProviders('supabase', 'google', 'web')).toEqual(['google']);
  });

  it('offers Google on iOS only together with Sign in with Apple', () => {
    expect(socialProviders('supabase', 'google', 'ios')).toEqual([]);
    expect(socialProviders('supabase', 'google,apple', 'ios')).toEqual(['google', 'apple']);
    expect(socialProviders('supabase', 'apple', 'ios')).toEqual(['apple']);
  });
});
