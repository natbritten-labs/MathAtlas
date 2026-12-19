'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { halvingSteps } from '@/lib/functions/inverse';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { FormulaField, NumberBox, Stage, useFormula } from '../shared/ui';

const EXAMPLES = [
  { src: 'x^3', y: 2, lo: 0, hi: 2 },
  { src: '10^x', y: 2, lo: 0, hi: 1 },
  { src: 'x^x', y: 5, lo: 1, hi: 3 },
  { src: 'cos(x) - x', y: 0, lo: 0, hi: 1 },
];

/** Solve f(x) = y with no algebra at all: keep the half that must contain the answer. */
export function SolveByHalving() {
  const formula = useFormula(EXAMPLES[0].src);
  const [{ y, lo, hi }, set] = useState(EXAMPLES[0] as { y: number; lo: number; hi: number });
  const [steps, setSteps] = useState(3);
  const f = formula.f;
  const [a, b] = [f(lo), f(hi)];
  const ready = hi > lo && Number.isFinite(a) && Number.isFinite(b) && (a - y) * (b - y) <= 0 && a !== b;
  const trail = useMemo(() => (ready ? halvingSteps(f, y, lo, hi, steps) : []), [ready, f, y, lo, hi, steps]);
  const broken = trail.some((t) => !Number.isFinite(t.value));
  const good = ready && !broken;
  const last = trail[trail.length - 1];
  const view = useMemo(() => {
    const [l, h] = hi > lo ? [lo, hi] : [hi - 0.5, lo + 0.5];
    const ys = [y];
    for (let i = 0; i <= 60; i++) {
      const v = f(l + ((h - l) * i) / 60);
      if (Number.isFinite(v) && Math.abs(v) < 1e6) ys.push(v);
    }
    const [mn, mx] = [Math.min(...ys), Math.max(...ys)];
    const pad = (mx - mn) * 0.12 || 1;
    return { x: [l - (h - l) * 0.05, h + (h - l) * 0.05] as const, y: [mn - pad, mx + pad] as const };
  }, [f, y, lo, hi]);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={view.x} y={view.y} left={48} label={`Solving ${formula.text} = ${show(y)} by halving`}>
          {(s) => (
            <>
              {good && <rect x={s.x(last.lo)} width={Math.max(1.5, s.x(last.hi) - s.x(last.lo))} y={s.box.top} height={s.box.bottom - s.box.top} fill={INK.input} opacity={0.22} />}
              <Curve f={f} s={s} width={2.6} />
              <Rule s={s} y={y} colour={INK.output} />
              {good && <Dots points={[[last.mid, last.value]]} s={s} colour={INK.input} r={6} />}
            </>
          )}
        </Plot>
        {good && (
          <ol className="mt-2 max-h-44 space-y-0.5 overflow-y-auto px-1 font-mono text-xs" tabIndex={0} aria-label="Guesses so far">
            {trail.map((t, i) => (
              <li key={i}>
                f(<span style={{ color: INK.input }}>{show(t.mid, 8)}</span>) = {show(t.value, 6)}{' '}
                <span className="opacity-70">{t.value === y ? 'exactly right' : t.value < y ? 'too small' : 'too big'}</span>
              </li>
            ))}
          </ol>
        )}
      </Stage>
      <DemoControls>
        <FormulaField formula={formula} label="Solve f(x) = y, where f is" />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <ActionButton
              key={e.src}
              onClick={() => {
                formula.setSrc(e.src);
                set(e);
              }}
            >
              <span className="font-mono">
                {e.src} = {e.y}
              </span>
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <NumberBox label="y, the target" value={y} min={-1000} max={1000} onChange={(v) => set({ y: v, lo, hi })} />
          <NumberBox label="Search from" value={lo} min={-100} max={100} onChange={(v) => set({ y, lo: v, hi })} />
          <NumberBox label="to" value={hi} min={-100} max={100} onChange={(v) => set({ y, lo, hi: v })} />
        </div>
        <LabeledSlider label="Guesses" value={steps} min={1} max={30} displayValue={steps} onValueChange={setSteps} />
        <DemoCallout tone={good ? undefined : 'rose'}>
          {good
            ? `After ${steps === 1 ? 'one guess' : `${steps} guesses`} the answer is pinned between ${show(Math.min(last.mid, last.value < y === b > a ? last.hi : last.lo), 9)} and ${show(Math.max(last.mid, last.value < y === b > a ? last.hi : last.lo), 9)}, a gap of ${show((hi - lo) / 2 ** steps, 2)}. Every guess halves the gap, so ten of them cut it about a thousandfold.`
            : !(hi > lo)
              ? 'The search has to start to the left of where it ends.'
              : broken || !Number.isFinite(a) || !Number.isFinite(b)
                ? 'The formula has no value at one of the points this search needs. Choose a stretch without gaps.'
                : `At the two ends f gives ${show(a)} and ${show(b)}, which are on the same side of ${show(y)}. Choose ends with the target between their values.`}
        </DemoCallout>
        <DemoNote>This works when the graph has no breaks between the two ends. Across a pole or a jump it can close in on a place where there is no solution.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
