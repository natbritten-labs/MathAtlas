'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  flowStatus,
  loopFromPoints,
  loopLength,
  shortenStep,
  torusLowerBound,
  type FlowStatus,
  type SurfaceLoop,
  type SurfaceSpec,
} from '@/lib/poincare/loops';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { LassoScene, type LoopTone } from './LassoScene';
import { LengthChart, TorusSquare } from './LoopCharts';

/**
 * Lasso it: draw a loop on a sphere or a torus (or pick one), then pull it tight. The shortening is
 * computed live by `shortenStep`; on the sphere every loop shrinks to a point, on the torus a loop that
 * goes round the hole or through it snags, and its winding numbers say why.
 */

type Kind = 'sphere' | 'torus';

const TORUS_R = 1.6;
const TORUS_TUBE = 0.65;
const SURFACES: Record<Kind, SurfaceSpec> = {
  sphere: { kind: 'sphere', radius: 1.5 },
  torus: { kind: 'torus', R: TORUS_R, r: TORUS_TUBE },
};

const SPACING = 0.07;
const EPSILON = 0.01;
const STEPS_PER_FRAME = 16;
const STEPS_PER_CLICK = 10;
const MAX_STEPS = 60_000;
const TAU = 2 * Math.PI;

interface Preset {
  id: string;
  label: string;
  points: (n: number) => number[][];
}

const sample = (n: number, f: (t: number) => number[]) => Array.from({ length: n }, (_, i) => f((TAU * i) / n));

/** A circle of angular radius a round the unit vector at polar angle th0, longitude ph0. */
function capCircle(a: number, th0: number, ph0: number, wobble = 0) {
  return (n: number) =>
    sample(n, (t) => {
      const r = a + wobble * Math.sin(3 * t);
      const p = [Math.sin(r) * Math.cos(t), Math.sin(r) * Math.sin(t), Math.cos(r)];
      // Tilt by th0 about the y-axis, then turn by ph0 about the z-axis.
      const x = p[0] * Math.cos(th0) + p[2] * Math.sin(th0);
      const z = -p[0] * Math.sin(th0) + p[2] * Math.cos(th0);
      return [x * Math.cos(ph0) - p[1] * Math.sin(ph0), x * Math.sin(ph0) + p[1] * Math.cos(ph0), z];
    });
}

const PRESETS: Record<Kind, Preset[]> = {
  sphere: [
    { id: 'small', label: 'Small circle', points: capCircle(0.45, 0.9, -0.6) },
    { id: 'wobbly', label: 'Wobbly loop', points: capCircle(1.25, 0.6, -0.9, 0.3) },
    { id: 'great', label: 'Great circle', points: capCircle(Math.PI / 2, 0.5, -0.4) },
  ],
  torus: [
    { id: 'small', label: 'Small circle', points: (n) => sample(n, (t) => [-0.9 + 0.45 * Math.cos(t), 0.5 + 0.7 * Math.sin(t)]) },
    { id: 'round', label: 'Round the hole', points: (n) => sample(n, (t) => [t, 1.0 + 0.7 * Math.sin(t)]) },
    { id: 'through', label: 'Through the hole', points: (n) => sample(n, (t) => [-0.7 + 0.35 * Math.sin(t), t]) },
    { id: 'twice', label: 'Twice round', points: (n) => sample(n, (t) => [2 * t, 0.8 + 0.6 * Math.sin(t)]) },
    { id: 'both', label: 'Round and through', points: (n) => sample(n, (t) => [t, t + 0.6]) },
  ],
};

function makeLoop(kind: Kind, raw: number[][]): SurfaceLoop | null {
  return loopFromPoints(SURFACES[kind], raw, SPACING);
}

const fmt = (x: number) => (Number.isFinite(x) ? x.toFixed(3) : '—');

/** A whole number with a real minus sign. */
const int = (k: number) => (k < 0 ? `−${-k}` : String(k));

const times = (k: number) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`);

/** The winding numbers in words: p round the central hole, q round the tube (through the hole). */
function describeWinding(p: number, q: number): string {
  const parts: string[] = [];
  if (p !== 0) parts.push(`round the hole ${times(Math.abs(p))}`);
  if (q !== 0) parts.push(`through the hole ${times(Math.abs(q))}`);
  return parts.join(' and ');
}

interface Run {
  start: SurfaceLoop | null;
  loop: SurfaceLoop | null;
  lengths: number[];
}

const freshRun = (loop: SurfaceLoop | null): Run => ({ start: loop, loop, lengths: loop ? [loopLength(loop)] : [] });

export function LassoIt() {
  const [kind, setKind] = useState<Kind>('torus');
  const [preset, setPreset] = useState<string>('round');
  const [running, setRunning] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [corners, setCorners] = useState<number[][]>([]);
  const [version, setVersion] = useState(0);
  const run = useRef<Run>(freshRun(makeLoop('torus', PRESETS.torus[1].points(120))));
  const bump = useCallback(() => setVersion((v) => (v + 1) % 1_000_000), []);

  const surface = SURFACES[kind];
  const { loop, lengths } = run.current;
  const status: FlowStatus | 'idle' = lengths.length <= 1 ? 'idle' : flowStatus(lengths, EPSILON);
  const length = lengths.length ? lengths[lengths.length - 1] : NaN;
  const winding = loop?.winding ?? [0, 0];
  const isTorus = kind === 'torus';
  const contractible = !isTorus || (winding[0] === 0 && winding[1] === 0);
  const floor = isTorus && !contractible ? torusLowerBound(TORUS_R, TORUS_TUBE, winding[0], winding[1]) : null;
  const tone: LoopTone = status === 'shrunk' ? 'good' : status === 'snagged' ? 'bad' : 'loop';
  const toneColour = tone === 'good' ? INK.good : tone === 'bad' ? INK.bad : INK.loop;

  const setLoop = (next: SurfaceLoop | null) => {
    run.current = freshRun(next);
    setRunning(false);
    bump();
  };

  const advance = (count: number) => {
    const r = run.current;
    if (!r.loop) return false;
    for (let i = 0; i < count; i++) {
      if (flowStatus(r.lengths, EPSILON) !== 'moving' && r.lengths.length > 1) return false;
      if (r.lengths.length > MAX_STEPS) return false;
      const step = shortenStep(r.loop, { spacing: SPACING });
      r.loop = step.loop;
      r.lengths.push(step.length);
    }
    return flowStatus(r.lengths, EPSILON) === 'moving';
  };

  useAnimationLoop(() => {
    const more = advance(STEPS_PER_FRAME);
    bump();
    if (!more) setRunning(false);
  }, running);

  const choosePreset = (k: Kind, id: string) => {
    const p = PRESETS[k].find((x) => x.id === id) ?? PRESETS[k][0];
    setPreset(p.id);
    setCorners([]);
    setLoop(makeLoop(k, p.points(120)));
  };

  const switchKind = (k: Kind) => {
    setKind(k);
    choosePreset(k, k === 'torus' ? 'round' : 'small');
  };

  const onStroke = (points: number[][]) => {
    setCorners([]);
    setPreset('');
    setLoop(makeLoop(kind, points));
  };
  const onTap = (point: number[]) => {
    setRunning(false);
    setCorners((c) => [...c, point]);
  };

  const closeCorners = () => {
    if (corners.length < 3) return;
    setPreset('');
    setLoop(makeLoop(kind, corners));
    setCorners([]);
  };

  const togglePlay = () => {
    if (running) {
      setRunning(false);
      return;
    }
    // Pressing Play on a finished run starts it again from the loop as drawn.
    if (status === 'shrunk' || status === 'snagged') run.current = freshRun(run.current.start);
    setRunning(true);
  };

  const presetOptions = useMemo(() => PRESETS[kind].map((p) => ({ value: p.id, label: p.label })), [kind]);

  let message: React.ReactNode;
  if (!loop) message = 'Draw a loop on the surface, or pick one of the loops below.';
  else if (status === 'idle') message = 'Press Play to pull the loop tight. It slides over the surface, always getting shorter, and never leaves it.';
  else if (status === 'moving') message = `Pulling tight… length ${fmt(length)}.`;
  else if (status === 'shrunk')
    message = isTorus
      ? 'Shrunk to a point. This loop goes neither round the hole nor through it, winding numbers (0, 0), so nothing stops it.'
      : 'Shrunk to a point. On the sphere every loop does this, however it was drawn: there is nothing for it to catch on.';
  else
    message = `Snagged: this loop goes ${describeWinding(winding[0], winding[1])}, winding numbers (${int(winding[0])}, ${int(winding[1])}). Its length has levelled off at ${fmt(length)}, and no loop like it can be shorter than ${fmt(floor ?? NaN)}.`;

  return (
    <DemoFrame>
      <div className="relative">
        <LassoScene
          surface={surface}
          loop={loop}
          version={version}
          tone={tone}
          shrunk={status === 'shrunk'}
          corners={corners}
          drawing={drawing}
          onStroke={onStroke}
          onTap={onTap}
          height={380}
        />
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">
          {drawing ? 'Drawing: drag on the surface, or tap corners' : 'Drag to turn the surface'}
        </div>
      </div>
      <div className={isTorus ? 'grid gap-0 border-t sm:grid-cols-2' : 'border-t'}>
        <LengthChart lengths={lengths} floor={floor} tone={toneColour} version={version} />
        {isTorus && <TorusSquare loop={loop} tone={toneColour} version={version} />}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Surface"
            options={[
              { value: 'sphere', label: 'Sphere' },
              { value: 'torus', label: 'Torus' },
            ]}
            value={kind}
            onValueChange={switchKind}
          />
          <ToggleButton pressed={drawing} onPressedChange={(d) => { setDrawing(d); setCorners([]); }}>
            Draw a loop
          </ToggleButton>
          {drawing && corners.length > 0 && (
            <>
              <ActionButton onClick={closeCorners} disabled={corners.length < 3} primary={corners.length >= 3}>
                Close loop ({corners.length} corners)
              </ActionButton>
              <ActionButton onClick={() => setCorners([])}>Clear corners</ActionButton>
            </>
          )}
        </div>
        <OptionGroup aria-label="Ready-made loops" options={presetOptions} value={preset} onValueChange={(id) => choosePreset(kind, id)} />
        <SimButtons
          running={running}
          onToggle={togglePlay}
          onStep={() => {
            if (status === 'shrunk' || status === 'snagged') return;
            advance(STEPS_PER_CLICK);
            bump();
          }}
          onReset={() => setLoop(run.current.start)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(length)} label="length of the loop" />
          <DemoStat value={Math.max(0, lengths.length - 1).toLocaleString('en-GB')} label="shortening steps" />
          <DemoStat value={isTorus && loop ? `(${int(winding[0])}, ${int(winding[1])})` : '—'} label={isTorus ? 'winding numbers (round, through)' : 'winding numbers (torus only)'} />
          <DemoStat
            value={status === 'shrunk' ? 'shrunk' : status === 'snagged' ? 'snagged' : status === 'moving' ? 'moving' : 'ready'}
            label="state"
            tone={status === 'shrunk' ? 'emerald' : status === 'snagged' ? 'rose' : undefined}
          />
        </div>
        <DemoCallout tone={status === 'shrunk' ? 'emerald' : status === 'snagged' ? 'rose' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.loop}>the loop</Key>
          <Key colour={INK.good}>shrank to a point</Key>
          <Key colour={INK.bad}>snagged</Key>
          <Key colour={INK.surface}>the surface</Key>
        </Legend>
        <DemoNote>
          Each step moves every point of the loop a little towards the middle of its neighbours and puts it back on the surface, a discrete version of the
          curve-shortening flow; a step is kept only if the loop gets shorter. Step runs {STEPS_PER_CLICK} steps. Winding numbers (p, q) count how many times the loop
          goes round the central hole and round the tube; in the square, opposite sides of the same colour are glued.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
