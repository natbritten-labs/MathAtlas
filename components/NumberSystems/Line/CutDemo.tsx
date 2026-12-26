'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { cutBy, foreverSurd, repeatingTail, runLengths } from '@/lib/number-systems/line';
import { BOLD, Callout, clamp, disc, fade, INK, Key, label, Legend, line, Pair, Panel, sgn, SMALL, Stage, tags } from '../shared/kit';

const MOST = 40;
interface Frac { n: number; d: number }
const text = ({ n, d }: Frac) => (d === 0 ? '∞' : d === 1 ? String(n) : `${n}/${d}`);
const value = ({ n, d }: Frac) => (d === 0 ? Infinity : n / d);
/** Every fraction with a small numerator and denominator, placed by p/(p + q) so that the whole half line fits. */
const DOTS = (() => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const out: { n: number; d: number; t: number; rank: number }[] = [];
  for (let s = 2; s <= 44; s++) for (let n = 1; n < s; n++) if (gcd(n, s) === 1) out.push({ n, d: s - n, t: n / s, rank: s });
  return out;
})();
const FOR_ME: { name: string; above: (f: Frac) => boolean }[] = [
  { name: '√2', above: ({ n, d }) => n * n < 2 * d * d },
  { name: 'φ', above: ({ n, d }) => n * n < d * d + n * d },
  { name: 'e', above: ({ n, d }) => n / d < Math.E },
  { name: 'π', above: ({ n, d }) => n / d < Math.PI },
];
const surdText = ({ a, b, D, c }: { a: number; b: number; D: number; c: number }) => {
  const root = `${Math.abs(b) === 1 ? '' : Math.abs(b)}√${D}`;
  const top = a ? `${sgn(a)} ${b < 0 ? '−' : '+'} ${root}` : `${b < 0 ? '−' : ''}${root}`;
  return c === 1 ? top : a ? `(${top})/${c}` : `${top}/${c}`;
};
export function CutDemo() {
  const [word, setWord] = useState('RLLR');
  const { lo, hi, ask } = cutBy(word);
  const tail = useMemo(() => repeatingTail(word), [word]);
  const surd = tail ? foreverSurd(tail.start, tail.period) : null;
  const runs = runLengths(word);
  const say = (up: boolean) => word.length < MOST && setWord(word + (up ? 'R' : 'L'));
  const full = word.length >= MOST;
  const T = (v: number) => (v === Infinity ? 1 : v / (1 + v));
  const [a, b] = [value(lo), value(hi)];
  const wide = b === Infinity ? null : b - a;
  const next = FOR_ME.map((f) => ({ ...f, fits: (() => { let w = ''; while (w.length < word.length) w += f.above(cutBy(w).ask) ? 'R' : 'L'; return w === word; })() }));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="All fractions, cut in two">
          <Stage
            height={() => 270}
            label={`Fractions below ${text(ask)} and above. Decided: ${text(lo)} lies below your number, ${text(hi)} above.`}
            draw={(ctx, w, h) => {
              const X = (t: number) => 12 + t * (w - 24);
              const base = h - 34;
              const Y = (rank: number) => base - 6 - 190 * (2 / rank) ** 0.62;
              ctx.fillStyle = fade(INK.one, 0.07);
              ctx.fillRect(0, 0, X(T(a)), base);
              ctx.fillStyle = fade(INK.two, 0.07);
              ctx.fillRect(X(T(b)), 0, w - X(T(b)), base);
              for (const f of DOTS) {
                const v = f.n / f.d;
                const c = v <= a ? INK.one : v >= b ? INK.two : INK.exact;
                disc(ctx, X(f.t), Y(f.rank), clamp(9 / f.rank ** 0.6, 1.3, 6), fade(c, v > a && v < b ? 1 : 0.85));
              }
              line(ctx, X(0), base, X(1), base, INK.axis, 1.5);
              const put = tags(ctx, w);
              put(text(ask), X(T(value(ask))), clamp(Y(ask.n + ask.d) - 16, 12, base), INK.exact, 'center', BOLD);
              for (const [v, s] of [[0, '0'], [1 / 2, '1'], [2 / 3, '2'], [3 / 4, '3'], [1, '∞'], [1 / 3, '1/2']] as const) put(s, X(v), base + 14, INK.dim, 'center', SMALL);
            }}
          />
        </Panel>
        <Panel title={b === Infinity ? 'The gap still has no upper end' : 'The gap, magnified to fill the picture'}>
          <Stage
            height={() => 270}
            label={`Your number lies between ${text(lo)} and ${text(hi)}.`}
            draw={(ctx, w, h) => {
              const y = h * 0.55;
              const [x0, x1] = [w * 0.16, w * 0.84];
              ctx.fillStyle = fade(INK.one, 0.13);
              ctx.fillRect(0, y - 60, x0, 120);
              ctx.fillStyle = fade(INK.two, 0.13);
              ctx.fillRect(x1, y - 60, w - x1, 120);
              line(ctx, 0, y, x0, y, INK.one, 5);
              line(ctx, x1, y, w, y, INK.two, 5);
              line(ctx, x0, y, x1, y, INK.exact, 1.5, [3, 5]);
              const m = wide === null ? 0.5 : (value(ask) - a) / wide;
              disc(ctx, x0, y, 6, INK.one);
              if (wide !== null) disc(ctx, x1, y, 6, INK.two);
              disc(ctx, x0 + m * (x1 - x0), y, 7, INK.exact);
              const small = Math.max(text(lo).length, text(hi).length, text(ask).length) > 9 ? SMALL : BOLD;
              label(ctx, text(lo), x0, y + 26, INK.one, 'center', small);
              label(ctx, wide === null ? 'no end yet' : text(hi), x1, y + 26, INK.two, 'center', small);
              label(ctx, `${text(ask)} ?`, x0 + m * (x1 - x0), y - 26, INK.exact, 'center', small);
              label(ctx, wide === null ? 'the gap has no width yet' : `width of the gap: ${wide < 1e-4 ? wide.toExponential(1).replace('e-', ' × 10^−') : wide.toPrecision(3)}`, w / 2, 18, INK.dim, 'center', SMALL);
              if (surd) { const at = wide === null ? 0.5 : clamp((surd.value - a) / wide, 0, 1); line(ctx, x0 + at * (x1 - x0), y - 14, x0 + at * (x1 - x0), y + 14, INK.out, 3); }
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.one}>below your number</Key>
        <Key colour={INK.two}>above it</Key>
        <Key colour={INK.exact}>not decided; the largest is asked next</Key>
        {surd ? <Key colour={INK.out}>where your pattern leads</Key> : null}
      </Legend>
      <DemoControls>
        <p className="text-sm font-medium">Think of a positive number. Is it below or above {text(ask)}?</p>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={full} onClick={() => say(false)}>Below {text(ask)}</ActionButton>
          <ActionButton primary disabled={full} onClick={() => say(true)}>Above {text(ask)}</ActionButton>
          <ActionButton disabled={!word} onClick={() => setWord(word.slice(0, -1))}>Take back</ActionButton>
          <ActionButton disabled={!word} onClick={() => setWord('')}>Start again</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Answer for</span>
          {next.map((f) => <ActionButton key={f.name} disabled={full && f.fits} onClick={() => { if (!f.fits) { let w = ''; for (let k = 0; k < 4; k++) w += f.above(cutBy(w).ask) ? 'R' : 'L'; setWord(w); } else setWord(word + (f.above(ask) ? 'R' : 'L')); }}>{f.name}</ActionButton>)}
        </div>
        <Callout>
          {surd ? <><strong>Your answers have fallen into a pattern.</strong> If you go on like this for ever, the number that you are cutting out is x = {surdText(surd)}, about {surd.value.toFixed(6)}. No fraction will ever hit it, and yet every fraction knows on which side of it it lies.</>
            : word.length === 0 ? 'Nothing is decided yet, except that the number is positive. Every answer sends endlessly many fractions to one side.'
              : full ? `After ${MOST} answers the demo stops. Your number would need endlessly many more, and each of them would send endlessly many fractions to their side.`
                : <>After {word.length} {word.length === 1 ? 'answer' : 'answers'}, your number lies between {text(lo)} and {b === Infinity ? 'nothing in particular' : text(hi)}. {b === Infinity ? 'Say “below” once to give it an upper end.' : 'Every fraction outside the gap has been told its side. Repeat a pattern, such as below, above, below, above, and see where it leads.'}</>}
        </Callout>
        <DemoNote>
          If your number is the very fraction asked about, you have reached it and may stop. The fraction asked about is always the simplest one left in the gap: add the tops and add the bottoms of its two ends. The lengths of your runs of equal answers, {runs.length ? runs.join(', ') : 'none so far'}, are the continued fraction of your number. Bigger dots in the first picture are simpler fractions, with p/q placed so that the whole line from 0 to ∞ fits. In the answers for √2 and φ no root is taken: p/q is below √2 when p<sup>2</sup> &lt; 2q<sup>2</sup>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
