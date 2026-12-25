'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { changeTable } from '@/lib/combinatorics/change';
import { factorial, full } from '@/lib/combinatorics/exact';
import { partitionCount } from '@/lib/combinatorics/partitions';
import { aroundCircle, type Complex } from '@/lib/combinatorics/recurrence';
import { DemoCallout, INK, Stage, Words, clamp, tint, useSimLoop, useStill } from '../shared/kit';

const times = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
const inverse = ([x, y]: Complex): Complex => {
  const m = x * x + y * y || 1e-300;
  return [x / m, -y / m];
};
const power = (z: Complex, k: number): Complex => {
  let r: Complex = [1, 0];
  for (let i = 0; i < k; i++) r = times(r, z);
  return r;
};
const oneOver = (z: Complex, ks: readonly number[]): Complex => {
  let r: Complex = [1, 0];
  for (const k of ks) {
    const [a, b] = power(z, k);
    r = times(r, inverse([1 - a, -b]));
  }
  return r;
};

type Name = 'fibonacci' | 'change' | 'exp' | 'partitions';
interface Choice {
  label: string;
  text: string;
  f: (z: Complex) => Complex;
  /** The n-th coefficient. */
  exact: (n: number) => { value: number; text: string };
  poles: Complex[];
  /** The largest radius on offer. */
  far: number;
  about: string;
}
const onUnitCircle = (ks: readonly number[]): Complex[] => {
  const seen = new Map<string, Complex>();
  for (const k of ks) for (let j = 0; j < k; j++) {
    const p: Complex = [Math.cos((2 * Math.PI * j) / k), Math.sin((2 * Math.PI * j) / k)];
    seen.set(p.map((v) => v.toFixed(6)).join(), p);
  }
  return [...seen.values()];
};
const whole = (v: bigint) => ({ value: Number(v), text: full(v) });
const FIB = Array.from({ length: 40 }, (_, i) => i).reduce<number[]>((a, i) => [...a, i < 2 ? 1 : a[i - 1] + a[i - 2]], []);
const CHANGE = changeTable([1, 2, 5], 30)[3];
const CHOICES: Record<Name, Choice> = {
  fibonacci: { label: 'Strips of 1s and 2s', text: '1/(1 − z − z²)', f: ([x, y]) => inverse([1 - x - (x * x - y * y), -y - 2 * x * y]), exact: (n) => whole(BigInt(FIB[n])), poles: [[(Math.sqrt(5) - 1) / 2, 0], [-(Math.sqrt(5) + 1) / 2, 0]], far: 2, about: 'the coverings of a strip' },
  change: { label: 'Coins 1, 2, 5', text: '1/((1 − z)(1 − z²)(1 − z⁵))', f: (z) => oneOver(z, [1, 2, 5]), exact: (n) => whole(CHANGE[n]), poles: onUnitCircle([1, 2, 5]), far: 1.6, about: 'the ways to pay' },
  exp: { label: 'e to the z', text: 'e^{z}', f: ([x, y]) => [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)], exact: (n) => ({ value: 1 / Number(factorial(n)), text: n < 2 ? '1' : `1/${full(factorial(n))}` }), poles: [], far: 14, about: 'one over n factorial' },
  partitions: { label: 'Partitions', text: '1/((1 − z)(1 − z²)(1 − z³) …)', f: (z) => oneOver(z, Array.from({ length: 30 }, (_, i) => i + 1)), exact: (n) => whole(partitionCount(n)), poles: onUnitCircle([1, 2, 3, 4, 5]), far: 0.93, about: 'the partitions of n' },
};
const number = (v: number): string => (Math.abs(v) < 5e-4 ? (v === 0 || Math.abs(v) < 1e-12 ? '0' : v.toExponential(2).replace('e', ' × 10^{').replace('-', '−').concat('}').replace('+', '')) : (Math.abs(v) >= 1e6 ? Math.round(v).toLocaleString('en-US') : Number(v.toFixed(3)).toLocaleString('en-US')).replace('-', '−'));

/** One coefficient of a function, found by walking round a circle and averaging. */
export function CauchyCircle() {
  const [name, setName] = useState<Name>('fibonacci');
  const [n, setN] = useState(4);
  const [radius, setRadius] = useState(0.55);
  const [turn, setTurn] = useState(0.13);
  const [walking, setWalking] = useState(true);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const c = CHOICES[name];
  const { loop, mean } = useMemo(() => aroundCircle(c.f, n, radius), [c, n, radius]);
  const exact = c.exact(n);
  const inside = c.poles.filter(([x, y]) => Math.hypot(x, y) < radius);
  // Too close to a pole the average needs more points than are taken here.
  const grazing = c.poles.some(([x, y]) => Math.abs(Math.hypot(x, y) - radius) < 0.012);
  // On a tiny circle the values are so large that sixteen digits cannot balance them any more.
  const lost = useMemo(() => 1e-15 * loop.reduce((m, [x, y]) => Math.max(m, Math.hypot(x, y)), 0) > 2e-4 * exact.value, [loop, exact.value]);
  useSimLoop((dt) => setTurn((t) => (t + dt / 7) % 1), walking && !still, box);
  const plane = useRef({ x: 0, y: 0, k: 1 });
  const far = c.far;
  const reach = name === 'exp' ? 15 : 2.1;
  const at = Math.floor(turn * loop.length) % loop.length;
  const sizes = useMemo(() => {
    // Fit the loop, but not a spike right next to a pole.
    const m = loop.map(([x, y]) => Math.hypot(x, y)).sort((a, b) => a - b);
    return Math.max(m[Math.floor(m.length * 0.985)] * 1.12, Math.hypot(...mean) * 1.6, 1e-300);
  }, [loop, mean]);
  const choose = (v: Name) => {
    setName(v);
    setRadius({ fibonacci: 0.55, change: 0.8, exp: 6, partitions: 0.7 }[v]);
    setN({ fibonacci: 4, change: 12, exp: 8, partitions: 14 }[v]);
  };
  const setFrom = (x: number, y: number) => {
    const p = plane.current;
    const [zx, zy] = [(x - p.x) / p.k, (p.y - y) / p.k];
    setRadius(clamp(Math.hypot(zx, zy), far / 40, far));
    setTurn((Math.atan2(zy, zx) / (2 * Math.PI) + 1) % 1);
  };
  return (
    <DemoFrame>
      <div ref={box} className="grid md:grid-cols-2">
        <Stage<true>
          height={(w) => Math.min(w, 400)}
          label={`A circle of radius ${radius.toFixed(2)} round 0, with ${inside.length} of ${c.poles.length} marked singular points inside. Arrow keys change the radius and turn the pointer.`}
          drag={{ start: (x, y) => (setWalking(false), setFrom(x, y), true), move: setFrom }}
          onKeyDown={(e) => {
            const d = ({ ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] } as Record<string, [number, number]>)[e.key];
            if (!d) return;
            e.preventDefault();
            setRadius(clamp(radius + (d[0] * far) / 40, far / 40, far));
            setTurn((turn + d[1] / 48 + 1) % 1);
          }}
        >
          {(w, h) => {
            const k = (Math.min(w, h) / 2 - 6) / reach;
            const [cx, cy] = [w / 2, h / 2];
            plane.current = { x: cx, y: cy, k };
            const a = 2 * Math.PI * turn;
            return (
              <>
                <line x1={0} y1={cy} x2={w} y2={cy} stroke={INK.grid} />
                <line x1={cx} y1={0} x2={cx} y2={h} stroke={INK.grid} />
                {name === 'partitions' && <circle cx={cx} cy={cy} r={k} fill="none" stroke={INK.warn} strokeDasharray="2 5" strokeWidth={2} />}
                <circle cx={cx} cy={cy} r={radius * k} fill={INK.otherSoft} fillOpacity={0.3} stroke={INK.other} strokeWidth={3} />
                {c.poles.map(([x, y], i) => <path key={i} d={`M${cx + x * k - 5},${cy - y * k - 5}l10,10m0,-10l-10,10`} stroke={INK.warn} strokeWidth={2.6} />)}
                <circle cx={cx} cy={cy} r={3} fill={INK.exact} />
                <circle cx={cx + radius * k * Math.cos(a)} cy={cy - radius * k * Math.sin(a)} r={9} fill={INK.point} stroke={INK.background} strokeWidth={2} />
                <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>z walks round a circle</Words>
                <Words x={w - 10} y={h - 12} anchor="end" size={12} colour={INK.other}>{`radius ${radius.toFixed(2)}`}</Words>
              </>
            );
          }}
        </Stage>
        <Stage height={(w) => Math.min(w, 400)} label={`The values of f(z) divided by z to the ${n} round the circle. Their average is ${number(mean[0])}.`}>
          {(w, h) => {
            const k = (Math.min(w, h) / 2 - 22) / sizes;
            const [cx, cy] = [w / 2, h / 2 + 4];
            const put = ([x, y]: readonly [number, number]) => [clamp(cx + x * k, -3000, 3000), clamp(cy - y * k, -3000, 3000)];
            const parts = 6;
            const each = loop.length / parts;
            const [px, py] = put(loop[at]);
            const [mx, my] = put(mean);
            return (
              <>
                <line x1={0} y1={cy} x2={w} y2={cy} stroke={INK.grid} />
                <line x1={cx} y1={0} x2={cx} y2={h} stroke={INK.grid} />
                {Array.from({ length: parts }, (_, s) => (
                  <polyline key={s} points={loop.slice(s * each, (s + 1) * each + 1).concat(s === parts - 1 ? [loop[0]] : []).map((p) => put(p).map((v) => v.toFixed(1)).join()).join(' ')} fill="none" stroke={tint(s % 2 ? 1 : 7)} strokeWidth={1.4} opacity={0.75} />
                ))}
                <line x1={cx} y1={cy} x2={px} y2={py} stroke={INK.point} strokeWidth={1.4} />
                <circle cx={px} cy={py} r={6} fill={INK.point} stroke={INK.background} strokeWidth={2} />
                <circle cx={mx} cy={my} r={8} fill={INK.good} stroke={INK.background} strokeWidth={2} />
                <Words x={mx} y={my + (my > h - 40 ? -18 : 18)} size={12} bold colour={INK.good}>average</Words>
                <Words x={10} y={14} anchor="start" size={11} colour={INK.dim}>{`f(z)/z^{${n}} on the way round`}</Words>
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" value={name} onValueChange={choose} options={(Object.keys(CHOICES) as Name[]).map((v) => ({ value: v, label: CHOICES[v].label }))} />
        <LabeledSlider label="Which coefficient n" min={0} max={24} value={n} onValueChange={setN} />
        <LabeledSlider label="Radius of the circle" min={far / 40} max={far} step={far / 200} value={radius} displayValue={radius.toFixed(2)} onValueChange={setRadius} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (still ? setTurn((turn + 1 / 16) % 1) : setWalking(!walking))}>{walking && !still ? 'Stop walking' : 'Walk round'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={grazing ? 'too close to a cross' : lost ? 'lost in rounding' : number(mean[0])} label="average round the circle" tone={grazing || lost ? 'rose' : 'teal'} />
          <DemoStat value={exact.text} label={`the exact coefficient of z^{${n}}: ${c.about}`} />
        </div>
        <DemoCallout>
          {grazing
            ? 'The circle runs almost through a cross, where the function is infinite. Move it in or out.'
            : lost
              ? `The circle is so small that dividing by z^{${n}} gives gigantic values. They should cancel to ${exact.text}, but a computer that keeps sixteen digits cannot do it. Widen the circle.`
            : inside.length === 0
              ? `f(z) = ${c.text}. ${n === 0 ? 'At n = 0 nothing is divided out, and the values average' : 'The values swing round and round, but they balance at'} ${exact.text}. Any circle will do that has no cross inside. ${name === 'exp' && n > 0 ? `With radius near ${n} the loop is as calm as it gets.` : 'Change the radius and the loop changes, while the average stays.'}`
              : inside.length === c.poles.length
                ? 'All the crosses are inside now, and nothing is left: the average is 0. The coefficient was the sum of what each cross contributes, with the sign turned round.'
                : `One cross has been swallowed, and the average is no longer ${exact.text}. What went missing, ${number(exact.value - mean[0])}, is the share of the cross at ${number(inside[0][0])}. ${Math.abs(exact.value - mean[0]) > 0.9 * Math.abs(exact.value) ? 'It is nearly everything, and that is why the nearest cross rules the growth.' : 'For larger n it becomes nearly everything, and that is why the nearest cross rules the growth.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
