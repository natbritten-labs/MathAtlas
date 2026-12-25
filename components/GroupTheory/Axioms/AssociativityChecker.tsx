'use client';

import React, { useMemo, useRef, useState } from 'react';
import { failures, formula, isLatin, larger, middle, rockPaperScissors, units, type Operation } from '@/lib/group-theory/operations';
import type { Mat3 } from '@/lib/group-theory/solids';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, label } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawBall, drawGround, project, ring, type Spot } from '../shared/perspective';

type Kind = 'formula' | 'larger' | 'middle' | 'rps' | 'quaternions' | 'octonions';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'formula', label: 'Your formula' }, { value: 'larger', label: 'Larger of two' }, { value: 'middle', label: 'Halfway' }, { value: 'rps', label: 'Rock, paper, scissors' },
  { value: 'quaternions', label: 'Quaternion units' }, { value: 'octonions', label: 'Octonion units' },
];

/** Every triple a, b, c is a point in a cube. The ones whose brackets matter light up. */
export function AssociativityChecker() {
  const [kind, setKind] = useState<Kind>('octonions');
  const [n, setN] = useState(7);
  const [[p, q, r], setPqr] = useState<[number, number, number]>([1, 6, 0]);
  const op: Operation = useMemo(() => {
    if (kind === 'larger') return larger(n);
    if (kind === 'middle') return middle(n);
    if (kind === 'rps') return rockPaperScissors();
    if (kind === 'quaternions') return units(4);
    if (kind === 'octonions') return units(8);
    return formula(n, p % n, q % n, r % n);
  }, [kind, n, p, q, r]);
  const bad = useMemo(() => failures(op), [op]);
  const N = op.n;
  const [pick, setPick] = useState<number | null>(null);
  const at = pick !== null && pick < N ** 3 ? pick : bad[Math.floor(bad.length * 0.63)] ?? null;
  const turnRef = useRef<Mat3>(TILTED);
  const spots = useRef<{ t: number; s: Spot }[]>([]);
  const f = (a: number, b: number) => op.table[a * N + b];
  const show = (i: number) => <strong><MathText>{op.names[i]}</MathText></strong>;
  const [a, b, c] = at === null ? [0, 0, 0] : [Math.floor(at / N / N), Math.floor(at / N) % N, at % N];
  const total = N ** 3;
  const letters = [['p', 0], ['q', 1], ['r', 2]] as const;

  return (
    <DemoFrame>
      <Space
        label={`A cube of ${total} points, one for each triple. ${bad.length} of them are lit because their brackets matter.`}
        height={420}
        turnRef={turnRef}
        spin={0.2}
        scale={0.3}
        draw={(ctx, view) => {
          drawGround(ctx, view, bad.length ? INK.bad : INK.chosen, 0.15);
          const failing = new Set(bad);
          const half = (N - 1) / 2 || 1;
          const list: { t: number; s: Spot }[] = [];
          for (let t = 0; t < total; t++) {
            const [x, y, z] = [Math.floor(t / N / N), Math.floor(t / N) % N, t % N];
            list.push({ t, s: project(view, [(x - half) / half, (y - half) / half, (half - z) / half]) });
          }
          list.sort((u, v) => u.s.z - v.s.z);
          spots.current = list;
          const size = Math.min(8, (view.scale / N) * 0.85);
          const lead = list.find((e) => e.t === at)?.s;
          for (const { t, s } of list) {
            const fail = failing.has(t);
            const fade = Math.max(0.25, Math.min(1, 0.66 + 0.3 * s.z));
            if (fail) drawBall(ctx, s.x, s.y, Math.max(2, size * s.s), INK.bad, fade);
            else {
              ctx.fillStyle = `rgba(94, 234, 212, ${(0.5 * fade).toFixed(3)})`;
              const w = Math.max(1, size * 0.34) * s.s;
              ctx.fillRect(s.x - w / 2, s.y - w / 2, w, w);
            }
          }
          if (lead) {
            ring(ctx, lead.x, lead.y, Math.max(7, size * 1.7), INK.home, 2.2);
          }
          const corner = [-1.18, -1.18, 1.18] as const;
          for (const [i, name] of ['a', 'b', 'c'].entries()) {
            const end = corner.map((v, k) => (k === i ? -v : v)) as [number, number, number];
            const [u, v] = [project(view, corner), project(view, end)];
            ctx.strokeStyle = INK.axis;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(u.x, u.y);
            ctx.lineTo(v.x, v.y);
            ctx.stroke();
            label(ctx, name, v.x, v.y - 10, INK.text, 'center', 'italic 600 15px ui-serif, Georgia, serif');
          }
        }}
        onTap={(x, y) => {
          let best: number | null = null;
          let reach = 16;
          for (const { t, s } of spots.current) {
            const d = Math.hypot(s.x - x, s.y - y) - 2 * s.z;
            if (d < reach) [best, reach] = [t, d];
          }
          if (best !== null) setPick(best);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Rule for combining" options={KINDS} value={kind} onValueChange={(k) => {
          setKind(k);
          setPick(null);
        }} />
        {kind === 'formula' && (
          <div className="space-y-2">
            <p className="text-sm">
              <em>a</em> · <em>b</em> = <strong>{Math.min(n - 1, p)}</strong><em>a</em> + <strong>{Math.min(n - 1, q)}</strong><em>b</em> + <strong>{Math.min(n - 1, r)}</strong><em>ab</em>, keeping the remainder on dividing by {n}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {letters.map(([l, i]) => <LabeledSlider key={l} label={`Number in front of ${['a', 'b', 'ab'][i]}`} value={Math.min(n - 1, [p, q, r][i])} min={0} max={n - 1} onValueChange={(v) => setPqr((o) => o.map((w, k) => (k === i ? v : w)) as [number, number, number])} />)}
            </div>
          </div>
        )}
        {(kind === 'formula' || kind === 'larger' || kind === 'middle') && <LabeledSlider label="How many numbers" value={n} min={2} max={13} onValueChange={(v) => {
          setN(v);
          setPick(null);
        }} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(total)} label="triples, all tested" />
          <DemoStat value={count(bad.length)} label="where brackets matter" alarming={bad.length > 0} />
          <DemoStat value={isLatin(op) ? 'yes' : 'no'} label="each row and column has everything once" />
        </div>
        <DemoCallout>
          {at !== null && (
            <span className="mb-1 block">
              ({show(a)} · {show(b)}) · {show(c)} = {show(f(a, b))} · {show(c)} = {show(f(f(a, b), c))}, and {show(a)} · ({show(b)} · {show(c)}) = {show(a)} · {show(f(b, c))} = {show(f(a, f(b, c)))}.
            </span>
          )}
          {bad.length === 0 ? <>No triple is lit. This rule is associative, so brackets can be left out.</> : kind === 'octonions' ? <>The octonion units have an identity, inverses, and rows and columns without repeats. Only the brackets fail. A table can look right and still not be a group.</> : <>Tap a point to see the two ways of working it out.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
