'use client';

import React, { useMemo, useState } from 'react';
import { BUILDER, canBuild, canCopy, COPIER, FIRST, lineage, lineageByLooking, SIDE, type Machine } from '@/lib/cellular-automata/tape';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Legend, Swatch, ToggleButton, rgb, type Rgb } from '../shared/Kit';

const MOST = 5;
type Plan = 'both' | 'read' | 'look';
const [OFF, BODY, BUILD, COPY, BAD]: Rgb[] = [[16, 16, 38], rgb(INK.live), rgb(INK.other), rgb('#a78bfa'), rgb(INK.warn)];
const build = new Set(BUILDER);
const copy = new Set(COPIER);
const paintBody = (v: number, data: Uint8ClampedArray, at: number, i: number) => {
  const c = v !== FIRST[i] ? BAD : !v ? OFF : build.has(i) ? BUILD : copy.has(i) ? COPY : BODY;
  for (let k = 0; k < 3; k++) data[at + k] = c[k];
};
const paintTape = (v: number, data: Uint8ClampedArray, at: number, i: number) => {
  const c = v !== FIRST[i] ? BAD : v ? [226, 232, 240] : OFF;
  for (let k = 0; k < 3; k++) data[at + k] = c[k];
};

const PLANS: readonly { plan: Plan; name: string }[] = [
  { plan: 'both', name: 'Read the tape, then copy it' },
  { plan: 'read', name: 'Only read the tape' },
  { plan: 'look', name: 'No tape: look at the body and copy that' },
];
const flip = (list: readonly number[], i: number) => list.map((v, k) => (k === i ? 1 - v : v));
const [SCAR, TYPO] = [37, 28];

/** What became of a line under one plan. */
function verdict(plan: Plan, line: readonly Machine[]): string {
  const [first, last] = [line[0], line[line.length - 1]];
  const hurtBody = first.body.some((v, i) => v !== FIRST[i]);
  const hurtTape = !!first.tape?.some((v, i) => v !== FIRST[i]);
  const ended = line.length <= MOST;
  if (plan === 'look') return ended ? 'The builder is damaged, so nothing is built.' : hurtBody ? 'Every descendant carries the scar. Copying by looking passes on each injury.' : 'This works while the body is whole.';
  if (!canBuild(first)) return 'The builder of the first machine is damaged, so it cannot build anything.';
  if (plan === 'read') return 'The child has a body but no tape, so it cannot build in its turn.';
  if (ended) return !canCopy(first) ? 'The copier of the first machine is damaged. Its child gets no tape, and the line ends there.' : !canCopy(last) || last.tape === null ? 'The change on the tape has spoilt an organ of the child, so the line soon dies out.' : 'The change on the tape has spoilt the builder of the child, so the line ends there.';
  if (hurtTape && hurtBody) return 'The scar on the first body is gone in the child. The change on the tape is inherited by all.';
  if (hurtTape) return 'The change on the tape is in every descendant, body and tape alike: an inherited mutation.';
  if (hurtBody) return 'The scar is not inherited. The child is built from the tape, and the tape is intact.';
  return 'Every descendant is whole, and has a tape of its own.';
}

export function ReadItTwice() {
  // The page opens on a machine with one injury of each kind, since the three plans differ in what they do with those.
  const [body, setBody] = useState<readonly number[]>(() => flip(FIRST, SCAR));
  const [tape, setTape] = useState<readonly number[]>(() => flip(FIRST, TYPO));
  const lines = useMemo(() => PLANS.map(({ plan }) => (plan === 'look' ? lineageByLooking(body, MOST) : lineage({ body, tape }, MOST, plan === 'both'))), [body, tape]);
  const whole = [...body, ...tape].every((v, i) => v === FIRST[i % FIRST.length]);
  return (
    <DemoFrame>
      <div className="grid gap-5 p-4 sm:grid-cols-[180px_1fr]" style={{ background: INK.background }}>
        <div className="mx-auto w-full max-w-[180px] space-y-2">
          <p className="text-xs text-muted-foreground">The first machine. Tap its body or its tape.</p>
          <CellBoard width={SIDE} height={SIDE} read={() => body} colours={paintBody} redraw={body} label="Body of the first machine" onPaint={(x, y, start) => start && setBody((b) => flip(b, y * SIDE + x))} />
          <CellBoard width={16} height={4} read={() => tape} colours={paintTape} redraw={tape} label="Tape of the first machine" onPaint={(x, y, start) => start && setTape((b) => flip(b, y * 16 + x))} />
        </div>
        <div className="space-y-4">
          {PLANS.map(({ plan, name }, p) => (
            <div key={plan}>
              <p className="text-sm font-medium">{name}</p>
              <p className="mb-1.5 text-xs text-muted-foreground">{verdict(plan, lines[p])}</p>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: MOST }, (_, k) => {
                  const m = lines[p][k + 1];
                  return m ? (
                    <div key={k} className="min-w-0 space-y-1">
                      <CellBoard width={SIDE} height={SIDE} read={() => m.body} colours={paintBody} redraw={m} label={`${name}: body of descendant ${k + 1}`} />
                      {m.tape && <CellBoard width={16} height={4} read={() => m.tape!} colours={paintTape} redraw={m} label={`${name}: tape of descendant ${k + 1}`} />}
                    </div>
                  ) : (
                    <div key={k} className="flex aspect-square min-w-0 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">none</div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={INK.other}>builder</Swatch>
          <Swatch colour="#a78bfa">copier</Swatch>
          <Swatch colour={INK.live}>rest of the body</Swatch>
          <Swatch colour="#e2e8f0">tape</Swatch>
          <Swatch colour={INK.warn}>changed</Swatch>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={body[SCAR] !== FIRST[SCAR]} onPressedChange={() => setBody(flip(body, SCAR))}>Scar on the body</ToggleButton>
          <ToggleButton pressed={tape[TYPO] !== FIRST[TYPO]} onPressedChange={() => setTape(flip(tape, TYPO))}>Change on the tape</ToggleButton>
          <ActionButton onClick={() => { setBody(FIRST); setTape(FIRST); }} disabled={whole}>Mend everything</ActionButton>
        </div>
        <DemoCallout>
          {whole
            ? 'The first machine is whole. Even so, a line that does not copy its tape ends with the first child.'
            : lines[0].length <= MOST
              ? 'An organ has been damaged, and that ends the line even under the first plan.'
              : 'Each row shows up to five descendants, one after another. The first plan uses the tape twice: read as a list of instructions, then copied without being read. So a change on the tape is inherited and a scar is not.'}
        </DemoCallout>
        <DemoNote>This is a sketch of the idea: the bits of the tape are simply the cells of the body in reading order. Von Neumann’s own machine lives in a cellular automaton with 29 states and is far larger.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
