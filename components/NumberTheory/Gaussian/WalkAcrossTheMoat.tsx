'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isGaussianPrimeAt, oddSieve } from '@/lib/number-theory/landscape';
import { moatWalk, type MoatWalk } from '@/lib/number-theory/gaussian';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, count, dot, segment, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

/** Squared step lengths and a radius large enough to find each wall. */
const STEPS = [
  { value: 2, label: '√2', radius: 24 },
  { value: 4, label: '2', radius: 60 },
  { value: 8, label: '√8', radius: 130 },
  { value: 10, label: '√10', radius: 1100 },
] as const;

/** Room round the hidden picture of the wedge, for dots that stick out. */
const EDGE = 8;
interface Wedge { key: unknown[]; canvas: HTMLCanvasElement; w: number; h: number; drawn: number }

/** Paints the first `shown` steps of the walk on a hidden canvas, adding only those that are not there yet. */
function paintWedge(layer: { current: Wedge | null }, { walk, primes, shown, step2, s, r, reach }: { walk: MoatWalk; primes: number[]; shown: number; step2: number; s: number; r: number; reach: number }): Wedge {
  const sharp = Math.min(3, window.devicePixelRatio || 1);
  const key = [walk, primes, s, sharp];
  let wedge = layer.current;
  const ready = wedge && shown >= wedge.drawn && key.every((v, i) => v === wedge!.key[i]);
  if (!wedge || !ready) {
    const [w, h] = [reach * s + 2 * EDGE, reach * s * Math.SQRT1_2 + 2 * EDGE];
    const canvas = wedge?.canvas ?? document.createElement('canvas');
    canvas.width = Math.ceil(w * sharp);
    canvas.height = Math.ceil(h * sharp);
    // The size on the page follows from the whole pixels, so that nothing is stretched.
    wedge = { key, canvas, w: canvas.width / sharp, h: canvas.height / sharp, drawn: 0 };
    layer.current = wedge;
  }
  // Tens of thousands of small marks are quicker to paint without the graphics processor.
  const ctx = wedge.canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return wedge;
  const foot = wedge.h - EDGE;
  ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
  const mark = (x: number, y: number, size: number, colour: string) => {
    if (r > 1.3) { dot(ctx, x, y, size, colour); return; }
    ctx.fillStyle = colour;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  if (!ready) {
    // Where the dots run together they would glare, so they are fainter there.
    const pale = alpha(INK.white, r > 1.3 ? 0.38 : 0.16);
    for (let i = 0; i < primes.length; i += 2) mark(EDGE + primes[i] * s, foot - primes[i + 1] * s, r * 0.8, pale);
  }
  for (let i = wedge.drawn; i < shown; i++) {
    const [x, y] = [walk.reached[2 * i], walk.reached[2 * i + 1]];
    const colour = wheel(Math.hypot(x, y) / (walk.farthest * 1.05), 62);
    const back = walk.from[i];
    if (back >= 0) {
      const [a, b] = [walk.reached[2 * back], walk.reached[2 * back + 1]];
      // A step that crosses the edge of the wedge is drawn only when it stays inside it.
      if ((a - x) ** 2 + (b - y) ** 2 <= step2) segment(ctx, EDGE + a * s, foot - b * s, EDGE + x * s, foot - y * s, colour, clamp(s * 0.16, 0.7, 3));
    }
    mark(EDGE + x * s, foot - y * s, r, colour);
  }
  wedge.drawn = shown;
  return wedge;
}

/** Step from Gaussian prime to Gaussian prime: how far can short strides take you? */
export function WalkAcrossTheMoat() {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<Wedge | null>(null);
  const still = useStill();
  const [step2, setStep2] = useState<number>(4);
  const [t, setT] = useState(1);
  const [running, setRunning] = useState(false);
  const [whole, setWhole] = useState(false);
  const spec = STEPS.find((s) => s.value === step2)!;
  const bits = useMemo(() => oddSieve(spec.radius ** 2), [spec]);
  const walk = useMemo(() => moatWalk(step2, spec.radius, bits), [step2, spec, bits]);
  const total = walk.from.length;
  useLoop(box, running && !still, (dt) => setT((v) => { if (v + dt / 5 >= 1) { setRunning(false); return 1; } return v + dt / 5; }));
  const far = useMemo(() => { let best = 0; for (let i = 0; i < total; i++) if (Math.hypot(walk.reached[2 * i], walk.reached[2 * i + 1]) > Math.hypot(walk.reached[2 * best], walk.reached[2 * best + 1])) best = i; return best; }, [walk, total]);
  const route = useMemo(() => { const out: number[] = []; for (let i = far; i >= 0; i = walk.from[i]) out.push(i); return out.reverse(); }, [far, walk]);
  const shown = Math.max(1, Math.round(total * t));
  const at = (i: number) => [walk.reached[2 * i], walk.reached[2 * i + 1]] as const;
  // The points that shut the walk in: primes just outside, nearest first.
  const primes = useMemo(() => {
    const reach = Math.min(spec.radius, Math.ceil(walk.farthest * 1.35 + 6));
    const out: number[] = [];
    for (let x = 1; x <= reach; x++) for (let y = 0; y <= x; y++) if (x * x + y * y <= spec.radius ** 2 && isGaussianPrimeAt(bits, x, y)) out.push(x, y);
    return { list: out, reach };
  }, [bits, spec, walk]);
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Caption>{whole ? 'All eight copies of the wedge' : 'One wedge of the plane. The other seven are mirror images.'} Each line is one step of length {spec.label} or less.</Caption>
        <Stage
          height="clamp(320px, 60vw, 500px)"
          label={`Gaussian primes reachable from 1 + i with steps of at most ${spec.label}: ${total} in one wedge, the farthest ${walk.farthest.toFixed(1)} away.`}
          deps={[walk, shown, whole, primes]}
          draw={(ctx, w, h) => {
            const R = primes.reach;
            const s = whole ? Math.min(w, h) / 2 / R : Math.min((w - 24) / R, (h - 24) / (R * 0.72));
            const [ox, oy] = whole ? [w / 2, h / 2] : [12 + Math.max(0, (w - 24 - R * s) / 2), h - 12];
            const put = (x: number, y: number) => [ox + x * s, oy - y * s] as [number, number];
            const r = clamp(s * 0.3, 0.6, 6);
            const wedge = paintWedge(layer, { walk, primes: primes.list, shown, step2, s, r, reach: R });
            const [left, foot] = [EDGE, wedge.h - EDGE];
            // The wedge is painted once and stamped: as it is, or turned and reflected into all eight places.
            for (const fx of whole ? [1, -1] : [1]) for (const fy of whole ? [1, -1] : [1]) for (const turn of whole ? [false, true] : [false]) {
              ctx.save();
              if (turn) ctx.transform(0, -fy, -fx, 0, ox + fx * foot, oy + fy * left);
              else ctx.transform(fx, 0, 0, fy, ox - fx * left, oy - fy * foot);
              ctx.drawImage(wedge.canvas, 0, 0, wedge.w, wedge.h);
              ctx.restore();
            }
            if (shown === total && !whole) for (let k = 1; k < route.length; k++) { const [a, b] = [at(route[k - 1]), at(route[k])]; if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 <= step2) segment(ctx, ...put(...a), ...put(...b), INK.white, clamp(s * 0.2, 1.4, 3.5)); }
            if (!whole) { segment(ctx, ox, oy, ox + R * s, oy, INK.faint); segment(ctx, ox, oy, ox + R * s * 0.8, oy - R * s * 0.8, INK.faint); dot(ctx, ...put(1, 1), Math.max(5, r), INK.good, INK.background); }
          }}
        />
        <Key items={[[wheel(0.4), 'reached, coloured by distance'], [INK.white, whole ? 'pale: primes out of reach' : 'white line: the way to the farthest; pale dots: out of reach'], [INK.good, 'the start, 1 + i']]} />
        <Readings>
          <Reading name="Primes reached in the wedge">{count(shown)}{shown < total ? ` of ${count(total)}` : ''}</Reading>
          <Reading name="Farthest from 0" colour={INK.prime}>{walk.farthest.toFixed(2)}</Reading>
          <Reading name="Steps to get there">{route.length - 1}</Reading>
          <Reading name="Is it shut in?" colour={walk.closed ? INK.bad : INK.text}>{walk.closed ? 'yes' : 'not within this search'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Longest step allowed" value={step2} options={STEPS.map(({ value, label }) => ({ value: value as number, label: `Steps up to ${label}` }))} onValueChange={(v) => { setStep2(v); setT(1); setRunning(false); }} />
        <OptionGroup aria-label="How much to show" value={whole ? 'all' : 'one'} options={[{ value: 'one', label: 'One wedge' }, { value: 'all', label: 'The whole plane' }]} onValueChange={(v) => setWhole(v === 'all')} />
        <ActionButton primary onClick={() => { if (still) setT((v) => (v >= 1 ? 0.2 : Math.min(1, v + 0.2))); else { setT(0); setRunning(true); } }}>{still ? 'Walk on a little' : 'Walk from the start'}</ActionButton>
        <DemoCallout tone={walk.closed ? 'rose' : undefined}>
          {walk.closed
            ? `With steps of ${spec.label} or less you get no farther than ${walk.farthest.toFixed(1)} from 0. Beyond that lies a moat without primes, too wide to cross anywhere. Longer steps go farther before they meet their own moat.`
            : `The walk is still going at the edge of the region searched here, ${spec.radius} from 0.`}
        </DemoCallout>
        <DemoNote>On the ordinary number line the answer is easy: gaps between primes grow without limit, so no fixed stride gets you to infinity.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
