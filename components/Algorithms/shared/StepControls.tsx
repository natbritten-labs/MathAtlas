'use client';

import React from 'react';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';
import type { Stepper } from './useStepper';

const SPEEDS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];

/** Back, Step, Play/Pause, Finish and Reset buttons with a speed slider, for a useStepper run. */
export function StepControls({ stepper, label = 'steps', showSpeed = true }: { stepper: Stepper; label?: string; showSpeed?: boolean }) {
  const { step, setStep, playing, setPlaying, speed, setSpeed, total, finished } = stepper;
  // The preset nearest the current speed, so a demo can start at a speed between presets.
  const speedIndex = SPEEDS.reduce((best, v, i) => (Math.abs(Math.log(v / speed)) < Math.abs(Math.log(SPEEDS[best] / speed)) ? i : best), 0);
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
          displayValue={`${SPEEDS[speedIndex]} ${SPEEDS[speedIndex] === 1 ? label.replace(/s$/, '') : label} per second`}
          onValueChange={(v) => setSpeed(SPEEDS[v] ?? 4)}
        />
      )}
    </div>
  );
}
