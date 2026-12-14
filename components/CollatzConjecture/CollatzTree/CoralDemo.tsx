'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { groupDigits, parseInteger } from '@/lib/collatz/input';
import { coralParities, coralPath } from '@/lib/collatz/tree';
import { useWidth } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * The Collatz coral (Edmund Harriss's "Collatz seaweed", 2016): every orbit from 2 to N under the
 * shortcut map T, drawn backwards from 1 as a path of unit steps that turns one way at each halving
 * and the other way at each odd step. An artistic rendering, but of real orbits, computed here.
 * The orbits are computed in chunks first (to find the drawing's extent), then drawn in chunks.
 */

const COUNTS = [1_000, 5_000, 20_000] as const;
const COMPUTE_PER_PIECE = 400;
const DRAW_PER_PIECE = 600;
const DEG = Math.PI / 180;

interface CoralRun {
  N: number;
  even: number;
  odd: number;
  next: number;
  paths: Float32Array[];
  parities: Uint8Array[];
  bounds: [number, number, number, number];
  drawn: number;
  segments: number;
  longest: { n: number; steps: number };
}

function startCoral(N: number, even: number, odd: number): CoralRun {
  return { N, even, odd, next: 2, paths: [], parities: [], bounds: [0, 0, 0, 0], drawn: 0, segments: 0, longest: { n: 1, steps: 0 } };
}

function advanceCoral(r: CoralRun): CoralRun {
  if (r.next <= r.N) {
    const end = Math.min(r.N, r.next + COMPUTE_PER_PIECE - 1);
    const b = r.bounds.slice() as CoralRun['bounds'];
    let { segments, longest } = r;
    for (let n = r.next; n <= end; n++) {
      const p = coralPath(n, r.even * DEG, r.odd * DEG);
      r.paths.push(p);
      r.parities.push(coralParities(n));
      segments += p.length / 2 - 1;
      if (p.length / 2 - 1 > longest.steps) longest = { n, steps: p.length / 2 - 1 };
      for (let i = 0; i < p.length; i += 2) {
        if (p[i] < b[0]) b[0] = p[i];
        if (p[i] > b[1]) b[1] = p[i];
        if (p[i + 1] < b[2]) b[2] = p[i + 1];
        if (p[i + 1] > b[3]) b[3] = p[i + 1];
      }
    }
    return { ...r, next: end + 1, bounds: b, segments, longest };
  }
  return { ...r, drawn: Math.min(r.paths.length, r.drawn + DRAW_PER_PIECE) };
}

const coralRunning = (r: CoralRun) => r.next <= r.N || r.drawn < r.paths.length;

const PRESETS = [
  { label: 'Seaweed', even: 8, odd: 9 },
  { label: 'Tight curl', even: 12, odd: 25 },
  { label: 'Straight halvings', even: 0, odd: 20 },
  { label: 'Equal turns', even: 10, odd: 10 },
];

export function CoralDemo({ counts = COUNTS }: { counts?: readonly number[] }) {
  const [N, setN] = useState<number>(counts[1] ?? counts[0]);
  const [even, setEven] = useState(8);
  const [odd, setOdd] = useState(9);
  const [text, setText] = useState('27');
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const [wrap, width] = useWidth<HTMLDivElement>();
  const w = Math.max(240, width);
  const h = Math.round(Math.min(460, Math.max(300, w * 0.9)));

  const start = useMemo(() => startCoral(N, even, odd), [N, even, odd]);
  const advance = useCallback(advanceCoral, []);
  const run = usePausableRun(frame, start, advance, coralRunning);
  const computing = run.next <= run.N;
  const pick = useMemo(() => parseInteger(text, { min: 2, max: 1e12, maxDigits: 13 }), [text]);
  const pickN = pick.ok ? Number(pick.value) : null;

  const drawnTo = useRef<{ run: CoralRun['paths'] | null; upTo: number; size: string }>({ run: null, upTo: 0, size: '' });

  // Map from drawing coordinates to canvas pixels, fitted to the extent of all the paths.
  const view = useMemo(() => {
    const [x0, x1, y0, y1] = run.bounds;
    const pad = 12;
    const scale = Math.min((w - 2 * pad) / Math.max(1e-9, x1 - x0), (h - 2 * pad) / Math.max(1e-9, y1 - y0));
    const ox = pad + (w - 2 * pad - (x1 - x0) * scale) / 2 - x0 * scale;
    const oy = h - pad - (h - 2 * pad - (y1 - y0) * scale) / 2 + y0 * scale;
    return { scale, X: (v: number) => ox + v * scale, Y: (v: number) => oy - v * scale };
  }, [run.bounds, w, h]);

  const prepare = (c: HTMLCanvasElement | null) => {
    const ctx = c && typeof c.getContext === 'function' ? c.getContext('2d') : null;
    if (!c || !ctx) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  };

  useEffect(() => {
    if (computing) return;
    const size = `${w}x${h}`;
    const fresh = drawnTo.current.run !== run.paths || drawnTo.current.size !== size || drawnTo.current.upTo > run.drawn;
    const ctx = fresh ? prepare(canvas.current) : (canvas.current?.getContext?.('2d') ?? null);
    if (!ctx) return;
    if (fresh) {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      drawnTo.current = { run: run.paths, upTo: 0, size };
    }
    const { X, Y, scale } = view;
    ctx.lineWidth = Math.max(0.6, Math.min(1.2, scale * 0.6));
    ctx.globalAlpha = run.N > 5000 ? 0.18 : 0.3;
    for (const parity of [0, 1]) {
      ctx.strokeStyle = parity ? INK.odd : INK.even;
      ctx.beginPath();
      for (let k = drawnTo.current.upTo; k < run.drawn; k++) {
        const p = run.paths[k];
        const par = run.parities[k];
        for (let i = 1; i < p.length / 2; i++) {
          if (par[i - 1] !== parity) continue;
          ctx.moveTo(X(p[2 * i - 2]), Y(p[2 * i - 1]));
          ctx.lineTo(X(p[2 * i]), Y(p[2 * i + 1]));
        }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawnTo.current.upTo = run.drawn;
  }, [run, computing, w, h, view]); // eslint-disable-line react-hooks/exhaustive-deps

  // The reader's orbit on a transparent canvas on top, so changing it does not redraw the coral.
  useEffect(() => {
    const ctx = prepare(overlay.current);
    if (!ctx || computing || pickN === null) return;
    const p = coralPath(pickN, run.even * DEG, run.odd * DEG);
    ctx.strokeStyle = INK.highlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) {
      if (i === 0) ctx.moveTo(view.X(p[i]), view.Y(p[i + 1]));
      else ctx.lineTo(view.X(p[i]), view.Y(p[i + 1]));
    }
    ctx.stroke();
  }, [pickN, computing, run.even, run.odd, view, w, h]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickSteps = pickN !== null ? coralParities(pickN).length : null;
  const outside = pickN !== null && pickN > run.N;
  const callout = computing
    ? `Computing orbits: ${groupDigits(run.next - 2)} of ${groupDigits(run.N - 1)}.`
    : run.drawn < run.paths.length
      ? `Drawing: ${groupDigits(run.drawn)} of ${groupDigits(run.paths.length)} paths.`
      : `${groupDigits(run.paths.length)} real orbits, ${groupDigits(run.segments)} steps in all, every one starting at 1 at the bottom. Paths share their ending, because orbits merge: wherever two flights meet, they draw the same stem from there to 1. The longest is ${groupDigits(
          run.longest.n,
        )} (${run.longest.steps} steps of T).${pickN !== null ? ` Your ${groupDigits(pickN)} is the yellow path, ${pickSteps} steps long${outside ? ', drawn although it lies beyond the range' : ''}.` : ''}${
          run.even === 0 ? ' With no turn at halvings, every run of halvings is a straight stretch.' : ''
        }`;

  return (
    <DemoFrame>
      <div ref={frame} className="p-3" style={{ background: INK.background }}>
        <div ref={wrap} style={{ width: '100%', position: 'relative' }}>
          <canvas ref={overlay} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: h, pointerEvents: 'none' }} />
          <canvas
            ref={canvas}
            style={{ width: '100%', height: h, display: 'block' }}
            role="img"
            aria-label={`An artistic rendering of the orbits of 2 to ${N}, each drawn from 1 turning ${even}° at halvings and ${odd}° the other way at odd steps.`}
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Orbits drawn" options={counts.map((c) => ({ value: c, label: `2 to ${groupDigits(c)}` }))} value={N} onValueChange={setN} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Turn at a halving (cyan)" value={even} min={-30} max={30} step={0.2} displayValue={`${even.toFixed(1)}°`} onValueChange={setEven} tone="cyan" />
          <LabeledSlider label="Turn the other way at an odd step (orange)" value={odd} min={-30} max={30} step={0.2} displayValue={`${odd.toFixed(1)}°`} onValueChange={setOdd} tone="orange" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => (setEven(p.even), setOdd(p.odd))}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <NumberField label="Highlight an orbit" value={text} onChange={setText} error={pick.ok ? null : pick.error} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={groupDigits(run.paths.length)} label="Orbits computed" />
          <DemoStat value={groupDigits(run.segments)} label="Steps drawn" />
          <DemoStat value={pickSteps ?? '—'} label="Steps in your orbit" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          An artistic rendering of real data, after Edmund Harriss’s “Collatz seaweed” (2016). Each orbit uses the shortcut map T(n) = n/2 or (3n + 1)/2 and is drawn from 1
          outwards, one unit per step: it turns by the cyan angle at each halving and the other way by the orange angle at each odd step.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
