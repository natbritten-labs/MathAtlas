'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MAX_NECK, chainState, cylinderRatio, deepestNeck, pinchEstimate } from '@/lib/poincare/neck';
import { advance, cloneState, predictedExtinction, profile, runToEnd, type FlowStatus, type RicciState } from '@/lib/poincare/ricci';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { RevolutionScene } from '../RicciFlow/RevolutionScene';
import { fmt } from '../RicciFlow/flowKit';
import { GRID, frameStep } from './surgeryKit';

/**
 * A neck pinches. A dumbbell (two round bulbs joined by a hyperboloid neck, lib/poincare/neck.ts) flows
 * by Ricci flow (lib/poincare/ricci.ts). As a 3-sphere (slices are round 2-spheres) the neck thins and
 * its curvature blows up in finite time, while the bulbs stay smooth; the neck radius is compared with
 * the round cylinder S² × ℝ that pinches at the same moment, √(2(T − t)). As a surface the same profile
 * rounds out instead.
 */

const HEIGHT = 340;
/** The flow stops when the neck is this fraction of the smaller bulb beside it. */
const PINCH_RATIO = 0.01;
/** The camera is framed once for the largest dumbbell the sliders make. */
const FRAME = 3.4;
const BULB_MIN = 0.6;
const BULB_MAX = 1.3;
const NECK_MIN = 0.15;
const CYLINDER = '#2dd4bf';

type Dim = 2 | 1;

export function NeckPinch() {
  const [top, setTop] = useState(1);
  const [bottom, setBottom] = useState(1);
  const [neckWidth, setNeckWidth] = useState(0.3);
  const [n, setN] = useState<Dim>(2);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);

  const neckMax = MAX_NECK * Math.min(top, bottom);
  const neck = Math.min(neckWidth, neckMax);

  const initial = useMemo(() => chainState(n, { bulbs: [top, bottom], necks: [neck] }, GRID), [n, top, bottom, neck]);
  // How long the run lasts, for the time axis: the pinch time (a few hundred cheap steps), or for a surface the
  // vanishing time A/8π, which Gauss–Bonnet makes exact.
  const runLength = useMemo(() => {
    if (!initial) return 0.1;
    if (n === 2) {
      const end = runToEnd(initial, { neckRatio: PINCH_RATIO, maxSteps: 20_000 });
      if (end.status === 'neckPinch' || end.status === 'extinct') return end.time;
    }
    return predictedExtinction(initial) ?? 0.1;
  }, [initial, n]);

  const ref = useRef<RicciState | null>(null);
  const history = useRef<[number, number][]>([]);
  const [tick, setTick] = useState(0);
  const [status, setStatus] = useState<FlowStatus>('running');

  const restart = () => {
    ref.current = initial ? cloneState(initial) : null;
    const nk = initial ? deepestNeck(initial) : null;
    history.current = nk ? [[0, nk.radius]] : [];
    setStatus('running');
    setTick((t) => t + 1);
  };
  useEffect(() => {
    restart();
    setRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const advanceFrame = (scale: number) => {
    const s = ref.current;
    if (!s || status !== 'running') return;
    const nk = deepestNeck(s);
    let maxPsi = 0;
    for (let i = 0; i < s.psi.length; i++) maxPsi = Math.max(maxPsi, s.psi[i]);
    const smallest = Math.min(n === 2 && nk ? nk.radius : Infinity, maxPsi);
    const dt = scale * frameStep(runLength, smallest, fast);
    const st = advance(s, { untilTime: s.t + dt, maxSteps: 3000, neckRatio: PINCH_RATIO, extinctRatio: 0.03 });
    const after = deepestNeck(s);
    if (after) history.current.push([s.t, after.radius]);
    setTick((t) => (t + 1) % 1_000_000);
    if (st !== 'running') {
      setStatus(st);
      setRunning(false);
    }
  };

  useAnimationLoop(() => advanceFrame(1), running && status === 'running');

  const s = ref.current ?? initial;
  const view = useMemo(() => {
    if (!s) return null;
    const p = profile(s);
    const nk = deepestNeck(s);
    const h = history.current;
    const est = h.length >= 6 ? pinchEstimate([h[h.length - 6], h[h.length - 1]]) : null;
    const cylinderOn = n === 2 && nk !== null && est !== null && nk.depth < 0.5;
    return {
      neck: nk,
      scalarAtNeck: nk ? p.scalar[nk.index] : null,
      est: cylinderOn ? est : null,
      ratio: cylinderOn && nk && est ? cylinderRatio(2, nk.radius, s.t, est.T) : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, tick, n]);

  const tMax = Math.max(runLength, s?.t ?? 0) * 1.04;
  const yMax = n === 2 ? neck * 1.15 : Math.max(top, bottom) * 1.05;

  const chart = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, tMax], [0, yMax], { left: 48, right: 14, top: 26, bottom: 40 });
      const yTicks = [0, yMax / 2, yMax].map((v) => Math.round(v * 100) / 100);
      drawAxes(ctx, plot, [0, tMax / 2, tMax], yTicks, {
        xLabel: 'flow time t',
        fmtX: (v) => v.toFixed(3),
        fmtY: (v) => v.toFixed(2),
      });
      label(ctx, 'neck radius', plot.left + 6, plot.top - 12, INK.muted);
      if (view?.est && s) {
        const { T } = view.est;
        const pts: [number, number][] = [];
        const from = Math.max(0, T - (yMax * yMax) / 2);
        for (let k = 0; k <= 120; k++) {
          const t = from + ((T - from) * k) / 120;
          pts.push([t, Math.sqrt(Math.max(0, 2 * (T - t)))]);
        }
        drawCurve(ctx, plot, pts, CYLINDER, 2, [6, 4]);
        const x = plot.x(Math.min(T, tMax));
        ctx.save();
        ctx.strokeStyle = INK.singular;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(x, plot.top);
        ctx.lineTo(x, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        label(ctx, 'T', x - 4, plot.top + 10, INK.singular, 'right');
      }
      drawCurve(ctx, plot, history.current, n === 2 ? INK.singular : INK.surface, 2.5);
      const last = history.current[history.current.length - 1];
      if (last) {
        ctx.fillStyle = n === 2 ? INK.singular : INK.surface;
        ctx.beginPath();
        ctx.arc(plot.x(last[0]), plot.y(last[1]), 4, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (!history.current.length) label(ctx, 'no neck', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.muted, 'center');
    },
    [view, tMax, yMax, n]
  );

  const t = s?.t ?? 0;
  const nk = view?.neck ?? null;
  let message: string;
  let tone: 'emerald' | 'rose' | undefined;
  if (!initial) message = 'This shape could not be built; change a slider.';
  else if (status === 'neckPinch') {
    message = `The neck pinched at t ≈ ${fmt(t, 4)}: its radius is ${fmt(nk?.radius, 4)}, ${Math.round(1 / (nk?.depth || 1))} times thinner than the smaller bulb, and its curvature has blown up while the bulbs are still smooth. The flow cannot go on from here.`;
    tone = 'rose';
  } else if (status === 'extinct')
    message =
      n === 1
        ? `The surface became round and shrank to a point at t ≈ ${fmt(t, 4)}. On a surface Ricci flow never pinches a neck: the waist fills in first.`
        : `The whole 3-sphere shrank to a point at t ≈ ${fmt(t, 4)} before the neck could pinch.`;
  else if (status === 'failed') {
    message = 'The solver could not continue from here. Press Reset.';
    tone = 'rose';
  } else if (t === 0)
    message = n === 2 ? 'Press Play: the neck will thin while the bulbs round out.' : 'Press Play: watch whether the waist of this surface pinches or fills in.';
  else if (n === 1 && !nk) message = 'The waist has filled in: there is no neck any more, and the surface is rounding out.';
  else if (n === 2 && view?.ratio !== null && view?.ratio !== undefined)
    message = `The neck is shrinking like a round cylinder: its radius is ${fmt(view.ratio, 3)} of the cylinder that pinches at the same moment (dashed).`;
  else message = n === 2 ? 'The neck is thinning faster than the bulbs shrink.' : 'The cyan waist (negative curvature) is spreading out.';
  if (status === 'extinct' && n === 1) tone = 'emerald';

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <div className="relative border-b md:border-b-0 md:border-r">
          <RevolutionScene state={s} colourBy={n === 2 ? 'scalar' : 'radial'} colourScale={n === 2 ? 12 / Math.min(top, bottom) ** 2 : 2 / Math.min(top, bottom) ** 2} height={HEIGHT} frame={FRAME} />
          <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">
            {n === 2 ? 'A 3-sphere (schematic), coloured by curvature' : 'A surface, coloured by curvature'}
          </div>
        </div>
        <canvas ref={chart} className="block w-full" style={{ height: HEIGHT }} aria-label="The neck radius against time, with the shrinking round cylinder for comparison" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<string>
            aria-label="Dimension"
            value={String(n)}
            onValueChange={(v) => setN(v === '1' ? 1 : 2)}
            options={[
              { value: '2', label: 'A 3-sphere (slices are 2-spheres)' },
              { value: '1', label: 'A surface, for contrast' },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Top bulb radius" value={top} displayValue={top.toFixed(2)} min={BULB_MIN} max={BULB_MAX} step={0.05} onValueChange={setTop} />
          <LabeledSlider label="Bottom bulb radius" value={bottom} displayValue={bottom.toFixed(2)} min={BULB_MIN} max={BULB_MAX} step={0.05} onValueChange={setBottom} />
          <LabeledSlider
            label="Neck radius"
            value={neck}
            displayValue={neck.toFixed(2)}
            min={NECK_MIN}
            max={Math.max(NECK_MIN + 0.01, neckMax)}
            step={0.01}
            onValueChange={(v) => setNeckWidth(Math.min(v, neckMax))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r && status === 'running')} onStep={() => advanceFrame(8)} onReset={() => { setRunning(false); restart(); }} />
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(t, 4)} label="flow time t" />
          <DemoStat value={fmt(nk?.radius, 4)} label="neck radius" tone={n === 2 ? 'rose' : undefined} />
          <DemoStat value={fmt(view?.scalarAtNeck, 1)} label="curvature R at the neck" tone="orange" />
          <DemoStat value={n === 2 ? fmt(view?.ratio, 3) : '—'} label={n === 2 ? 'neck ÷ cylinder (1 is a round cylinder)' : 'neck ÷ cylinder (no pinch on a surface)'} tone="teal" />
        </div>
        <DemoCallout tone={tone}>{message}</DemoCallout>
        <Legend>
          <Key colour={n === 2 ? INK.singular : INK.surface}>neck radius</Key>
          {n === 2 && (
            <Key colour={CYLINDER} dashed>
              round cylinder S² × ℝ pinching at the same time T: radius √(2(T − t))
            </Key>
          )}
          <Key colour={INK.positive}>positive curvature</Key>
          <Key colour={INK.negative}>negative curvature</Key>
        </Legend>
        <DemoNote>
          The colour is the scalar curvature R (for the surface, the Gaussian curvature): orange positive, cyan negative, grey flat. A 3-sphere cannot be drawn in ordinary
          space, so its picture shows the meridian swept round; each slice stands for a round 2-sphere. T is read off the last few moments of the run, assuming ψ² keeps
          falling at its current rate; a round cylinder’s ψ² falls at exactly rate 2. The run stops when the neck is 1% of the smaller bulb. Computed live on {GRID} slices.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
