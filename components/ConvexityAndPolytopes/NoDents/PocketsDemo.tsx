'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { area, flip, hull2, perimeter, pockets, tidy, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, fmt, INK, Key, Legend, PlayButtons, plural, polygon, polyline, Stage, useSimLoop, type Frame2 } from '../shared/kit';

const polar = (r: (a: number) => number, n: number): P2[] => Array.from({ length: n }, (_, i) => [r((2 * Math.PI * i) / n) * Math.cos((2 * Math.PI * i) / n), r((2 * Math.PI * i) / n) * Math.sin((2 * Math.PI * i) / n)]);
const SHAPES: Record<string, { name: string; shape: P2[] }> = {
  splash: { name: 'Splash', shape: polar((a) => 0.6 + 0.24 * Math.cos(5 * a + 0.4) + 0.14 * Math.sin(3 * a), 40) },
  crab: { name: 'Claw', shape: [[-0.9, -0.5], [0.9, -0.5], [0.95, 0.6], [0.2, 0.75], [0.25, 0.4], [0.6, 0.35], [0.55, -0.15], [-0.5, -0.2], [-0.6, 0.3], [-0.2, 0.35], [-0.15, 0.7], [-0.9, 0.6]] },
  dart: { name: 'Dart', shape: [[-0.8, -0.7], [0, -0.25], [0.8, -0.7], [0, 0.8]] },
};
/** Turn the dents of a shape inside out, one after another, until none is left. */
export function PocketsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('splash');
  const [shape, setShape] = useState<P2[]>(SHAPES.splash.shape);
  const [first, setFirst] = useState<P2[]>(SHAPES.splash.shape);
  const [flips, setFlips] = useState(0);
  const [swing, setSwing] = useState<{ which: number; t: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [trail, setTrail] = useState<P2[] | null>(null);
  const dents = useMemo(() => pockets(shape), [shape]);
  const now = swing && dents[swing.which] ? flip(shape, dents[swing.which], swing.t * swing.t * (3 - 2 * swing.t)) : shape;
  const waiting = name === 'own' && !shape.length;
  const load = (s: P2[]) => {
    setShape(s);
    setFirst(s);
    setFlips(0);
    setSwing(null);
    setRunning(false);
  };
  useSimLoop((dt) => {
    if (swing) {
      const t = swing.t + dt / (flips > 25 ? 0.12 : flips > 8 ? 0.35 : 0.8);
      if (t < 1) return setSwing({ ...swing, t });
      setShape(flip(shape, dents[swing.which]));
      setFlips((f) => f + 1);
      setSwing(null);
    } else if (running && dents.length) setSwing({ which: 0, t: 0 });
    else if (running) setRunning(false);
  }, running || !!swing, box);
  const P = perimeter(first.length ? first : [[0, 0]]);
  const place = (w: number, h: number): Frame2 => {
    const all = now.length ? now : first;
    const [x0, x1, y0, y1] = all.length ? [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))] : [-1, 1, -1, 1];
    const reach = Math.max(1.05, ((x1 - x0) / w) * 0.58 * Math.min(w, h), ((y1 - y0) / h) * 0.58 * Math.min(w, h));
    const k = Math.min(w, h) / (2 * reach);
    const [cx, cy] = waiting ? [0, 0] : [(x0 + x1) / 2, (y0 + y1) / 2];
    return { k, X: (x) => w / 2 + k * (x - cx), Y: (y) => h / 2 - k * (y - cy), at: (px, py) => [cx + (px - w / 2) / k, cy - (py - h / 2) / k] };
  };
  const finish = () => {
    const made = trail && tidy(trail, 34);
    setTrail(null);
    if (made) load(made);
  };
  const growth = first.length ? area(now) / area(first) : 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<true>
          label={waiting ? 'Draw a shape with one line' : `A shape with ${plural(dents.length, 'dent')}`}
          height={(w) => Math.min(460, Math.max(300, w * 0.62))}
          draw={(ctx, w, h) => {
            const f = place(w, h);
            if (trail) return polyline(ctx, trail.map(([x, y]) => [f.X(x), f.Y(y)] as [number, number]), INK.shape, 3);
            if (waiting) return;
            polygon(ctx, f, hull2(shape), null, INK.mute, 1.3, [5, 5]);
            polygon(ctx, f, now, INK.shapeSoft, INK.shape, 2.6);
            dents.forEach((d) => {
              const mouth: [number, number][] = [shape[d.from], shape[d.to]].map(([x, y]) => [f.X(x), f.Y(y)]);
              polyline(ctx, mouth, INK.wrong, 2, [6, 4]);
            });
          }}
          pointer={waiting || trail ? {
            start: (x, y, w, h) => {
              setTrail([place(w, h).at(x, y)]);
              return true;
            },
            move: (x, y, _s, w, h) => setTrail((t) => [...(t ?? []), place(w, h).at(clamp(x, 4, w - 4), clamp(y, 4, h - 4))]),
            end: finish,
          } : undefined}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape" value={name} onValueChange={(v) => { setName(v); load(SHAPES[v]?.shape ?? []); }} options={[...Object.entries(SHAPES).map(([value, s]) => ({ value, label: s.name })), { value: 'own', label: 'Draw your own' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!!swing || running || !dents.length} onClick={() => setSwing({ which: 0, t: 0 })}>Turn one dent over</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => load(name === 'own' ? [] : SHAPES[name].shape)} />
        </div>
        <Legend>
          <Key colour={INK.wrong} dashed>mouth of a dent</Key>
          <Key colour={INK.mute} dashed>a string pulled tight round the shape</Key>
        </Legend>
        <div className="grid grid-cols-4 gap-2">
          <DemoStat value={flips} label="dents turned over" />
          <DemoStat value={waiting ? '—' : dents.length} label="dents now" />
          <DemoStat value={waiting ? '—' : fmt(P)} label="way round, always" />
          <DemoStat value={waiting ? '—' : `× ${fmt(growth)}`} label="area, against the start" />
        </div>
        <Callout>
          {waiting
            ? 'Draw a shape in one go, as crumpled as you like, as long as the line does not cross itself.'
            : dents.length
              ? `${plural(dents.length, 'dent')} left. Turning one over keeps every side as long as it was, and it can only add area, because the shape gives up nothing.`
              : `No dents any more, after ${plural(flips, 'turn')}. The way round is still ${fmt(P)}, and the area is ${fmt(growth)} times what it was.`}
        </Callout>
        <DemoNote>Turning a dent over reflects it in the line across its mouth. New dents can appear, but the process always ends.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
