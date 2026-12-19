'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { readFormula } from '@/lib/functions/formula';
import { show } from '@/lib/functions/format';
import { checkGuess, HIDDEN_RULES, hiddenRule } from '@/lib/functions/rules';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot } from '../shared/Plot';
import { FormulaField, NumberBox, Stage, useFormula } from '../shared/ui';

/** A sealed machine. Feed it numbers, look at what comes out, and type the rule you think it uses. */
export function HiddenRule() {
  const [which, setWhich] = useState(0);
  const [fed, setFed] = useState<number[]>([0]);
  const [next, setNext] = useState(1);
  const [hint, setHint] = useState(false);
  const [open, setOpen] = useState(false);
  const guess = useFormula('x');
  const rule = useMemo(() => hiddenRule(which), [which]);
  const check = checkGuess(rule, guess.f, fed);
  const solved = check.everywhere;
  const swap = () => {
    setWhich((which + 1) % HIDDEN_RULES.length);
    setFed([0]);
    setNext(1);
    setHint(false);
    setOpen(false);
    guess.setSrc('x');
  };
  const feed = () => {
    if (!fed.includes(next)) setFed([...fed, next].slice(-10));
    setNext(next >= 20 ? -20 : next + 1);
  };
  const message = solved
    ? `${guess.text} agrees with the machine everywhere, not only on the inputs you tried. The machine was set to ${readFormula(HIDDEN_RULES[which].src).text}.`
    : check.misses.length === 0
      ? `Your rule matches every number you have fed in so far, but it is not the machine’s rule. A few matching points never settle it: feed in some more, including negatives and fractions.`
      : `For ${show(check.misses[0])} the machine gives ${show(rule(check.misses[0]))} and your rule gives ${show(guess.f(check.misses[0]))}. ${check.misses.length === 1 ? 'That is the only input that disagrees.' : `${check.misses.length} of your ${fed.length} inputs disagree.`}`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-10, 10]} y={[-12, 20]} height={(w) => Math.min(300, Math.max(220, w * 0.5))} label={`${fed.length} points from the sealed machine, with your rule drawn through them`}>
          {(s) => (
            <>
              <Curve f={guess.f} s={s} colour={INK.f} width={2} dash={solved ? undefined : '6 4'} />
              <Dots points={fed.map((x) => [x, rule(x)] as const).filter(([, y]) => Number.isFinite(y))} s={s} colour={INK.output} r={5.5} />
            </>
          )}
        </Plot>
        <div className="mt-2 overflow-x-auto">
          <table className="mx-auto border-collapse font-mono text-xs">
            <tbody>
              <tr>
                <th scope="row" className="border border-white/15 px-2 py-1 text-left" style={{ color: INK.input }}>
                  in
                </th>
                {fed.map((x) => (
                  <td key={x} className="border border-white/15 px-2 py-1 text-center">
                    {show(x)}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="border border-white/15 px-2 py-1 text-left" style={{ color: INK.output }}>
                  out
                </th>
                {fed.map((x) => (
                  <td key={x} className="border border-white/15 px-2 py-1 text-center">
                    {Number.isFinite(rule(x)) ? show(rule(x)) : 'jams'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <NumberBox label="Number to feed in" value={next} min={-20} max={20} onChange={setNext} className="w-32" />
          <ActionButton primary onClick={feed}>
            Feed it in
          </ActionButton>
          <ActionButton onClick={() => setHint(!hint)}>{hint ? 'Hide the hint' : 'Hint'}</ActionButton>
          <ActionButton onClick={() => setOpen(!open)}>{open ? 'Close the machine' : 'Open the machine'}</ActionButton>
          <ActionButton onClick={swap}>Another machine</ActionButton>
        </div>
        <FormulaField formula={guess} label="Your rule" name="out" />
        {hint && <DemoNote>{HIDDEN_RULES[which].hint}</DemoNote>}
        {open && <DemoNote>Inside this machine: {readFormula(HIDDEN_RULES[which].src).text}</DemoNote>}
        <DemoCallout tone={solved ? 'emerald' : undefined}>{message}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
