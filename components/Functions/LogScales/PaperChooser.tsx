'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { bend, onPaper } from '@/lib/functions/paper';
import { INK } from '../shared/palette';
import { Curve, Plot } from '../shared/Plot';
import { FormulaField, Stage, useFormula } from '../shared/ui';

const [LO, HI] = [1, 20];
const PAPERS = {
  plain: { logX: false, logY: false },
  semi: { logX: false, logY: true },
  both: { logX: true, logY: true },
} as const;
type PaperId = keyof typeof PAPERS;
const NAMES: Record<PaperId, string> = { plain: 'ordinary paper', semi: 'paper with a log scale up the side', both: 'log–log paper' };

/** Draw one function on three kinds of graph paper and see which makes it straight. */
export function PaperChooser() {
  const formula = useFormula('3 * 1.5^x');
  const [id, setId] = useState<PaperId>('plain');
  const paper = PAPERS[id];
  const drawn = useMemo(() => onPaper(formula.f, paper, LO, HI), [formula.f, paper]);
  const off = bend(drawn);
  const straight = off < 0.005;
  const straightOn = useMemo(() => (Object.keys(PAPERS) as PaperId[]).filter((p) => bend(onPaper(formula.f, PAPERS[p], LO, HI)) < 0.005), [formula.f]);
  const ys = drawn.map((p) => p[1]);
  const [lo, hi] = ys.length ? [Math.min(...ys), Math.max(...ys)] : [0, 1];
  const pad = Math.max((hi - lo) * 0.06, 0.05 * Math.max(1, Math.abs(hi)) * (hi === lo ? 1 : 0));
  const view = paper.logY ? ([10 ** Math.max(-300, lo - Math.max(pad, 0.02)), 10 ** Math.min(300, hi + Math.max(pad, 0.02))] as const) : ([Math.min(0, lo) - (lo < 0 ? pad : 0), Math.max(hi + pad, lo + 1e-9)] as const);
  const slope = drawn.length > 1 ? (drawn[drawn.length - 1][1] - drawn[0][1]) / (drawn[drawn.length - 1][0] - drawn[0][0]) : NaN;
  const usable = drawn.length >= 3;
  return (
    <DemoFrame>
      <Stage>
        {usable ? (
          <Plot key={id} x={[LO, HI]} y={view} logX={paper.logX} logY={paper.logY} left={62} xLabel="x" label={`${formula.text} drawn on ${NAMES[id]}`}>
            {(s) => <Curve f={formula.f} s={s} width={2.8} />}
          </Plot>
        ) : (
          <p className="px-2 py-16 text-center text-sm opacity-80">A log scale has no place for zero or negative numbers, and this function takes hardly any others here.</p>
        )}
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Graph paper"
          options={[
            { value: 'plain', label: 'Ordinary' },
            { value: 'semi', label: 'Log up the side' },
            { value: 'both', label: 'Log both ways' },
          ]}
          value={id}
          onValueChange={setId}
        />
        <FormulaField formula={formula} label="A function to draw" presets={['3 * 1.5^x', '2x^1.5', '5x + 1', '100/x', '80 * 0.7^x', 'x^2 + 50']} />
        <DemoCallout tone={usable && straight ? 'emerald' : undefined}>
          {!usable
            ? 'Try ordinary paper, or a function with positive values.'
            : straight
              ? id === 'plain'
                ? `A straight line on ordinary paper: adding 1 to x always adds ${show(slope, 4)}.`
                : id === 'semi'
                  ? `Straight, so this is exponential. Adding 1 to x always multiplies y by ${show(10 ** slope, 4)}.`
                  : `Straight on log–log paper, so this is a power law. The slope is the power: ${show(slope, 4)}.`
              : `On ${NAMES[id]} this curve strays from a straight line by ${show(off * 100, 2)}% of its height. ${straightOn.length ? `Try another kind of paper: one of them will make it straight.` : 'None of the three papers makes it straight, so it is not simply a line, an exponential or a power law.'}`}
        </DemoCallout>
        <DemoNote>Drawn for x from {LO} to {HI}. “Straight” here means within half a per cent of the curve’s height.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
