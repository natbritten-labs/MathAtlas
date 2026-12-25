'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { tailJudge } from '@/lib/real-analysis/duel';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { INK, Key, Legend, MARGIN, Stage, TypeBox, Stat, DemoCallout, axes, box, clamp, count, cross, dots, line, makeFrame, plain, powerTick, spanOf, ticks } from '../shared/kit';

const EXAMPLES = ['(-1)^n/n', '(2n+1)/(n+3)', 'sin(n)/sqrt(n)', '(1+1/n)^n', '(-1)^n', 'ln(n)/n'];
const START: Record<string, number> = { '(-1)^n/n': 0, '(2n+1)/(n+3)': 2, 'sin(n)/sqrt(n)': 0, '(1+1/n)^n': 2.718281828, '(-1)^n': 1, 'ln(n)/n': 0 };
const LAST = 100000;
const TOP = 5;

/** The opponent names ε; the reader answers with N; the judge checks every later term. */
export function EpsilonNDefinition() {
  const [source, setSource] = useState('(-1)^n/n');
  const [L, setL] = useState(0);
  const [e, setE] = useState(-0.6);
  const [at, setAt] = useState(0.3);
  const [won, setWon] = useState(0);
  const eps = 10 ** e;
  const N = Math.max(1, Math.round(10 ** at));
  const { values, judge, span } = useMemo(() => {
    const f = formula(source, 'n');
    const values = Float64Array.from({ length: LAST }, (_, k) => f.f(k + 1));
    return { values, judge: tailJudge(f.expr, f.f).judge, span: spanOf(values.slice(0, 5000), 0.12, 20) };
  }, [source]);
  const verdict = useMemo(() => judge(N, L, eps), [judge, N, L, eps]);
  // look closer once the band is thin
  const tall = Math.min(span[1] - span[0], eps * 24);
  const middle = clamp(L, span[0], span[1]);
  const range: [number, number] = tall < (span[1] - span[0]) * 0.99 ? [middle - tall / 2, middle + tall / 2] : [Math.min(span[0], L - eps), Math.max(span[1], L + eps)];
  const pick = (s: string) => {
    setSource(s);
    const far = formula(s, 'n').f(1e6);
    setL(START[s] ?? (Math.abs(far) < 1e6 ? Math.round(far * 1e6) / 1e6 : 0));
    setAt(0.3);
    setE(-0.6);
    setWon(0);
  };
  const colour = verdict.status === 'holds' ? INK.answer : verdict.status === 'fails' ? INK.fail : INK.point;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.55, 300, 420)}
        label={`Terms of ${source} with a band of half-width ${eps.toPrecision(2)} around ${L}`}
        frame={(w, h) => makeFrame(w, h, [0, TOP], range, { ...MARGIN, left: 52, top: 26 })}
        deps={[values, L, eps, N, verdict, range[0], range[1]]}
        handles={[
          { id: 'N', label: 'N, the first term that has to be inside the band', axis: 'x', x: at, y: range[0], colour, step: 0.03, text: `N = ${N}`, set: (x) => setAt(clamp(x, 0, 4)) },
          { id: 'L', label: 'L, the limit you claim', axis: 'y', x: TOP, y: L, colour: INK.point, step: tall / 200, set: (_, y) => setL(Number(clamp(y, -1e6, 1e6).toPrecision(6))) },
        ]}
        draw={(ctx, f) => {
          const powers = [0, 1, 2, 3, 4, 5];
          box(ctx, f.left, f.y(L + eps), f.width, f.y(L - eps) - f.y(L + eps), INK.epsilonSoft);
          axes(ctx, f, powers, ticks(range[0], range[1], 5), powerTick);
          const x = f.x(Math.log10(N));
          box(ctx, x, f.top, f.left + f.width - x, f.height, 'rgba(56, 189, 248, 0.07)');
          line(ctx, f.left, f.y(L + eps), f.left + f.width, f.y(L + eps), INK.epsilon, 1.2);
          line(ctx, f.left, f.y(L - eps), f.left + f.width, f.y(L - eps), INK.epsilon, 1.2);
          line(ctx, f.left, f.y(L), f.left + f.width, f.y(L), INK.point, 1.5, [5, 4]);
          dots(ctx, f, values, Math.log10, (n, v) => (n < N ? 'rgba(52, 211, 153, 0.45)' : Math.abs(v - L) < eps ? INK.curve : INK.fail));
          line(ctx, x, f.top, x, f.top + f.height, colour, 2);
          if (verdict.status === 'fails' && verdict.n <= LAST) {
            const [cx, cy] = [f.x(Math.log10(verdict.n)), clamp(f.y(verdict.y), f.top + 8, f.top + f.height - 8)];
            cross(ctx, cx, cy, 8);
          }
          ctx.fillStyle = INK.dim;
          ctx.textAlign = 'left';
          ctx.font = '11px ui-sans-serif, system-ui';
          ctx.fillText('value', 8, 15);
          ctx.textAlign = 'right';
          ctx.fillText('number of the term, n', f.w - 12, 15);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>within ε of L</Key>
          <Key colour={INK.answer}>terms from N on</Key>
          <Key colour={INK.point}>the limit you claim</Key>
          <Key colour={INK.fail} dot>a term that breaks the claim</Key>
        </Legend>
        <TypeBox label={<>a<sub>n</sub> =</>} aria-label="nth term" value={source} check={(s) => tryFormula(s, 'n').error} onChange={pick} presets={EXAMPLES} />
        <LabeledSlider label="ε, the opponent’s demand" displayValue={eps.toPrecision(2)} value={e} min={-3.5} max={0.3} step={0.01} onValueChange={setE} tone="violet" />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={verdict.status !== 'holds' || e <= -3.5} onClick={() => (setE(Math.max(-3.5, e - 0.5)), setWon(won + 1))}>Next ε, about three times smaller</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={count(N)} label="your N (drag it)" tone="blue" />
          <Stat value={plain(L)} label="your L (drag it)" tone="amber" />
          <Stat value={won} label="demands met" />
        </div>
        <DemoCallout>
          {verdict.status === 'holds'
            ? `This N is good enough, and not only for the dots you see: every term from number ${count(N)} on, to infinity, has been proved to lie within ε of L.`
            : verdict.status === 'fails'
              ? `Term ${count(verdict.n)} is ${plain(verdict.y)}, which is not within ε of ${plain(L)}. ${verdict.n > 1000 * N ? 'It took a long way to find it. Perhaps L is wrong.' : 'Drag N further out, or move L.'}`
              : verdict.status === 'hole'
                ? `Term ${count(verdict.n)} has no value, so this is not a sequence from number ${count(N)} on.`
              : `No term that breaks the claim was found, but the judge could not prove it for all the later terms either.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
