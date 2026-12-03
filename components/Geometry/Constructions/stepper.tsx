'use client';

import React, { useCallback, useState } from 'react';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import type { Reading } from '@/lib/geometry/constructions-catalogue';
import { useAnimationLoop } from '../shared/canvas';

/**
 * A construction drawn stage by stage. `stage` stages are finished; while
 * animating, stage number `stage` is being drawn and `t` (0 to 1) says how far.
 * Next draws one stage, Play draws the rest, Back removes the last one.
 */
type Mode = 'idle' | 'one' | 'all';

interface StepperState {
  stage: number;
  t: number;
  mode: Mode;
}

export function useStepper(count: number, seconds = 1.1, initial = count) {
  const [s, setS] = useState<StepperState>({ stage: initial, t: 0, mode: 'idle' });

  useAnimationLoop(
    (dt) =>
      setS((old) => {
        if (old.mode === 'idle') return old;
        if (old.stage >= count) return { stage: count, t: 0, mode: 'idle' };
        const t = old.t + Math.min(dt, 0.05) / seconds;
        if (t < 1) return { ...old, t };
        const stage = old.stage + 1;
        return { stage, t: 0, mode: old.mode === 'one' || stage >= count ? 'idle' : 'all' };
      }),
    s.mode !== 'idle',
  );

  const next = useCallback(
    () =>
      setS((old) => {
        if (old.stage >= count) return old;
        // Pressed while a stage is being drawn: finish it at once and start the next.
        if (old.mode !== 'idle' || old.t > 0) {
          const stage = old.stage + 1;
          return stage >= count ? { stage, t: 0, mode: 'idle' } : { stage, t: 0, mode: 'one' };
        }
        return { ...old, mode: 'one' };
      }),
    [count],
  );
  const back = useCallback(
    () => setS((old) => ({ stage: old.t > 0 ? old.stage : Math.max(0, old.stage - 1), t: 0, mode: 'idle' })),
    [],
  );
  const play = useCallback(
    () =>
      setS((old) => {
        if (old.mode === 'all') return { ...old, mode: 'idle' };
        if (old.stage >= count) return { stage: 0, t: 0, mode: 'all' };
        return { ...old, mode: 'all' };
      }),
    [count],
  );
  const setStage = useCallback((stage: number) => setS({ stage, t: 0, mode: 'idle' }), []);

  return { stage: s.stage, t: s.t, playing: s.mode === 'all', animating: s.mode !== 'idle', next, back, play, setStage, count };
}

export type Stepper = ReturnType<typeof useStepper>;

/** Back, Next, Play and a slider over the stages. */
export function StepperControls({ stepper, label = 'Step' }: { stepper: Stepper; label?: string }) {
  const { stage, count, playing, next, back, play, setStage } = stepper;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton onClick={back} disabled={stage === 0 && stepper.t === 0}>
          Back
        </ActionButton>
        <ActionButton onClick={next} disabled={stage >= count}>
          Next
        </ActionButton>
        <ActionButton onClick={play} primary={!playing}>
          {playing ? 'Pause' : stage >= count ? 'Play from the start' : 'Play'}
        </ActionButton>
      </div>
      <LabeledSlider
        label={label}
        value={stage}
        min={0}
        max={count}
        step={1}
        displayValue={`${stage} of ${count}`}
        onValueChange={(v) => setStage(Math.round(v))}
      />
    </div>
  );
}

/** A length to two decimals with its unit, or an angle to two decimals of a degree; "—" when it does not exist. */
export function formatReading(r: Pick<Reading, 'value' | 'unit'>): string {
  if (r.value === null || !Number.isFinite(r.value)) return '—';
  return r.unit === '°' ? `${fixed(r.value, 2)}°` : `${fixed(r.value, 2)} units`;
}
