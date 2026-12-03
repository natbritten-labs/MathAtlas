'use client';

import React from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import type { useStepper } from './useStepper';

/** Previous, Play / Pause, Next and Reset for a useStepper, with "k of N" beside them. */
export function StepBar({ stepper, count, noun }: { stepper: ReturnType<typeof useStepper>; count: number; noun: string }) {
  const { index, playing, toggle, next, prev, reset } = stepper;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton onClick={prev} disabled={playing || index === 0} aria-label={`Previous ${noun}`}>
        Previous
      </ActionButton>
      <ActionButton onClick={toggle} primary={!playing} disabled={count <= 1}>
        {playing ? 'Pause' : 'Play'}
      </ActionButton>
      <ActionButton onClick={next} disabled={playing || index >= count - 1} aria-label={`Next ${noun}`}>
        Next
      </ActionButton>
      <ActionButton onClick={reset}>Reset</ActionButton>
      <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">
        {noun} {count === 0 ? 0 : index + 1} of {count}
      </span>
    </div>
  );
}
