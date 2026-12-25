'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ruleFromRoots, runRule, type Complex } from '@/lib/combinatorics/recurrence';
import { DemoCallout, INK, Stage, Words, clamp } from '../shared/kit';

const REACH = 2.1;
const TERMS = 48;
const PHI = (1 + Math.sqrt(5)) / 2;
const EXAMPLES: { name: string; roots: [Complex, Complex] }[] = [
  { name: 'Fibonacci', roots: [[PHI, 0], [1 - PHI, 0]] },
  { name: 'Going round in six steps', roots: [[0.5, Math.sqrt(3) / 2], [0.5, -Math.sqrt(3) / 2]] },
  { name: 'Dying swing', roots: [[0.86, 0.34], [0.86, -0.34]] },
  { name: 'Back and forth', roots: [[-1.04, 0], [0.7, 0]] },
  { name: 'Powers of 2, less 1', roots: [[2, 0], [1, 0]] },
];
const minus = (v: number, digits = 3) => {
  const t = Number(v.toFixed(digits));
  return String(t === 0 ? 0 : t).replace('-', '−');
};

/** The two roots behind a recurrence of order two. Drag them, and the rule and its sequence follow. */
export function RecurrenceRoots() {
  const [roots, setRoots] = useState<[Complex, Complex]>([[0.93, 0.4], [0.93, -0.4]]);
  const [first, setFirst] = useState(1);
  const plane = useRef({ x: 0, y: 0, k: 1 });
  const rule = useMemo(() => ruleFromRoots(roots), [roots]);
  const a = useMemo(() => runRule(rule, [0, first], TERMS), [rule, first]);
  const paired = roots[0][1] !== 0;
  const big = Math.max(...roots.map(([x, y]) => Math.hypot(x, y)));
  const small = Math.min(...roots.map(([x, y]) => Math.hypot(x, y)));
  const move = (i: 0 | 1, x: number, y: number) => {
    let [px, py] = [clamp(x, -REACH, REACH), clamp(y, -REACH, REACH)];
    if (Math.abs(py) < 0.07) py = 0;
    if (Math.hypot(px, py) > REACH) [px, py] = [px, py].map((v) => (v * REACH) / Math.hypot(px, py)) as [number, number];
    const me: Complex = [px, py];
    // Off the axis roots come in mirror pairs; on it each is free.
    const other: Complex = py !== 0 ? [px, -py] : roots[1 - i][1] !== 0 ? [px, 0] : roots[1 - i];
    setRoots(i ? [other, me] : [me, other]);
  };
  const key = (i: 0 | 1) => (k: string) => {
    const d = ({ ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] } as Record<string, [number, number]>)[k];
    if (!d) return false;
    move(i, roots[i][0] + d[0], roots[i][1] + d[1]);
    return true;
  };
  const angle = paired ? Math.abs(Math.atan2(roots[0][1], roots[0][0])) : 0;
  const same = !paired && Math.abs(roots[0][0] - roots[1][0]) < 1e-9;
  const top = Math.max(1e-9, ...a.map(Math.abs));
  const fast = big > 1.12;
  // Large growth is shown by the size of each term, on a scale that squeezes powers.
  const squash = (v: number) => (fast ? Math.sign(v) * Math.log1p(Math.abs(v)) / Math.log1p(top) : v / top);
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[2fr_3fr]">
        <Stage<{ i: 0 | 1 }>
          height={(w) => Math.min(w, 400)}
          label={`Two roots at ${roots.map(([x, y]) => `${minus(x, 2)}, ${minus(y, 2)}`).join(' and ')}`}
          drag={{
            start: (x, y) => {
              const p = plane.current;
              const at = [(x - p.x) / p.k, (p.y - y) / p.k];
              const d = roots.map(([rx, ry]) => Math.hypot(rx - at[0], ry - at[1]));
              const i = d[0] <= d[1] ? 0 : 1;
              if (d[i] * p.k > 60) return null;
              return { i };
            },
            move: (x, y, s) => move(s.i, (x - plane.current.x) / plane.current.k, (plane.current.y - y) / plane.current.k),
          }}
        >
          {(w, h) => {
            const k = (Math.min(w, h) / 2 - 8) / REACH;
            const [cx, cy] = [w / 2, h / 2];
            plane.current = { x: cx, y: cy, k };
            // Powers of the first root spiral in or out.
            const spiral: string[] = [];
            let [px, py] = [1, 0];
            for (let n = 0; n < 40 && Math.hypot(px, py) < REACH * 1.6; n++) {
              spiral.push(`${cx + px * k},${cy - py * k}`);
              [px, py] = [px * roots[0][0] - py * roots[0][1], px * roots[0][1] + py * roots[0][0]];
            }
            return (
              <>
                <line x1={0} y1={cy} x2={w} y2={cy} stroke={INK.axis} />
                <line x1={cx} y1={0} x2={cx} y2={h} stroke={INK.grid} />
                <circle cx={cx} cy={cy} r={k} fill={INK.goodSoft} fillOpacity={0.3} stroke={INK.good} strokeDasharray="6 5" />
                <Words x={cx + 6} y={cy - k - 10} anchor="start" size={11} colour={INK.good}>distance 1</Words>
                <polyline points={spiral.join(' ')} fill="none" stroke={INK.other} strokeWidth={1.2} opacity={0.6} />
                {spiral.map((p, i) => <circle key={i} cx={p.split(',')[0]} cy={p.split(',')[1]} r={2.6} fill={INK.other} />)}
                {roots.map(([x, y], i) => (
                  <g key={i} {...handle(`Root ${i + 1} at ${minus(x, 2)}, ${minus(y, 2)}. Arrow keys move it`, key(i as 0 | 1))}>
                    <circle cx={cx + x * k} cy={cy - y * k} r={20} fill="transparent" />
                    <circle cx={cx + x * k + (same ? (i ? 5 : -5) : 0)} cy={cy - y * k} r={10} fill={i ? INK.main : INK.point} stroke={INK.background} strokeWidth={2.5} />
                    <text x={cx + x * k + (same ? (i ? 5 : -5) : 0)} y={cy - y * k + 0.5} fontSize={11} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={INK.background}>{i ? 's' : 'r'}</text>
                  </g>
                ))}
              </>
            );
          }}
        </Stage>
        <Stage height={(w) => (w < 480 ? 250 : 400)} label={`The first ${TERMS} terms: ${a.slice(0, 10).map((v) => minus(v, 2)).join(', ')} and so on`}>
          {(w, h) => {
            const [left, right] = [14, w - 14];
            const mid = a.every((v) => v >= -1e-9) ? h - 32 : h / 2 + 4;
            const depth = mid - 30;
            const X = (n: number) => left + ((right - left) * n) / TERMS;
            const Y = (v: number) => mid - squash(v) * Math.min(depth, h - mid < 40 ? depth : h - mid - 22);
            return (
              <>
                <Words x={10} y={13} anchor="start" size={11} colour={INK.dim}>{`a(n)${fast ? ', on a squeezed scale' : ''}`}</Words>
                <line x1={left} y1={mid} x2={right} y2={mid} stroke={INK.axis} />
                <polyline points={a.map((v, n) => `${X(n)},${Y(v)}`).join(' ')} fill="none" stroke={INK.main} strokeWidth={1.2} opacity={0.5} />
                {a.map((v, n) => (
                  <g key={n}>
                    <line x1={X(n)} y1={mid} x2={X(n)} y2={Y(v)} stroke={INK.main} strokeWidth={2} opacity={0.6} />
                    <circle cx={X(n)} cy={Y(v)} r={3.4} fill={INK.main} />
                  </g>
                ))}
                {[0, 12, 24, 36, 48].map((n) => <Words key={n} x={clamp(X(n), 12, w - 12)} y={h - 10} size={11} colour={INK.dim}>{String(n)}</Words>)}
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => <ActionButton key={e.name} onClick={() => setRoots(e.roots)}>{e.name}</ActionButton>)}
        </div>
        <LabeledSlider label="Second term a(1)" min={-3} max={3} value={first} displayValue={minus(first)} onValueChange={setFirst} />
        <p className="overflow-x-auto whitespace-nowrap font-mono text-sm">
          a(n) = {minus(rule[0])} a(n − 1) {rule[1] < 0 ? '−' : '+'} {minus(Math.abs(rule[1]))} a(n − 2)
        </p>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={big.toFixed(3)} label="distance of the larger root from 0" />
          <DemoStat value={paired ? `${((2 * Math.PI) / angle).toFixed(2)} steps` : same ? 'one value' : 'no turning'} label={paired ? 'for one swing' : same ? 'for both roots' : 'both roots on the axis'} tone="cyan" />
        </div>
        <DemoCallout>
          {first === 0
            ? 'Starting from 0 and 0 the rule can only give 0. Change the second term.'
            : same
              ? big === 0
                ? 'Both roots are at 0, and the sequence stops after two terms.'
                : 'The two roots have met. Now a(n) is n times a power of the root: a double root brings in a factor n.'
              : paired
                ? `A mirror pair makes the sequence swing. Each step turns by ${((angle * 180) / Math.PI).toFixed(1)}° and multiplies the size of the swing by ${big.toFixed(3)}, so it ${Math.abs(big - 1) < 0.004 ? 'neither grows nor dies' : big > 1 ? 'grows' : 'dies away'}.`
                : small === big
                  ? 'The two roots are equally far from 0 on opposite sides, so every second term vanishes.'
                  : `a(n) is a mix of the nth powers of the two roots. The one at ${minus(Math.abs(roots[0][0]) > Math.abs(roots[1][0]) ? roots[0][0] : roots[1][0], 3)} is further from 0, so in the end it alone decides: each term is about that many times the one before.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** A handle that is only moved, by dragging or with the arrow keys. */
const handle = (label: string, onKey: (key: string) => boolean) => ({
  role: 'button',
  tabIndex: 0,
  'aria-label': label,
  'data-keyboard-scope': '',
  className: 'cursor-grab focus-visible:outline-2 focus-visible:outline-yellow-300',
  onKeyDown: (e: React.KeyboardEvent) => {
    if (onKey(e.key)) e.preventDefault();
  },
});
