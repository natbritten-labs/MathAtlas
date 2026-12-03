'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  LAWS,
  buildSteps,
  counterexample,
  equivalent,
  format,
  parse,
  regionCode,
  regionLabel,
  regionsOf,
  setsNeeded,
  type SetExpr,
} from '@/lib/set-theory/algebra';
import { formatSet, size } from '@/lib/set-theory/finite';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { ExpressionField } from './ExpressionField';
import { useStepper } from './stepper';
import { VennCanvas } from './VennCanvas';

/**
 * Demo 2, "Check a law". Two expressions, each built one operation at a time on its own Venn diagram
 * (Play / Step), then compared region by region. Equal regions mean equal for every choice of sets;
 * a region where they differ is shaded rose and turned into a one-element counterexample.
 */

const BEAT = 1.2;

const must = (text: string): SetExpr => {
  const r = parse(text);
  if (!r.ok) throw new Error(`law does not parse: ${text}`);
  return r.expr;
};

function Comparison({ left, right }: { left: SetExpr; right: SetExpr }) {
  const k = Math.max(1, setsNeeded(left), setsNeeded(right));
  const stepsL = useMemo(() => buildSteps(left), [left]);
  const stepsR = useMemo(() => buildSteps(right), [right]);
  const build = Math.max(stepsL.length, stepsR.length);
  const total = build + 1;
  const stepper = useStepper(total, BEAT, true);
  const s = stepper.k;
  const comparing = s === total;

  const verdict = useMemo(() => equivalent(left, right), [left, right]);
  const example = useMemo(() => counterexample(left, right), [left, right]);
  const regionCount = 1 << k;

  const shown = (steps: SetExpr[]) => (s === 0 ? null : steps[Math.min(s, steps.length) - 1]);
  const curL = shown(stepsL);
  const curR = shown(stepsR);
  const shadeL = curL ? regionsOf(curL, k) : 0;
  const shadeR = curR ? regionsOf(curR, k) : 0;
  const bad = comparing ? verdict.differing : 0;

  const side = (title: string, steps: SetExpr[], current: SetExpr | null, shade: number, whole: SetExpr) => (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 px-3 pt-3">
        <span className="text-xs text-muted-foreground">{title}</span>
        <span className="truncate font-mono text-sm">{format(whole)}</span>
      </div>
      <VennCanvas
        k={k}
        shaded={comparing ? shade & ~bad : shade}
        bad={bad}
        ariaLabel={`${title}: ${current ? `${format(current)}, ${size(shade)} of ${regionCount} regions shaded` : 'nothing built yet'}`}
        className="h-56 sm:h-64"
      />
      <ol className="space-y-0.5 px-3 pb-3 pt-2 font-mono text-xs">
        {steps.map((step, i) => {
          const done = s > i;
          const now = !comparing && s === i + 1;
          return (
            <li key={i} className="flex gap-2" style={{ color: now ? INK.result : done ? undefined : INK.muted, fontWeight: now ? 700 : 400 }}>
              <span className="w-4 text-right">{i + 1}.</span>
              <span className="min-w-0 break-all">{format(step)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );

  const names = ['x'];
  return (
    <>
      <div className="grid sm:grid-cols-2 sm:divide-x">
        {side('First side', stepsL, curL, shadeL, left)}
        <div className="border-t sm:border-t-0">{side('Second side', stepsR, curR, shadeR, right)}</div>
      </div>
      <DemoControls>
        <SimButtons running={stepper.running} onToggle={stepper.toggle} onStep={stepper.step} onReset={stepper.reset}>
          <span className="mr-1 text-xs text-muted-foreground">
            {s === 0 ? 'Ready' : comparing ? 'Compared' : `Step ${s} of ${build}`}
          </span>
        </SimButtons>
        {comparing ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[18rem] text-xs">
                <caption className="sr-only">Region by region comparison</caption>
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="px-2 py-1 text-left font-normal">Region</th>
                    <th className="px-2 py-1 text-left font-normal">Membership</th>
                    <th className="px-2 py-1 text-center font-normal">First side</th>
                    <th className="px-2 py-1 text-center font-normal">Second side</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: regionCount }, (_, r) => {
                    const a = (shadeL & (1 << r)) !== 0;
                    const b = (shadeR & (1 << r)) !== 0;
                    const differ = a !== b;
                    return (
                      <tr key={r} style={{ background: differ ? INK.badSoft : undefined }}>
                        <td className="px-2 py-0.5 font-mono">{regionCode(r, k)}</td>
                        <td className="px-2 py-0.5 text-muted-foreground">{regionLabel(r, k)}</td>
                        <td className="px-2 py-0.5 text-center" style={{ color: a ? INK.result : INK.muted }}>{a ? 'in' : 'out'}</td>
                        <td className="px-2 py-0.5 text-center" style={{ color: b ? INK.result : INK.muted }}>{b ? 'in' : 'out'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {verdict.equal ? (
              <DemoCallout tone="emerald">
                A law: both sides cover the same {size(regionsOf(left, k))} of the {regionCount} regions. Every element lies in exactly one region, so the two
                sides contain the same elements whatever the sets are.
              </DemoCallout>
            ) : example ? (
              <DemoCallout tone="rose">
                Not a law: the sides differ in {size(verdict.differing)} {size(verdict.differing) === 1 ? 'region' : 'regions'} (rose). Put one element x in
                the region {regionCode(example.region, k)} ({regionLabel(example.region, k)}):{' '}
                {Array.from({ length: k }, (_, j) => `${'ABC'[j]} = ${formatSet(example.sets[j], names)}`).join(', ')}. Then the first side is{' '}
                {formatSet(example.left, names)} and the second is {formatSet(example.right, names)}.
              </DemoCallout>
            ) : null}
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={curL ? format(curL) : '—'} label="first side so far" />
            <DemoStat value={curR ? format(curR) : '—'} label="second side so far" />
          </div>
        )}
      </DemoControls>
    </>
  );
}

export function CheckALaw() {
  const [lawId, setLawId] = useState(LAWS[0].id);
  const [leftText, setLeftText] = useState(LAWS[0].left);
  const [rightText, setRightText] = useState(LAWS[0].right);
  const [left, setLeft] = useState<SetExpr>(() => must(LAWS[0].left));
  const [right, setRight] = useState<SetExpr>(() => must(LAWS[0].right));
  const leftParsed = useMemo(() => parse(leftText), [leftText]);
  const rightParsed = useMemo(() => parse(rightText), [rightText]);

  const choose = (id: string) => {
    setLawId(id);
    const law = LAWS.find((l) => l.id === id);
    if (!law) return;
    setLeftText(law.left);
    setRightText(law.right);
    setLeft(must(law.left));
    setRight(must(law.right));
  };

  const editLeft = (t: string) => {
    setLeftText(t);
    setLawId('custom');
    const r = parse(t);
    if (r.ok) setLeft(r.expr);
  };
  const editRight = (t: string) => {
    setRightText(t);
    setLawId('custom');
    const r = parse(t);
    if (r.ok) setRight(r.expr);
  };

  const key = `${format(left)}|${format(right)}`;

  return (
    <DemoFrame>
      <div className="space-y-3 border-b p-4">
        <label className="block text-xs text-muted-foreground" htmlFor="law-choice">
          Choose a law, or type both sides below
        </label>
        <select
          id="law-choice"
          value={lawId}
          onChange={(e) => choose(e.target.value)}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
        >
          <optgroup label="Laws">
            {LAWS.filter((l) => l.law).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}: {l.left} = {l.right}
              </option>
            ))}
          </optgroup>
          <optgroup label="Tempting, but not laws">
            {LAWS.filter((l) => !l.law).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name.replace('Not a law: ', '')}: {l.left} vs {l.right}
              </option>
            ))}
          </optgroup>
          <option value="custom">Your own two expressions</option>
        </select>
        <div className="grid gap-3 sm:grid-cols-2">
          <ExpressionField id="law-left" label="First side" value={leftText} parsed={leftParsed} onChange={editLeft} />
          <ExpressionField id="law-right" label="Second side" value={rightText} parsed={rightParsed} onChange={editRight} />
        </div>
      </div>
      <Comparison key={key} left={left} right={right} />
      <div className="px-4 pb-4">
        <DemoNote>
          Blue shading is the set built so far on each side; each step applies one operation. After the last step the two diagrams are compared region by
          region, and any region where they disagree turns rose. Matching regions prove the law for all sets; one mismatched region gives a counterexample
          with a single element.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
