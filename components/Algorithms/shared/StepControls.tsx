'use client';

import React from 'react';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';
import type { Stepper } from './useStepper';

const SPEEDS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];

/** Back, Step, Play/Pause, Finish and Reset buttons with a speed slider, for a useStepper run. */
export function StepControls({ stepper, label = 'steps', showSpeed = true }: { stepper: Stepper; label?: string; showSpeed?: boolean }) {
  const { step, setStep, playing, setPlaying, speed, setSpeed, total, finished } = stepper;
  const speedIndex = Math.max(0, SPEEDS.indexOf(speed));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton onClick={() => setStep((s) => s - 1)} disabled={step === 0} aria-label="Step back">
          Back
        </ActionButton>
        <ActionButton primary onClick={() => setStep((s) => s + 1)} disabled={finished}>
          Step
        </ActionButton>
        <ActionButton onClick={() => setPlaying(!playing)} disabled={finished}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={() => setStep(total)} disabled={finished}>
          Finish
        </ActionButton>
        <ActionButton onClick={() => setStep(0)} disabled={step === 0}>
          Reset
        </ActionButton>
        <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">
          {step} / {total} {label}
        </span>
      </div>
      {showSpeed && (
        <LabeledSlider
          label="Speed"
          value={speedIndex}
          min={0}
          max={SPEEDS.length - 1}
          displayValue={`${SPEEDS[speedIndex]} ${label} per second`}
          onValueChange={(v) => setSpeed(SPEEDS[v] ?? 4)}
        />
      )}
    </div>
  );
}
