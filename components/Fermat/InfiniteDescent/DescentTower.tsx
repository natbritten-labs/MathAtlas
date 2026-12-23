'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { buildTower, isTowerBase, squareRoot, stepDown, type Rung } from '@/lib/fermat/descent';
import { shortBig } from '@/lib/fermat/text';
import { Board, Ink, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

/**
 * Fermat's step, run on exact numbers. The tower is built upwards from e⁴ + f⁴ so that every condition
 * of a solution holds except one; the descent then sees only the top rung and finds its way back down.
 */
function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap">
      <Ink c={ok ? INK.z : INK.fails}>{ok ? '✓' : '✗'}</Ink> {children}
    </span>
  );
}

export function DescentTower() {
  const [e, setE] = useState(2);
  const [f, setF] = useState(1);
  const [height, setHeight] = useState(3);
  const [steps, setSteps] = useState(0);
  const valid = isTowerBase(e, f);

  // The descent itself: nothing but the top rung goes in.
  const rungs = useMemo(() => {
    if (!isTowerBase(e, f)) return [];
    const out: Rung[] = [buildTower(e, f, height)[height]];
    for (let s = stepDown(out[0]); s; s = stepDown(out[out.length - 1])) out.push(s.next);
    return out;
  }, [e, f, height]);

  const at = Math.min(steps, rungs.length - 1);
  const shown = rungs.slice(0, at + 1);
  const change = (fn: () => void) => {
    fn();
    setSteps(0);
  };
  const digits = (v: bigint) => v.toString().length;
  const top = rungs[0] ? digits(rungs[0].S) : 1;
  const bottom = at === rungs.length - 1;
  const current = rungs[at];

  let callout = 'Choose two numbers with no common factor, one odd and one even.';
  if (valid && current) {
    if (at === 0)
      callout = `The top rung looks like a solution. X is a square, and X² + Y² is a square with ${digits(current.S)} digits. For a real solution of x⁴ + y⁴ = z² the number Y would have to be a square too, and it is not. Step down to find out why.`;
    else if (!bottom)
      callout = `Fermat’s step took square roots of (Z + X)/2 and (Z − X)/2, then did it again, and out came a smaller rung of the same shape: from ${digits(shown[at - 1].S)} digits to ${digits(current.S)}. Y above was a square only if all three numbers here are.`;
    else
      callout = `The bottom. ${current.X} and ${current.Y} are squares, but ${current.X}² + ${current.Y}² = ${current.S} is not, and that one fault spoiled every rung above. Had it been a square, this would be a genuine solution, and the same step would find a smaller one, and a smaller one below that, for ever. Whole numbers cannot do that.`;
  }

  return (
    <DemoFrame>
      <Board>
        {!valid && <p className="py-8 text-center text-sm" style={{ color: INK.fails }}>{e} and {f} {(e + f) % 2 === 0 ? 'are both odd or both even' : 'share a factor'}. Pick another pair.</p>}
        <ol className="space-y-2">
          {shown.map((r, i) => {
            const ySquare = squareRoot(r.Y) !== null;
            return (
              <li key={i} className="rounded-md border border-slate-700 p-2">
                <div className="mb-1 h-1.5 rounded" style={{ width: `${Math.max(2, (100 * digits(r.S)) / top)}%`, background: i === rungs.length - 1 ? INK.fails : INK.z }} />
                <p className="font-mono text-xs [overflow-wrap:anywhere]">
                  <Ink c={INK.x}>X = {shortBig(r.X)}</Ink>
                  <br />
                  <Ink c={INK.y}>Y = {shortBig(r.Y)}</Ink>
                  <br />
                  <Ink c={r.Z === null ? INK.fails : INK.z}>{r.Z === null ? `X² + Y² = ${shortBig(r.S)}` : `Z = ${shortBig(r.Z)}`}</Ink>
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-xs">
                  <Check ok={squareRoot(r.X) !== null}>X is a square</Check>
                  <Check ok={ySquare}>Y is a square</Check>
                  <Check ok={r.Z !== null}>X² + Y² is a square</Check>
                </p>
              </li>
            );
          })}
        </ol>
        <Key items={[[INK.z, 'bar: number of digits in X² + Y²'], [INK.fails, 'the rung where it breaks']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!valid || bottom} onClick={() => setSteps(at + 1)}>
            Step down
          </ActionButton>
          <ActionButton disabled={at === 0} onClick={() => setSteps(0)}>
            Back to the top
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Hidden base e" value={e} min={1} max={12} onValueChange={(v) => change(() => setE(v))} />
          <LabeledSlider label="Hidden base f" value={f} min={1} max={12} onValueChange={(v) => change(() => setF(v))} />
          <LabeledSlider label="Rungs above the base" value={height} min={1} max={5} onValueChange={(v) => change(() => setHeight(v))} />
        </div>
        <DemoCallout tone={bottom && valid ? 'rose' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>
          There are no true solutions to descend from, so the tower is built with exactly one flaw, at its base e⁴ + f⁴. The descent is not told e and f. It works from the top numbers alone.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
