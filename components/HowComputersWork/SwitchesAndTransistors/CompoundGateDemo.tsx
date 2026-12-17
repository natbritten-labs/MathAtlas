'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { complementaryStage, compoundCost, evalExpr, exprText, literalsOf, parseExpr, pullDownOf, stageValue, type Inputs } from '@/lib/computers/switches';
import { INK } from '../shared/palette';
import { CmosStageDrawing, stageGeometry, stageText } from './CmosStageDrawing';

/**
 * A switch network from an expression. Type a sum of products; the pull-down network is read off
 * it (AND in series, OR in parallel) and the pull-up is its dual, giving one CMOS stage that
 * computes NOT of the expression with two transistors per literal. Compare the count with
 * building the same function from separate gates, and watch the series stack grow.
 */

const MAX_WIDE = 6;

const PRESETS = [
  { value: 'A·B + C', label: 'A·B + C' },
  { value: 'A·(B + C)', label: 'A·(B + C)' },
  { value: 'A·B + C·D', label: 'A·B + C·D' },
  { value: 'A·B·C·D·E', label: 'Five in series' },
];

export function CompoundGateDemo() {
  const [text, setText] = useState('A·B + C');
  const [inputs, setInputs] = useState<Inputs>({ A: 1, B: 1, C: 0, D: 0, E: 0, F: 0, G: 0, H: 0 });
  const parsed = useMemo(() => parseExpr(text), [text]);
  const wide = 'expr' in parsed ? stageGeometry(complementaryStage('Y', pullDownOf(parsed.expr)), 1).cells : 0;
  const ok = 'expr' in parsed && wide <= MAX_WIDE ? parsed.expr : null;
  const problem = 'error' in parsed ? parsed.error : wide > MAX_WIDE ? `That network is ${wide} transistors wide; keep it to ${MAX_WIDE} side by side so it can be drawn.` : '';
  const stage = useMemo(() => (ok ? complementaryStage('Y', pullDownOf(ok)) : null), [ok]);
  const vars = ok ? [...new Set(literalsOf(ok).map((l) => l.name))].sort() : [];
  const cost = ok ? compoundCost(ok) : null;
  const value = stage ? stageValue(stage, inputs) : null;
  const f = ok ? evalExpr(ok, inputs) : 0;

  let callout: React.ReactNode;
  if (!ok || !cost) callout = <>{problem}</>;
  else {
    const stackNote =
      cost.stack > 4 ? (
        <>
          {' '}
          <strong style={{ color: INK.unknown }}>
            {cost.stack} transistors in series is slow: each one adds resistance, and real cell libraries rarely stack more than four.
          </strong>
        </>
      ) : null;
    callout = (
      <>
        The expression {exprText(ok)} is {f} for these inputs, so the {f ? 'pull-down conducts and Y = 0' : 'pull-up conducts and Y = 1'}: one stage computes NOT ({exprText(ok)}).
        It uses <strong>{cost.compound}</strong> transistors; separate gates (ANDs, ORs and a final NOT) would take {cost.separate}.{stackNote}
        {cost.inverters > 0 ? ` The ${cost.inverters} complemented input${cost.inverters === 1 ? ' needs its' : 's need their'} own inverter, counted in both totals.` : ''}
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        {stage ? (
          <PixelSvg
            height={(w) => stageGeometry(stage, Math.min(64, (w - 100) / stageGeometry(stage, 1).cells)).height + 4}
            label={`Compound CMOS gate for NOT (${ok ? exprText(ok) : ''}), output ${value === null ? '' : stageText(value)}`}
          >
            {(w) => <CmosStageDrawing stage={stage} inputs={inputs} x0={0} width={w} unit={Math.min(64, (w - 100) / stageGeometry(stage, 1).cells)} outputLabel="Y" />}
          </PixelSvg>
        ) : (
          <p className="py-10 text-center text-sm" style={{ color: INK.unknown }}>
            {problem}
          </p>
        )}
      </div>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Expression for the pull-down (variables A–H; · or juxtaposition for AND, + for OR, ′ for NOT of a variable)
          <input
            type="text"
            value={text}
            maxLength={120}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setText(e.target.value.slice(0, 120))}
            className="mt-1 block w-full rounded border border-border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
          />
        </label>
        <OptionGroup<string> aria-label="Example expressions" value={PRESETS.some((p) => p.value === text) ? text : ''} onValueChange={setText} options={PRESETS} />
        {vars.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Inputs">
            {vars.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={inputs[v] === 1}
                onClick={() => setInputs((s) => ({ ...s, [v]: s[v] ? 0 : 1 }))}
                className="rounded border px-3 py-1 font-mono text-sm"
                style={{ borderColor: inputs[v] ? INK.one : undefined, color: inputs[v] ? INK.one : undefined }}
              >
                {v} = {inputs[v] ?? 0}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={cost ? cost.compound : '–'} label="transistors, one stage" />
          <DemoStat value={cost ? cost.separate : '–'} label="transistors, separate gates" />
          <DemoStat value={cost ? cost.stack : '–'} label="most in series" alarming={!!cost && cost.stack > 4} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The pull-down is the expression itself, AND in series and OR in parallel; the pull-up is its dual. The output is always the complement of the expression. Separate gates
          are counted as six transistors per two-input AND or OR, two for the final NOT.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
