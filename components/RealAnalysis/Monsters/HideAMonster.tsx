'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { lerp } from '@/lib/real-analysis/approximate';
import { WEIERSTRASS, roughStrip, roughValue, shift, spotOf } from '@/lib/real-analysis/microscope';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, box, caption, clamp, disc, makeFrame, plain, sci, trace } from '../shared/kit';

const BINS = 256;
const SHAPES: Record<string, (x: number) => number> = {
  'a wave': (x) => 0.55 * Math.sin(2 * Math.PI * x),
  'a hill': (x) => 1.1 * Math.exp(-(((x - 0.5) / 0.17) ** 2)) - 0.5,
  'a line': (x) => 0.9 * x - 0.45,
};
const make = (g: (x: number) => number) => Array.from({ length: BINS + 1 }, (_, i) => g(i / BINS));
/** |W| ≤ 2, so this stays inside the tube; the 6 packs more of its wiggles into the picture. */
const SPEED = 6;
const monster = (x: number) => roughValue(WEIERSTRASS, SPEED * x) / 2.001;

/** Any curve the reader draws has a nowhere differentiable one inside every tube around it. */
export function HideAMonster() {
  const [curve, setCurve] = useState(() => make(SHAPES['a wave']));
  const [eps, setEps] = useState(0.16);
  const [zoom, setZoom] = useState(1.6);
  const [at, setAt] = useState(0.31);
  const [mode, setMode] = useState<'draw' | 'look'>('look');
  const last = useRef<{ i: number; v: number } | null>(null);
  const smooth = useMemo(() => {
    // a drawn line has jitter; round it off a little so that it is a fair ordinary curve
    let v = curve;
    for (let r = 0; r < 6; r++) v = v.map((y, i) => (v[Math.max(0, i - 1)] + 2 * y + v[Math.min(BINS, i + 1)]) / 4);
    return v;
  }, [curve]);
  const half = 10 ** -zoom;
  // near the point the drawn curve is taken as straight between its samples
  const slope = (() => {
    const k = Math.min(BINS - 1, Math.floor(at * BINS));
    return (smooth[k + 1] - smooth[k]) * BINS;
  })();
  const lens = useMemo(() => {
    const strip = roughStrip(WEIERSTRASS, shift(spotOf(0), SPEED * at), SPEED * half, 700);
    return Array.from(strip.t, (t, i): [number, number] => [t, (eps * strip.y[i]) / 2.001 + slope * t * half]);
  }, [at, half, eps, slope]);
  const tall = Math.max(...lens.map((p) => Math.abs(p[1])), Math.abs(slope * half)) * 1.1;
  const draw = (x: number, y: number) => {
    const i = Math.round(clamp(x, 0, 1) * BINS);
    const v = clamp(y, -0.95, 0.95);
    const from = last.current ?? { i, v };
    last.current = { i, v };
    setCurve((c) => c.map((old, k) => (k < Math.min(from.i, i) || k > Math.max(from.i, i) ? old : from.i === i ? v : from.v + ((v - from.v) * (k - from.i)) / (i - from.i))));
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[minmax(0,1fr)_260px]">
        <Stage
          height={(w) => (w > 500 ? 380 : 270)}
          label="Your curve, a tube around it, and a nowhere differentiable function inside the tube"
          frame={(w, h) => makeFrame(w, h, [0, 1], [-1.15, 1.15], { left: 10, right: 10, top: 10, bottom: 10 })}
          deps={[smooth, eps, at, mode, half]}
          scrub={(x, y, phase) => {
            if (phase === 'end' || phase === 'cancel') last.current = null;
            else if (mode === 'look') setAt(clamp(x, 0.001, 0.999));
            else {
              if (phase === 'start') last.current = null;
              draw(x, y);
            }
          }}
          draw={(ctx, f) => {
            axes(ctx, f, [], [0], undefined, () => '');
            ctx.beginPath();
            smooth.forEach((y, i) => ctx.lineTo(f.x(i / BINS), f.y(y + eps)));
            for (let i = BINS; i >= 0; i--) ctx.lineTo(f.x(i / BINS), f.y(smooth[i] - eps));
            ctx.fillStyle = INK.epsilonSoft;
            ctx.fill();
            for (const s of [1, -1]) trace(ctx, f, smooth.map((y, i): [number, number] => [i / BINS, y + s * eps]), INK.epsilon, 1.2);
            const n = Math.round(f.width * 2);
            trace(ctx, f, Array.from({ length: n + 1 }, (_, i): [number, number] => [i / n, lerp(smooth, i / n) + eps * monster(i / n)]), INK.curve, 1.5, [], 6);
            trace(ctx, f, smooth.map((y, i): [number, number] => [i / BINS, y]), INK.exact, 1.6, [6, 4]);
            const [px, py] = [f.x(at), f.y(lerp(smooth, at) + eps * monster(at))];
            const r = Math.max(5, half * f.width);
            box(ctx, px - r, py - r, 2 * r, 2 * r, 'rgba(251, 191, 36, 0.12)', INK.point);
          }}
        />
        <Stage
          height={(w) => (w > 270 ? 240 : 380)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label={`The same place magnified ${sci(1 / half)} times`}
          frame={(w, h) => makeFrame(w, h, [-1, 1], [-tall, tall], { left: 8, right: 8, top: 26, bottom: 10 })}
          deps={[lens, tall]}
          draw={(ctx, f) => {
            axes(ctx, f, [0], [0], () => '', () => '');
            trace(ctx, f, [[-1, -slope * half], [1, slope * half]], INK.exact, 1.6, [6, 4]);
            trace(ctx, f, lens, INK.curve, 1.8, [], 8);
            disc(ctx, f.x(0), f.y(0), 4.5, INK.point);
            caption(ctx, 'under the lens', 10, 13);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>your curve</Key>
          <Key colour={INK.epsilon}>tube of half-width ε</Key>
          <Key colour={INK.curve}>a monster inside it</Key>
          <Key colour={INK.point}>the lens</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="What dragging does" options={[{ value: 'look', label: 'Move the lens' }, { value: 'draw', label: 'Draw a curve' }]} value={mode} onValueChange={setMode} />
          {Object.entries(SHAPES).map(([n, g]) => <ActionButton key={n} onClick={() => setCurve(make(g))}>{n}</ActionButton>)}
        </div>
        <LabeledSlider label="ε" displayValue={plain(Number(eps.toPrecision(2)))} value={Math.log10(eps)} min={-3} max={-0.4} step={0.01} onValueChange={(v) => setEps(10 ** v)} tone="violet" />
        <LabeledSlider label="Lens: move" displayValue={at.toFixed(3)} value={at} min={0.001} max={0.999} step={0.001} onValueChange={setAt} />
        <LabeledSlider label="Lens: magnification" displayValue={<>10<sup>{zoom.toFixed(1)}</sup></>} value={zoom} min={1} max={100} step={0.1} onValueChange={setZoom} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={plain(Number(eps.toPrecision(2)))} label="the monster is never further than this from your curve" tone="purple" />
          <Stat value={sci(tall / 1.1 / half)} label="steepness inside the lens: height over half-width" />
        </div>
        <DemoCallout>
          {eps < 0.02
            ? 'On this scale you can no longer tell the two curves apart. Under the lens you still can: zoom in far enough, and yours turns into a line while the monster takes over.'
            : 'The green curve is yours plus a small copy of Weierstrass’s function. Where yours has a slope, the sum can have none. Otherwise their difference, Weierstrass’s function, would have a slope there too. Make the tube as thin as you like. There is still room.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
