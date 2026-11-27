import { create } from 'zustand';

/**
 * Whether the feed's videos play with sound (`FeedVideo`, native and web). Muted by default, like
 * Reels; once someone turns the sound on it stays on for the next videos until the app is closed
 * (not saved on the device).
 */
export const useFeedSound = create<{ on: boolean; toggle: () => void }>()((set) => ({
  on: false,
  toggle: () => set((s) => ({ on: !s.on })),
}));
