'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { countByTraces, countPoints } from '@/lib/algebraic-topology/traces';
import { Callout, disc, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, plural, signed, SMALL, Stage, sup } from '../shared/kit';

const PRIMES = [5, 7, 11, 13];
/** Points on a cubic over finite fields. One count predicts all the others, as if a map of a torus were at work. */
export function CountingPointsDemo() {
  const [p, setP] = useState(7);
  const [a, setA] = useState(2);
  const [b, setB] = useState(1);
  const [A, B] = [a % p, b % p];
  const smooth = (4 * A ** 3 + 27 * B ** 2) % p !== 0;
  const most = p === 5 ? 5 : p === 7 ? 4 : 3;
  const rows = useMemo(() => {
    const first = countPoints(p, 1, A, B);
    return Array.from({ length: most }, (_, i) => ({ k: i + 1, q: p ** (i + 1), counted: countPoints(p, i + 1, A, B), told: countByTraces(p, i + 1, first) }));
  }, [p, A, B, most]);
  const trace = p + 1 - rows[0].counted;
  const agree = rows.every((r) => r.counted === r.told);
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`y² = x³ + ${A}x + ${B}, counting round a clock of ${p} hours`}>
          <Stage
            label={`${rows[0].counted - 1} points in a square of ${p} by ${p}, and one at infinity`}
            height={(w) => Math.min(380, Math.max(290, w * 0.92))}
            draw={(ctx, w, h) => {
              const k = Math.min((w - 50) / p, (h - 56) / p);
              const [X, Y] = [(w - k * p) / 2 + 8, 30];
              for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) {
                const on = (y * y - x ** 3 - A * x - B) % p === 0;
                ctx.fillStyle = (x + y) % 2 ? '#17152a' : '#1d1a33';
                ctx.fillRect(X + x * k, Y + (p - 1 - y) * k, k, k);
                if (on) disc(ctx, X + (x + 0.5) * k, Y + (p - 0.5 - y) * k, k * 0.32, INK.loop);
              }
              line(ctx, X, Y + ((p - 1) / 2) * k, X + p * k, Y + ((p - 1) / 2) * k, 'rgba(148, 163, 184, 0.4)', 1, [4, 4]);
              for (let x = 0; x < p; x++) {
                label(ctx, String(x), X + (x + 0.5) * k, Y + p * k + 12, INK.dim, 'center', SMALL);
                label(ctx, String(x), X - 10, Y + (p - 0.5 - x) * k, INK.dim, 'center', SMALL);
              }
              disc(ctx, X + p * k - 6, 14, 5, INK.law);
              label(ctx, 'and the point at infinity', X + p * k - 18, 14, INK.text, 'right', SMALL);
            }}
          />
        </Panel>
        <Panel title="How far each count is from the size of the field plus 1">
          <Stage
            label={rows.map((r) => `${r.q}: ${r.counted}`).join(', ')}
            height={(w) => Math.min(380, Math.max(260, w * 0.92))}
            draw={(ctx, w, h) => {
              const [x0, x1] = [56, w - 20];
              const mid = (x0 + x1) / 2;
              const half = (x1 - x0) / 2;
              rows.forEach((r, i) => {
                const y = 46 + (i + 0.5) * ((h - 76) / rows.length);
                const at = (v: number) => mid + (half * v) / 1.1;
                ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
                ctx.fillRect(at(-1), y - 13, at(1) - at(-1), 26);
                line(ctx, mid, y - 18, mid, y + 18, INK.axis);
                const off = (v: number) => (v - r.q - 1) / (2 * Math.sqrt(r.q));
                line(ctx, mid, y, at(off(r.counted)), y, INK.loop, 5);
                disc(ctx, at(off(r.counted)), y, 7, INK.loop);
                ctx.strokeStyle = INK.law;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(at(off(r.told)), y, 11, 0, 2 * Math.PI);
                ctx.stroke();
                label(ctx, `${p}${r.k > 1 ? sup(r.k) : ''}`, 28, y, INK.text, 'center');
              });
              label(ctx, '−2√q', x0 + (half - half / 1.1), 26, INK.dim, 'center', SMALL);
              label(ctx, 'q + 1', mid, 26, INK.dim, 'center', SMALL);
              label(ctx, '+2√q', x1 - (half - half / 1.1), 26, INK.dim, 'center', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Size of the first field" value={p} onValueChange={setP} options={PRIMES.map((v) => ({ value: v, label: `Clock of ${v}` }))} />
        <div className="grid grid-cols-2 gap-x-6">
          <LabeledSlider label="a" value={A} min={0} max={p - 1} step={1} onValueChange={setA} displayValue={String(A)} />
          <LabeledSlider label="b" value={B} min={0} max={p - 1} step={1} onValueChange={setB} displayValue={String(B)} />
        </div>
        <Legend><Key colour={INK.loop} dot>counted one by one</Key><Key colour={INK.law}>ring: foretold from the first count</Key><Key colour={INK.hollow}>room allowed by Hasse’s theorem</Key></Legend>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead><tr className="text-xs text-muted-foreground"><th className="py-1 pr-3 font-normal">field with</th><th className="py-1 pr-3 font-normal">counted</th><th className="py-1 font-normal">foretold</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.k} className="border-t border-border"><td className="py-1 pr-3">{r.q.toLocaleString('en-US')}</td><td className="py-1 pr-3 text-yellow-300">{r.counted.toLocaleString('en-US')}</td><td className="py-1">{r.k === 1 ? 'given' : r.told.toLocaleString('en-US')}</td></tr>)}</tbody>
          </table>
        </div>
        <DemoStat value={signed(trace)} label={`trace on H₁ = ${p} + 1 − ${rows[0].counted}`} tone="amber" />
        <Callout>{smooth ? (agree ? 'One count over the small field fixes all the others. Raising to the power p behaves like a map of a torus with determinant p, whose fixed points are the points of the curve over the small field.' : 'The counts and the forecast differ, which should not happen.') : 'This curve has a corner or crosses itself, so it is not a torus and the forecast does not apply to it. Move a or b.'}</Callout>
        <DemoNote>The largest field here has {rows[rows.length - 1].q.toLocaleString('en-US')} elements, and every one was tried. For the k-th row the formula is 1 − trace of the k-th power + p<sup>k</sup>, with {plural(most, 'row')} shown. That such a homology exists for every variety over a finite field was André Weil’s dream of 1949. Alexander Grothendieck and his school built it, and Pierre Deligne finished the proof of Weil’s conjectures in 1974.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
