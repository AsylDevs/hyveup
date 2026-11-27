import { describe, expect, it } from '@jest/globals';

import { company } from '@/content/legal';
import { feedbackMailto } from '@/lib/feedback';

describe('feedbackMailto', () => {
  it('writes to the team with the app version and platform', () => {
    const link = feedbackMailto({ version: '1.0.0+abc1234', platform: 'android' });
    expect(link.startsWith(`mailto:${company.email}?subject=`)).toBe(true);
    const body = decodeURIComponent(link.split('body=')[1]);
    expect(body).toContain('Was ist dir aufgefallen?');
    expect(body).toContain('App 1.0.0+abc1234 (android)');
  });

  it('says "Sie" to companies', () => {
    expect(decodeURIComponent(feedbackMailto({ version: '1', platform: 'web', company: true }))).toContain('Was ist Ihnen aufgefallen?');
  });
});
