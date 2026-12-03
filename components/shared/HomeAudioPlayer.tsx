'use client';

import { AudioPlayer } from './AudioPlayer';
import { getAudioPath } from '@/lib/audio-config';
import { useAudioNarrationFlag } from '@/lib/feature-flags';

export function HomeAudioPlayer() {
  const audioEnabled = useAudioNarrationFlag();
  if (!audioEnabled) return null;

  return (
    <AudioPlayer
      src={getAudioPath('home', 'intro')}
      title="Welcome to MathAtlas"
      storageKey="home/intro"
      accentColor="blue"
    />
  );
}
