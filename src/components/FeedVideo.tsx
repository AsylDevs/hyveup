import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { useFeedSound } from '@/lib/feedSound';

/** The player is a native object outside React; its sound is switched like play() and pause(). */
function setMuted(player: VideoPlayer, muted: boolean) {
  player.muted = muted;
}

/**
 * An event's "Feed" video in Entdecke: full screen and looping, like a Reel, muted until the sound
 * button turns it on. Plays only while `playing` (the visible page of a focused tab), so only one
 * video runs at a time.
 */
export function FeedVideo({ uri, playing }: { uri: string; playing: boolean }) {
  const sound = useFeedSound((s) => s.on);
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = !useFeedSound.getState().on;
  });

  useEffect(() => setMuted(player, !sound), [player, sound]);

  useEffect(() => {
    if (playing) player.play();
    else player.pause();
  }, [player, playing]);

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
      allowsPictureInPicture={false}
      accessibilityLabel="Video zum Event"
    />
  );
}
