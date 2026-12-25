'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isGaussianPrimeAt, oddSieve } from '@/lib/number-theory/landscape';
import { moatWalk } from '@/lib/number-theory/gaussian';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, count, dot, segment, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

/** Squared step lengths and a radius large enough to find each wall. */
const STEPS = [
  { value: 2, label: '√2', radius: 24 },
  { value: 4, label: '2', radius: 60 },
  { value: 8, label: '√8', radius: 130 },
  { value: 10, label: '√10', radius: 1100 },
] as const;

/** Step from Gaussian prime to Gaussian prime: how far can short strides take you? */
export function WalkAcrossTheMoat() {
  const box = useRef<HTMLDivElement>(null);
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
            const flips = whole ? [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]] : [[1, 1, 0]];
            const put = (x: number, y: number, [fx, fy, turn]: number[]) => (turn ? [ox + fx * y * s, oy - fy * x * s] : [ox + fx * x * s, oy - fy * y * s]) as [number, number];
            const r = clamp(s * 0.3, 0.6, 6);
            for (const f of flips) {
              ctx.fillStyle = alpha(INK.white, 0.38);
              for (let i = 0; i < primes.list.length; i += 2) { const [x, y] = put(primes.list[i], primes.list[i + 1], f); if (r > 1.3) { ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, 7); ctx.fill(); } else ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
              for (let i = 0; i < shown; i++) {
                const [x, y] = at(i);
                const c = wheel(Math.hypot(x, y) / (walk.farthest * 1.05), 62);
                const p = put(x, y, f);
                if (walk.from[i] >= 0) {
                  const [a, b] = at(walk.from[i]);
                  // A step that crosses the edge of the wedge is drawn only when it stays inside it.
                  if ((a - x) ** 2 + (b - y) ** 2 <= step2) segment(ctx, ...put(a, b, f), ...p, c, clamp(s * 0.16, 0.7, 3));
                }
                if (r > 1.3) dot(ctx, ...p, r, c); else { ctx.fillStyle = c; ctx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }
              }
            }
            if (shown === total && !whole) for (let k = 1; k < route.length; k++) { const [a, b] = [at(route[k - 1]), at(route[k])]; if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 <= step2) segment(ctx, ...put(a[0], a[1], flips[0]), ...put(b[0], b[1], flips[0]), INK.white, clamp(s * 0.2, 1.4, 3.5)); }
            if (!whole) { segment(ctx, ox, oy, ox + R * s, oy, INK.faint); segment(ctx, ox, oy, ox + R * s * 0.8, oy - R * s * 0.8, INK.faint); dot(ctx, ...put(1, 1, flips[0]), Math.max(5, r), INK.good, INK.background); }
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
