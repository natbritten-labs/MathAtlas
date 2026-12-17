'use client';

import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { useMuted } from './audio';

/**
 * The play/stop button and mute switch every sounding demo shows. Pass the `useSound` state and
 * what to do on play. Where the browser has no Web Audio the button is disabled and says so.
 */
export function SoundControls({
  playing,
  supported,
  onPlay,
  onStop,
  playLabel = 'Play',
  stopLabel = 'Stop',
}: {
  playing: boolean;
  supported: boolean;
  onPlay: () => void;
  onStop: () => void;
  playLabel?: string;
  stopLabel?: string;
}) {
  const [muted, setMuted] = useMuted();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton primary onClick={playing ? onStop : onPlay} disabled={!supported || (muted && !playing)}>
        {playing ? stopLabel : playLabel}
      </ActionButton>
      <ToggleButton pressed={muted} onPressedChange={setMuted} aria-label={muted ? 'Unmute sound' : 'Mute sound'} title={muted ? 'Unmute' : 'Mute'}>
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        <span className="ml-1">{muted ? 'Muted' : 'Sound on'}</span>
      </ToggleButton>
      {!supported && <span className="text-xs text-muted-foreground">This browser cannot play sound from a page.</span>}
    </div>
  );
}
