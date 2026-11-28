import { useEffect, useRef } from 'react';

import { useFeedSound } from '@/lib/feedSound';

/**
 * Web version of the feed video: a plain looping `<video>`, muted until the sound button turns it on. Browsers may refuse to play
 * (an unsupported format such as MOV in Firefox, or autoplay rules); then the cover behind it stays
 * visible instead of an error.
 */
export function FeedVideo({ uri, playing }: { uri: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const sound = useFeedSound((s) => s.on);

  // Set on the element too: React doesn't always update the `muted` property after the first render.
  useEffect(() => {
    if (ref.current) ref.current.muted = !sound;
  }, [sound]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing) video.play().catch(() => undefined);
    else video.pause();
  }, [playing, uri]);

  return (
    <video
      ref={ref}
      src={uri}
      muted={!sound}
      loop
      playsInline
      preload="metadata"
      aria-label="Video zum Event"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
}
