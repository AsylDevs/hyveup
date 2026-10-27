import { describe, expect, it } from '@jest/globals';
import { eventsView } from '@/lib/eventsView';

describe('eventsView', () => {
  it('shows the events whenever some match', () => {
    expect(eventsView('ready', 5, 3)).toBe('list');
    expect(eventsView('loading', 5, 5)).toBe('list');
    // A failed reload keeps the events already on screen.
    expect(eventsView('error', 5, 5)).toBe('list');
  });

  it('says when the filters hide every event', () => {
    expect(eventsView('ready', 5, 0)).toBe('filtered');
    expect(eventsView('error', 5, 0)).toBe('filtered');
  });

  it('shows loading until the first answer', () => {
    expect(eventsView('idle', 0, 0)).toBe('loading');
    expect(eventsView('loading', 0, 0)).toBe('loading');
  });

  it('tells an error apart from an empty city', () => {
    expect(eventsView('error', 0, 0)).toBe('error');
    expect(eventsView('ready', 0, 0)).toBe('empty');
  });
});
