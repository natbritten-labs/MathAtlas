'use client';

import { ActionButton, OptionGroup, type DemoOption } from '@/components/shared/DemoControls';

/**
 * Play/pause, step, reset and a speed choice, the same row under every
 * simulation in the module.
 */
export function Playback<T extends string | number>({
  playing,
  onPlayingChange,
  onStep,
  onReset,
  stepLabel = 'Step',
  resetLabel = 'Reset',
  speed,
  speeds,
  onSpeedChange,
}: {
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  onStep?: () => void;
  onReset: () => void;
  stepLabel?: string;
  resetLabel?: string;
  speed?: T;
  speeds?: readonly DemoOption<T>[];
  onSpeedChange?: (speed: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton primary onClick={() => onPlayingChange(!playing)} aria-label={playing ? 'Pause the simulation' : 'Run the simulation'}>
        {playing ? 'Pause' : 'Play'}
      </ActionButton>
      {onStep && (
        <ActionButton
          onClick={() => {
            onPlayingChange(false);
            onStep();
          }}
        >
          {stepLabel}
        </ActionButton>
      )}
      <ActionButton onClick={onReset}>{resetLabel}</ActionButton>
      {speeds && speed !== undefined && onSpeedChange && (
        <div className="flex items-center gap-2 sm:ml-auto">
          <span className="text-xs text-muted-foreground">Speed</span>
          <OptionGroup options={speeds} value={speed} onValueChange={onSpeedChange} aria-label="Simulation speed" />
        </div>
      )}
    </div>
  );
}
