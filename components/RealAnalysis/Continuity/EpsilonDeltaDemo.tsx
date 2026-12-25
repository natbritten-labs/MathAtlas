'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bestDelta, challenge } from '@/lib/real-analysis/duel';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { about, compileInterval } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, cross, disc, graphOf, line, makeFrame, plain, ring, sci, sciDown, ticks, trace } from '../shared/kit';

const PRESETS: Record<string, { a: number; eps: number; L?: number }> = {
  'x^2': { a: 1, eps: 0.5 },
  'x sin(1/x)': { a: 0, eps: 0.3, L: 0 },
  'sin(1/x)': { a: 0, eps: 0.6, L: 0 },
  'sqrt(abs(x))': { a: 0, eps: 0.4 },
  'sign(x)': { a: 0, eps: 0.6 },
  '1/x': { a: 0.4, eps: 0.8 },
  'sin(x)/x': { a: 0, eps: 0.1, L: 1 },
};
const WIDEST = 2;

/** One side names ε, the other answers with δ, and interval arithmetic decides for every x at once. */
export function EpsilonDeltaDemo() {
  const [source, setSource] = useState('x^2');
  const [a, setA] = useState(1);
  const [claim, setClaim] = useState(0);
  const [eps, setEps] = useState(0.5);
  const [d, setD] = useState(0.45);
  const [side, setSide] = useState<'delta' | 'epsilon'>('delta');
  const [won, setWon] = useState(0);
  const f = useMemo(() => formula(source), [source]);
  // a itself is left out of the game, so 0/0 there is no obstacle
  const enclose = useMemo(() => compileInterval(f.expr, { zero: a }), [f, a]);
  const own = useMemo(() => enclose.at(a), [enclose, a]);
  // sign(x − 0.3) at 0.3 is known only to lie between −1 and 1, and then the reader has to name L
  const defined = !!own?.def && own.hi - own.lo < 1e-9 * Math.max(1, Math.abs(own.lo));
  const limit = useMemo(() => (defined ? own! : about(claim)), [defined, own, claim]);
  const L = (limit.lo + limit.hi) / 2;
  const best = useMemo(() => bestDelta({ f: enclose, a, limit }, eps, WIDEST), [enclose, a, limit, eps]);
  const machine = side === 'epsilon';
  const beaten = machine && !best.works;
  const delta = machine ? best.works * 0.98 || Math.min(d, 0.05) : d;
  const verdict = useMemo(() => challenge({ f: enclose, a, limit }, eps, delta), [enclose, a, limit, eps, delta]);
  // the picture closes in as ε shrinks, without giving the answer away exactly
  const scale = 2 ** Math.round(Math.log2((best.works || eps) * 3));
  const half = clamp(Math.max(scale, delta * 1.15), 1e-7, 3);
  const tall = Math.min(4, eps * 2.6);
  const colour = verdict.status === 'holds' ? INK.answer : verdict.status === 'fails' ? INK.fail : INK.point;
  const start = (s: string) => {
    const p = PRESETS[s];
    setSource(s);
    setWon(0);
    if (!p) return;
    setA(p.a);
    setEps(p.eps);
    setClaim(p.L ?? 0);
    setD(p.eps * 0.9);
  };
  const smaller = () => {
    setEps(eps / 2);
    setWon(won + 1);
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.6, 320, 460)}
        label={`Graph of ${source} near ${plain(a)}, with ε = ${sci(eps)} and δ = ${sciDown(delta)}`}
        frame={(w, h) => makeFrame(w, h, [a - half, a + half], [L - tall, L + tall], { ...MARGIN, left: 58, top: 26 })}
        deps={[f, a, L, eps, delta, verdict, half]}
        handles={[
          ...(machine ? [] : [{ id: 'd', label: 'δ, your answer', axis: 'x' as const, x: a + delta, y: L - tall, colour, step: delta / 50, text: `δ = ${sciDown(delta)}`, set: (x: number) => setD(clamp(Math.abs(x - a), 1e-7, WIDEST)) }]),
          { id: 'e', label: 'ε, half the height of the band', axis: 'y', x: a + half, y: L + eps, colour: INK.epsilon, step: eps / 50, text: `ε = ${sci(eps)}`, set: (_, y) => setEps(clamp(Math.abs(y - L), 1e-6, 1.5)) },
          ...(defined ? [] : [{ id: 'L', label: 'L, the value you claim at a', axis: 'y' as const, x: a - half, y: L, colour: INK.point, step: 0.01, set: (_: number, y: number) => setClaim(clamp(Number(y.toPrecision(4)), -50, 50)) }]),
        ]}
        draw={(ctx, g) => {
          const [x0, x1] = [g.x(a - delta), g.x(a + delta)];
          const [y0, y1] = [g.y(L + eps), g.y(L - eps)];
          box(ctx, g.left, y0, g.width, y1 - y0, INK.epsilonSoft);
          axes(ctx, g, ticks(a - half, a + half, g.w < 500 ? 3 : 6), ticks(L - tall, L + tall, 5));
          box(ctx, x0, g.top, x1 - x0, g.height, verdict.status === 'fails' ? 'rgba(251, 113, 133, 0.08)' : 'rgba(56, 189, 248, 0.10)');
          box(ctx, x0, y0, x1 - x0, y1 - y0, 'transparent', colour);
          for (const y of [y0, y1]) line(ctx, g.left, y, g.left + g.width, y, INK.epsilon, 1.3);
          for (const x of [x0, x1]) line(ctx, x, g.top, x, g.top + g.height, colour, 1.6);
          trace(ctx, g, graphOf(f.f, g, 3), INK.curve, 2.6, [], 8);
          line(ctx, x0, g.top + g.height, x1, g.top + g.height, colour, 5);
          if (defined) disc(ctx, g.x(a), g.y(L), 5, INK.point);
          else ring(ctx, g.x(a), g.y(L), 5, INK.point);
          if (verdict.status === 'fails') {
            const [x, y] = [g.x(verdict.x), clamp(g.y(verdict.y), g.top + 9, g.top + g.height - 9)];
            line(ctx, x, g.top + g.height, x, y, INK.fail, 1.2, [4, 4]);
            cross(ctx, x, y, 7);
          }
          caption(ctx, 'f(x)', 8, 11);
          caption(ctx, 'x', g.w - 12, g.top + g.height - 9, INK.dim, 'right');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>ε: heights that are allowed</Key>
          <Key colour={INK.answer}>δ: the x that have to obey</Key>
          <Key colour={INK.fail} dot>an x that breaks the rule</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={start} presets={Object.keys(PRESETS)} />
        <OptionGroup aria-label="Your side" options={[{ value: 'delta', label: 'I answer with δ' }, { value: 'epsilon', label: 'I name ε, the machine answers' }]} value={side} onValueChange={setSide} />
        <LabeledSlider label="a, the place in question" displayValue={plain(a)} value={a} min={-3} max={3} step={0.01} onValueChange={(v) => setA(Math.round(v * 100) / 100)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={verdict.status !== 'holds' || eps < 2e-6} onClick={smaller}>{machine ? 'Halve ε' : 'Next round: ε is halved'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={sci(eps)} label="ε" tone="purple" />
          <Stat value={beaten ? 'none found' : sciDown(delta)} label={machine ? 'δ, the machine’s answer' : 'δ, your answer'} tone="blue" />
          <Stat value={won} label="rounds won by δ" />
        </div>
        <DemoCallout>
          {verdict.status === 'holds'
            ? `δ wins this round. Every x closer than δ to ${plain(a)}, not only those on the screen, gives a value within ε of ${plain(Number(L.toPrecision(6)))}${verdict.everywhere ? '' : ', wherever the formula has a value'}. Certain bounds for all of them prove it.${best.fails < best.works * 1.001 && !machine ? ` The largest δ that works is about ${sciDown(best.works)}.` : ''}`
            : verdict.status === 'empty'
              ? `No x close to ${plain(a)} was found where the formula has a value. With nothing near a, there is nothing to play for. Move a.`
            : verdict.status === 'fails'
              ? best.works
                ? `At x = ${plain(Number(verdict.x.toPrecision(6)))} the value is ${plain(Number(verdict.y.toPrecision(4)))}, outside the band. ${machine ? '' : 'Drag δ in.'}`
                : `At x = ${plain(Number(verdict.x.toPrecision(6)))} the value is ${plain(Number(verdict.y.toPrecision(4)))}, outside the band. The machine tried ever smaller δ and found none that works for this ε.${defined ? '' : ' Another value of L may do better.'}`
              : 'No x that breaks the rule was found, but a proof that there is none was not found either. The judge could not tell.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
