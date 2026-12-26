'use client';

import React, { useMemo, useState } from 'react';
import { BUILDER, canBuild, canCopy, COPIER, FIRST, lineage, lineageByLooking, SIDE } from '@/lib/cellular-automata/tape';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Legend, OptionGroup, Swatch, rgb, several, type Rgb } from '../shared/Kit';

const MOST = 5;
type Plan = 'both' | 'read' | 'look';
const [OFF, BODY, BUILD, COPY, BAD]: Rgb[] = [[16, 16, 38], rgb(INK.live), rgb(INK.other), rgb('#a78bfa'), rgb(INK.warn)];
const build = new Set(BUILDER);
const copy = new Set(COPIER);
const paintBody = (v: number, data: Uint8ClampedArray, at: number, i: number) => {
  const c = v !== FIRST[i] ? (v ? BAD : [90, 30, 50]) : !v ? OFF : build.has(i) ? BUILD : copy.has(i) ? COPY : BODY;
  for (let k = 0; k < 3; k++) data[at + k] = c[k];
};
const paintTape = (v: number, data: Uint8ClampedArray, at: number, i: number) => {
  const c = v !== FIRST[i] ? (v ? BAD : [90, 30, 50]) : v ? [226, 232, 240] : OFF;
  for (let k = 0; k < 3; k++) data[at + k] = c[k];
};

export function ReadItTwice() {
  const [plan, setPlan] = useState<Plan>('both');
  const [body, setBody] = useState<readonly number[]>(FIRST);
  const [tape, setTape] = useState<readonly number[]>(FIRST);
  const line = useMemo(() => (plan === 'look' ? lineageByLooking(body, MOST) : lineage({ body, tape }, MOST, plan === 'both')), [plan, body, tape]);
  const flip = (list: readonly number[], i: number) => list.map((v, k) => (k === i ? 1 - v : v));
  const first = line[0];
  const last = line[line.length - 1];
  const hurtBody = body.some((v, i) => v !== FIRST[i]);
  const hurtTape = plan !== 'look' && tape.some((v, i) => v !== FIRST[i]);
  const ended = line.length <= MOST;
  const says = () => {
    if (plan === 'look') return ended ? 'The builder is damaged, so nothing is built.' : hurtBody ? 'Every descendant carries the scar. Copying by looking passes on each injury along with everything else.' : 'This works while the body is whole. Now damage a cell of the first body.';
    if (!canBuild(first)) return 'The builder of the first machine is damaged, so it cannot build anything.';
    if (plan === 'read') return `The child has a body but no tape, so it cannot build in its turn. The line ends after ${several(line.length - 1, 'child', 'children')}. Reading the tape is not enough: it must be copied as well.`;
    if (ended) return !canCopy(first) ? 'The copier of the first machine is damaged. Its child gets no tape, and the line ends there.' : !canCopy(last) || last.tape === null ? 'The change on the tape has spoilt an organ of the child, so the line soon dies out.' : 'The change on the tape has spoilt the builder of the child, so the line ends there.';
    if (hurtTape && hurtBody) return 'The scar on the first body is gone in the child. The change on the tape is inherited by all.';
    if (hurtTape) return 'The change on the tape is in every descendant, body and tape alike: an inherited mutation.';
    if (hurtBody) return 'The scar is not inherited. The child is built from the tape, and the tape is intact.';
    return 'The tape is used twice: read as a list of instructions, then copied without being read. Damage a cell of the first body, then a bit of its tape.';
  };
  return (
    <DemoFrame>
      <div className="grid grid-cols-3 gap-3 p-4 sm:grid-cols-6" style={{ background: INK.background }}>
        {Array.from({ length: MOST + 1 }, (_, g) => {
          const m = line[g];
          return (
            <div key={g} className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">{g === 0 ? 'First' : g === 1 ? 'Child' : `Line, ${g}`}</p>
              {m ? (
                <>
                  <CellBoard width={SIDE} height={SIDE} read={() => m.body} colours={paintBody} redraw={m} label={g ? `Body of descendant ${g}` : 'Body of the first machine'} onPaint={g ? undefined : (x, y, start) => start && setBody((b) => flip(b, y * SIDE + x))} />
                  {m.tape ? (
                    <CellBoard width={16} height={4} read={() => m.tape!} colours={paintTape} redraw={m} label={g ? `Tape of descendant ${g}` : 'Tape of the first machine'} onPaint={g ? undefined : (x, y, start) => start && setTape((b) => flip(b, y * 16 + x))} />
                  ) : (
                    <p className="text-xs text-muted-foreground">{plan === 'look' ? '' : 'no tape'}</p>
                  )}
                </>
              ) : (
                <div className="flex aspect-square items-center justify-center rounded border border-dashed text-xs text-muted-foreground">nothing</div>
              )}
            </div>
          );
        })}
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={INK.other}>builder</Swatch>
          <Swatch colour="#a78bfa">copier</Swatch>
          <Swatch colour={INK.live}>rest of the body</Swatch>
          <Swatch colour="#e2e8f0">tape</Swatch>
          <Swatch colour={INK.warn}>changed</Swatch>
        </Legend>
        <OptionGroup aria-label="Plan" value={plan} onValueChange={setPlan} options={[{ value: 'both', label: 'Read the tape, then copy it' }, { value: 'read', label: 'Only read the tape' }, { value: 'look', label: 'No tape: copy the body' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setBody(flip(FIRST, 37))}>Scar the first body</ActionButton>
          {plan !== 'look' && <ActionButton onClick={() => setTape(flip(FIRST, 28))}>Change its tape</ActionButton>}
          <ActionButton onClick={() => { setBody(FIRST); setTape(FIRST); }}>Mend everything</ActionButton>
        </div>
        <DemoCallout>{says()}</DemoCallout>
        <DemoNote>Tap a cell of the first machine’s body or tape to change it. This is a sketch of the idea: the bits of the tape are simply the cells of the body in reading order. Von Neumann’s own machine lives in a cellular automaton with 29 states and is far larger.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
