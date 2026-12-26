'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fitThrough, KINDS, type KindId } from '@/lib/functional-analysis/functionals';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, layout, Legend, region, Stage } from '../shared/kit';

const AXES = { x: [0, 1] as const, y: [-1.7, 1.7] as const, xTicks: [0, 0.5, 1], yTicks: [-1, 0, 1], left: 34, right: 12, top: 24, bottom: 30 };
const CELLS = 200;
const LENGTH = 1;
export function StillUnknownDemo() {
  const [kind, setKind] = useState<Exclude<KindId, 'thread'>>('smooth');
  const [width, setWidth] = useState(0.1);
  const [asked, setAsked] = useState<number[]>([0.2, 0.62]);
  const [seed, setSeed] = useState(3);
  const [open, setOpen] = useState(false);
  // The secret: a mix of bumps from the space itself, scaled to length 1.
  const secret = useMemo(() => {
    const r = makeRng(seed * 31 + 5);
    const mids = Array.from({ length: 9 }, () => r.uniform());
    const w = mids.map(() => r.gaussian());
    const raw = (x: number) => mids.reduce((s, m, i) => s + w[i] * KINDS[kind].at(x, m, width), 0);
    const l = Math.sqrt(mids.reduce((s, m, i) => s + w[i] * raw(m), 0));
    return (x: number) => (raw(x) / l) * LENGTH;
  }, [seed, kind, width]);
  const { fit, best, tube } = useMemo(() => {
    const q = fitThrough(asked.map((x): [number, number] => [x, secret(x)]), kind, width);
    if (!q) return { fit: null, best: 0.5, tube: [] };
    // A function of length 1 that agrees at the points strays by at most unknown(x)·√(1 − length²).
    const spare = Math.sqrt(Math.max(0, LENGTH ** 2 - q.length ** 2));
    const t = Array.from({ length: CELLS + 1 }, (_, i) => { const x = i / CELLS; return { x, at: q.at(x), by: q.unknown(x) * spare }; });
    return { fit: q, best: t.reduce((a, b) => (b.by > a.by ? b : a)).x, tube: t };
  }, [asked, secret, kind, width]);
  const widest = tube.reduce((m, t) => Math.max(m, t.by), 0);
  const ask = (x: number) => setAsked((a) => (a.length < 14 && a.every((v) => Math.abs(v - x) > 0.004) ? [...a, x] : a));
  return (
    <DemoFrame>
      <Stage<number>
        label={`What ${asked.length} questions reveal about a hidden function. Click to ask at a place.`}
        height={(w) => clamp(w * 0.52, 240, 380)}
        pointer={{ start: (px, _y, w, h) => { ask(layout(w, h, AXES).atX(px)); return 0; }, move: () => {} }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, AXES);
          c.inside(() => region(ctx, [...tube.map((t) => [c.X(t.x), c.Y(t.at + t.by)] as const), ...[...tube].reverse().map((t) => [c.X(t.x), c.Y(t.at - t.by)] as const)], INK.crowdSoft, INK.crowd, 1));
          c.upright(best, INK.gap, [3, 4]);
          if (fit) c.curve(tube.map((t): [number, number] => [t.x, t.at]), INK.one, 2.6);
          if (open) c.curve(tube.map((t): [number, number] => [t.x, secret(t.x)]), INK.two, 2, [6, 4]);
          for (const x of asked) c.dot(x, secret(x), INK.exact, 5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>best guess</Key>
          <Key colour={INK.crowd}>where the hidden function must lie</Key>
          <Key colour={INK.gap} dashed>best place to ask next</Key>
          {open ? <Key colour={INK.two} dashed>the hidden function</Key> : null}
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => ask(best)} disabled={asked.length >= 14}>Ask at the best place</ActionButton>
          <ActionButton onClick={() => setAsked((a) => a.slice(0, -1))} disabled={!asked.length}>Forget the last</ActionButton>
          <ToggleButton pressed={open} onPressedChange={setOpen} aria-label="Show the hidden function">Show the hidden function</ToggleButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); setAsked([]); setOpen(false); }}>Hide another</ActionButton>
        </div>
        <OptionGroup aria-label="Space" value={kind} onValueChange={setKind} options={[{ value: 'smooth', label: 'Very smooth' }, { value: 'rough', label: 'Rough' }, { value: 'waves', label: 'No fast waves' }]} />
        <LabeledSlider label="Width of a bump" value={width} min={0.05} max={0.4} step={0.01} onValueChange={setWidth} displayValue={fmt(width, 2)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={asked.length} label="questions asked, of 14" />
          <DemoStat value={fmt(widest, 3)} label="the most it can still differ from the guess" />
          <DemoStat value={fit ? fmt(fit.length, 2) : '—'} label="length of the guess; the hidden one has length 1" />
        </div>
        <Callout tone={widest < 0.02 ? 'teal' : undefined}>
          {widest < 0.02
            ? <>With {asked.length} values you know the whole curve to within 0.02, everywhere. {kind === 'rough' ? '' : 'Smoothness did the rest.'}</>
            : <>All you know is that the function belongs to the space and has length 1. Even so its value at every place is fenced in, because the value at a point is a bounded question here. Asking where the fence is widest is the quickest way to learn.</>}
        </Callout>
        <DemoNote>The fence at x is √(1 − length of the guess²) times the greatest value at x of any function of length 1 that is 0 at all the places asked. It is a sure bound, not a matter of chance. Machine learning uses the same formula with probabilities, under the name of Gaussian processes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
