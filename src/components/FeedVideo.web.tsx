import { useEffect, useRef } from 'react';

/**
 * Web version of the feed video: a plain muted, looping `<video>`. Browsers may refuse to play
 * (an unsupported format such as MOV in Firefox, or autoplay rules); then the cover behind it stays
 * visible instead of an error.
 */
export function FeedVideo({ uri, playing }: { uri: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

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
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="Video zum Event"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
}
