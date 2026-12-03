'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ROUND_RATIO, chainState, findNecks, runSummary, runTime, startSurgeryRun, stepSurgeryRun, type SurgeryEvent, type SurgeryRun } from '@/lib/poincare/neck';
import { embedProfile, predictedExtinction, profile, type RicciState } from '@/lib/poincare/ricci';
import { INK, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt } from '../RicciFlow/flowKit';
import { PiecesScene, type CutAnimation, type Vanishing } from './PiecesScene';
import { CHAIN_PRESETS, GRID, chainPreset, frameStep, niceCeil, type ChainPreset } from './surgeryKit';

/**
 * Cut, cap, continue. Ricci flow with surgery on a chain of bulbs (lib/poincare/neck.ts): whenever a
 * neck thins to the threshold h it is cut along the slice there and both ends are capped with round
 * caps; the flow then carries on with each piece. Every piece ends round and shrinks away. A timeline
 * underneath records each piece's life.
 */

const HEIGHT = 320;
const ANIM_SECONDS = 1.6;
const GAP = 0.45;
/** All three chains finish around t ≈ 0.3; this only paces the animation. */
const PACE = 0.3;
const SCALAR_SCALE = 14;

function heightOf(state: RicciState): number {
  const e = embedProfile(state);
  return e.z[0] - e.z[e.z.length - 1];
}

/** Height (embedded z) at arclength s along a state's meridian, top pole first. */
function zAt(state: RicciState, s: number): number {
  const e = embedProfile(state);
  const p = profile(state);
  for (let i = 0; i < p.s.length - 1; i++)
    if (s <= p.s[i + 1]) {
      const u = (s - p.s[i]) / Math.max(1e-12, p.s[i + 1] - p.s[i]);
      return e.z[i] + u * (e.z[i + 1] - e.z[i]);
    }
  return e.z[e.z.length - 1];
}

/** Pieces in tree order (each piece followed by its descendants), for the timeline rows. */
function treeOrder(run: SurgeryRun): number[] {
  const out: number[] = [];
  const visit = (id: number) => {
    out.push(id);
    const c = run.pieces[id].children;
    if (c) c.forEach(visit);
  };
  if (run.pieces.length) visit(0);
  return out;
}

function describe(e: SurgeryEvent, count: number): string {
  if (e.kind === 'surgery')
    return `Surgery ${count} at t = ${fmt(e.time, 4)}: a neck thinned to radius ${fmt(e.radius, 3)}, was cut along a 2-sphere (yellow), and both ends were capped with round caps.`;
  if (e.kind === 'vanished')
    return e.roundness !== null && e.roundness !== undefined && e.roundness < ROUND_RATIO
      ? `At t = ${fmt(e.time, 4)} a piece became round (its curvatures agree to within ${fmt((e.roundness - 1) * 100, 1)}%) and shrank to a point: that piece was a 3-sphere.`
      : `At t = ${fmt(e.time, 4)} a piece shrank to a point while still thin (a capped tube). It too has two poles, so it is a 3-sphere.`;
  return `At t = ${fmt(e.time, 4)} the solver could not continue with a piece.`;
}

export function CutCapContinue() {
  const [presetId, setPresetId] = useState<ChainPreset['id']>('three');
  const [h, setH] = useState(0.06);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const preset = chainPreset(presetId);

  const initial = useMemo(() => chainState(2, preset.spec, GRID), [preset]);
  const halfLength = useMemo(() => (initial ? heightOf(initial) / 2 : 3), [initial]);

  const run = useRef<SurgeryRun | null>(null);
  const offsets = useRef(new Map<number, number>());
  const anim = useRef<CutAnimation | null>(null);
  const vanished = useRef<Vanishing[]>([]);
  const lastEvent = useRef<{ text: string; kind: SurgeryEvent['kind'] } | null>(null);
  const [tick, setTick] = useState(0);

  const reset = () => {
    run.current = initial ? startSurgeryRun(initial, h) : null;
    offsets.current = new Map([[0, 0]]);
    anim.current = null;
    vanished.current = [];
    lastEvent.current = null;
    setTick((t) => t + 1);
  };
  useEffect(() => {
    reset();
    setRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial, h]);

  const handle = (events: SurgeryEvent[]) => {
    const r = run.current;
    if (!r) return;
    let surgeries = r.events.filter((e) => e.kind === 'surgery').length - events.filter((e) => e.kind === 'surgery').length;
    for (const e of events) {
      if (e.kind === 'surgery' && e.children) {
        surgeries++;
        const parent = r.pieces[e.piece];
        const [a, b] = e.children.map((id) => r.pieces[id]);
        const off = offsets.current.get(parent.id) ?? 0;
        const Hp = heightOf(parent.state);
        offsets.current.set(a.id, off - Hp / 2 + heightOf(a.state) / 2 - GAP / 2);
        offsets.current.set(b.id, off + Hp / 2 - heightOf(b.state) / 2 + GAP / 2);
        const cutS = a.newCap?.at ?? 0;
        anim.current = { progress: 0, x: off - zAt(parent.state, cutS), radius: e.radius ?? 0.05, children: [a.id, b.id], gap: GAP };
      } else if (e.kind === 'vanished') vanished.current.push({ id: e.piece, x: offsets.current.get(e.piece) ?? 0, at: null });
      lastEvent.current = { text: describe(e, surgeries), kind: e.kind };
    }
  };

  const advanceFrame = (dt: number, scale: number) => {
    const r = run.current;
    if (!r || r.done) return;
    if (anim.current) {
      anim.current.progress += (dt * (fast ? 2 : 1)) / ANIM_SECONDS;
      if (anim.current.progress >= 1) anim.current = null;
      setTick((t) => (t + 1) % 1_000_000);
      return;
    }
    let smallest = Infinity;
    for (const p of r.pieces) {
      if (p.status !== 'alive') continue;
      for (const neck of findNecks(p.state)) smallest = Math.min(smallest, neck.radius);
      let m = 0;
      for (let i = 0; i < p.state.psi.length; i++) m = Math.max(m, p.state.psi[i]);
      smallest = Math.min(smallest, m / p.state.scale);
    }
    const until = runTime(r) + scale * frameStep(PACE, smallest, fast);
    handle(stepSurgeryRun(r, 1500, until));
    setTick((t) => (t + 1) % 1_000_000);
    if (r.done) setRunning(false);
  };

  useAnimationLoop((dt) => advanceFrame(dt, 1), running);

  const r = run.current;
  const t = r ? runTime(r) : 0;
  const summary = useMemo(() => (r ? runSummary(r) : null), [r, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const alive = r ? r.pieces.filter((p) => p.status === 'alive').length : 0;
  const allGone = useMemo(() => {
    if (!r) return null;
    if (summary?.finished) return summary.extinction;
    let m: number | null = null;
    for (const p of r.pieces) if (p.status === 'alive') m = Math.max(m ?? 0, predictedExtinction(p.state) ?? 0);
    return m;
  }, [r, summary, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const tAxis = Math.max(0.2, niceCeil(t * 1.1));

  const timeline = useCanvas(
    (ctx, w, hgt) => {
      if (!r) return;
      const order = treeOrder(r);
      const plot = makePlot(w, hgt, [0, tAxis], [0, Math.max(order.length, 3)], { left: 64, right: 14, top: 10, bottom: 38 });
      drawAxes(ctx, plot, [0, tAxis / 2, tAxis], [], { xLabel: 'flow time t', fmtX: (v) => v.toFixed(2) });
      const rowY = new Map<number, number>();
      const rowH = plot.height / Math.max(order.length, 3);
      order.forEach((id, k) => rowY.set(id, plot.top + rowH * (k + 0.5)));
      // Forks first, under the bars.
      for (const id of order) {
        const p = r.pieces[id];
        if (!p.children || p.ended === null) continue;
        const x = plot.x(p.ended);
        const ys = [rowY.get(id)!, ...p.children.map((c) => rowY.get(c)!)];
        ctx.strokeStyle = INK.cut;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, Math.min(...ys));
        ctx.lineTo(x, Math.max(...ys));
        ctx.stroke();
      }
      for (const id of order) {
        const p = r.pieces[id];
        const y = rowY.get(id)!;
        const end = p.ended ?? t;
        const x0 = plot.x(p.born);
        const x1 = plot.x(Math.min(end, tAxis));
        ctx.fillStyle = p.status === 'alive' ? INK.surface : 'rgba(56, 189, 248, 0.55)';
        ctx.fillRect(x0, y - 4, Math.max(1.5, x1 - x0), 8);
        label(ctx, id === 0 ? 'original' : `piece ${id}`, plot.left - 6, y, INK.muted, 'right');
        if (p.status === 'cut') {
          ctx.fillStyle = INK.cut;
          ctx.fillRect(x1 - 1.5, y - 8, 3, 16);
        } else if (p.status === 'vanished') {
          const round = p.roundness !== null && p.roundness < ROUND_RATIO;
          ctx.fillStyle = INK.good;
          ctx.beginPath();
          ctx.arc(x1, y, 5, 0, 2 * Math.PI);
          ctx.fill();
          label(ctx, round ? 'S³ (round)' : 'S³', Math.min(x1 + 8, w - 60), y, INK.good);
        } else if (p.status === 'failed') label(ctx, 'stopped', x1 + 8, y, INK.bad);
      }
      // Now.
      const xn = plot.x(Math.min(t, tAxis));
      ctx.save();
      ctx.strokeStyle = INK.flow;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xn, plot.top);
      ctx.lineTo(xn, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
    },
    [tick, tAxis]
  );

  const surgeries = summary?.surgeries ?? 0;
  const message = lastEvent.current
    ? lastEvent.current.text
    : t === 0
      ? `Press Play. Each neck will be cut when its radius falls to h = ${h.toFixed(2)}.`
      : 'The necks are thinning. Each will be cut when it reaches the threshold.';
  const done = summary?.finished;

  return (
    <DemoFrame>
      <div className="relative border-b">
        <PiecesScene run={run} offsets={offsets} anim={anim} vanished={vanished} tick={tick} colourScale={SCALAR_SCALE} halfLength={halfLength} height={HEIGHT} />
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">The pieces (schematic 3-spheres), coloured by curvature</div>
      </div>
      <canvas ref={timeline} className="block w-full" style={{ height: 210 }} aria-label="Timeline: when each piece was made by a surgery and when it vanished" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<ChainPreset['id']> aria-label="Chain of bulbs" value={presetId} onValueChange={setPresetId} options={CHAIN_PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
        </div>
        <LabeledSlider label="Surgery threshold h (cut a neck when its radius reaches h)" value={h} displayValue={h.toFixed(2)} min={0.02} max={0.15} step={0.01} onValueChange={setH} />
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons running={running} onToggle={() => setRunning((x) => !x && !r?.done)} onStep={() => advanceFrame(0.25, 10)} onReset={() => { setRunning(false); reset(); }} />
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(t, 4)} label="flow time t" />
          <DemoStat value={String(surgeries)} label="surgeries so far" tone="amber" />
          <DemoStat value={String(alive)} label="pieces alive" tone="blue" />
          <DemoStat value={fmt(allGone, 3)} label={done ? 'everything vanished at t =' : 'everything gone by about t ='} tone="emerald" />
        </div>
        <DemoCallout tone={done ? 'emerald' : lastEvent.current?.kind === 'surgery' ? 'amber' : undefined}>
          {done && summary
            ? `Finished: ${summary.surgeries} ${summary.surgeries === 1 ? 'surgery' : 'surgeries'}, ${summary.leaves.length} pieces, ${summary.allRound ? 'every one round when it vanished' : 'each with two poles'}. Each piece was a 3-sphere, so the original was a 3-sphere too.`
            : message}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cut}>surgery: the cut 2-sphere and its caps</Key>
          <Key colour={INK.surface}>a piece’s life</Key>
          <Key colour={INK.good}>piece became round and vanished</Key>
          <Key colour={INK.flow} dashed>
            now
          </Key>
        </Legend>
        <DemoNote>
          Colour is scalar curvature (orange positive). Each cap is a round hemisphere of the neck’s radius, joined so the slope matches. The pieces are drawn apart along the
          axis so you can see each one; each keeps flowing on its own, on its own {GRID} slices crowded towards its cap. The “gone by” value is a round-sphere estimate
          until the run ends.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
