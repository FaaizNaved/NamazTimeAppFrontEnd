import React from 'react';
import { StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { BorderRadius, Spacing } from '@/constants/theme';

interface MediaPlayerProps {
  uri: string;
  /** Sound only: shows just the playback controls. */
  audioOnly?: boolean;
}

export function MediaPlayer({ uri, audioOnly = false }: MediaPlayerProps) {
  const player = useVideoPlayer(uri);

  return (
    <VideoView
      player={player}
      style={[styles.player, audioOnly ? styles.audio : styles.video]}
      contentFit="contain"
      nativeControls
    />
  );
}

export function isAudioFile(value: string): boolean {
  return /\.(mp3|m4a|aac|wav|ogg|opus|flac|caf)$/i.test(value);
}

const styles = StyleSheet.create({
  player: {
    width: '100%',
    borderRadius: BorderRadius.md,
    backgroundColor: '#000000',
    marginTop: Spacing.sm,
    overflow: 'hidden',
  },
  video: { height: 220 },
  audio: { height: 110 },
});
