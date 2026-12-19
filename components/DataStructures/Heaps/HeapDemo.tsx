'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng } from '@/lib/algorithms/core/random';
import { buildByPushes, heapPop, heapPush, type HeapStep } from '@/lib/data-structures/heap';
import { Cells } from '../shared/Cells';
import { INK } from '../shared/palette';
import { parseWhole } from '../shared/parse';

const MAX_ITEMS = 31;
const START = [8, 14, 11, 27, 19, 35, 12, 40, 31, 22];
const STEP_FILL: Record<HeapStep['kind'], string> = { compare: INK.current, swap: INK.moving, place: INK.special, remove: INK.special, done: INK.item };

/**
 * One binary heap drawn twice, as a tree and as the array it is stored in. Push and pop step by
 * step; tap a slot in either picture to see the index arithmetic that finds its relatives.
 */
export function HeapDemo() {
  const [heap, setHeap] = useState<number[]>(() => buildByPushes(START).heap);
  const [before, setBefore] = useState<number[]>([]);
  const [steps, setSteps] = useState<HeapStep[] | null>(null);
  const [text, setText] = useState('5');
  const [picked, setPicked] = useState<number | null>(null);
  const [seed, setSeed] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, steps ? steps.length : 0, steps, 2);
  const value = parseWhole(text, 0, 999);
  const step = steps && stepper.step > 0 ? steps[stepper.step - 1] : null;
  const shown = step ? step.heap : steps ? before : heap;
  const sel = picked !== null && picked < shown.length ? picked : null;
  const focus = new Set(step?.focus ?? []);
  const fill = (i: number) => {
    if (focus.has(i)) return STEP_FILL[step!.kind];
    if (sel !== null && i === sel) return INK.current;
    if (sel !== null && ((sel > 0 && i === (sel - 1) >> 1) || i === 2 * sel + 1 || i === 2 * sel + 2)) return INK.pointer;
    return i === 0 ? INK.done : INK.item;
  };
  const run = (next: { heap: number[]; steps: HeapStep[] }) => {
    setBefore(heap);
    setHeap(next.heap);
    setSteps(next.steps);
    setPicked(null);
  };
  const replace = (next: number[]) => {
    setHeap(next);
    setSteps(null);
    setPicked(null);
  };
  const levels = shown.length ? Math.floor(Math.log2(shown.length)) + 1 : 1;
  let callout: string;
  if (step) callout = step.note;
  else if (steps) callout = `Ready: ${steps.length} steps. Press Step or Play.`;
  else if (sel !== null) {
    const kids = [2 * sel + 1, 2 * sel + 2].filter((i) => i < shown.length);
    callout = `Slot ${sel} holds ${shown[sel]}. ${sel > 0 ? `Its parent is in slot ⌊(${sel} − 1)/2⌋ = ${(sel - 1) >> 1}, holding ${shown[(sel - 1) >> 1]}.` : 'It is the root, so it has no parent.'} ${kids.length ? `Its children start at slot 2·${sel} + 1 = ${kids[0]}, holding ${kids.map((i) => shown[i]).join(' and ')}, no smaller than ${shown[sel]}.` : 'It has no children: it is a leaf.'} No pointers are stored.`;
  } else callout = shown.length ? `The minimum, ${shown[0]}, is at the root (green). Push a small number and it climbs; pop, and the last item sinks from the root. Tap any slot to find its relatives.` : 'The heap is empty. Push a number.';
  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={24 + levels * 46} label={`A binary heap of ${shown.length} items as a tree`}>
          {(w) => {
            const pos = (i: number) => {
              const d = Math.floor(Math.log2(i + 1));
              const across = i + 1 - 2 ** d;
              return { x: ((across + 0.5) / 2 ** d) * w, y: 26 + d * 46 };
            };
            const r = Math.min(15, (w / 2 ** (levels - 1)) * 0.46);
            return (
              <g>
                {shown.map((_, i) => {
                  if (!i) return null;
                  const a = pos((i - 1) >> 1);
                  const b = pos(i);
                  return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK.axis} strokeWidth={1.5} />;
                })}
                {shown.map((v, i) => {
                  const { x, y } = pos(i);
                  return (
                    <g key={i} onClick={() => setPicked(i)} style={{ cursor: 'pointer' }}>
                      <circle cx={x} cy={y} r={r} fill={fill(i)} />
                      <text x={x} y={y + 4} textAnchor="middle" fontSize={v > 99 && r < 13 ? 9 : 11} fontWeight={700} fill={INK.background}>
                        {v}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        {shown.length > 0 && <Cells cells={shown.map((v, i) => ({ text: String(v), fill: fill(i) }))} label="The same heap as an array" onCellClick={setPicked} minCell={30} maxCell={38} />}
      </div>
      <DemoControls>
        {steps && <StepControls stepper={stepper} />}
        <TextField label="Number to push (0 to 999)" value={text} onChange={setText} error={value === null ? 'enter a whole number from 0 to 999' : null} numeric />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={value === null || heap.length >= MAX_ITEMS} onClick={() => value !== null && run(heapPush(heap, value))}>
            Push
          </ActionButton>
          <ActionButton disabled={!heap.length} onClick={() => run(heapPop(heap))}>
            Pop minimum
          </ActionButton>
          <ActionButton
            onClick={() => {
              const rng = seededRng(seed * 13);
              setSeed((s) => s + 1);
              replace(buildByPushes(Array.from({ length: 15 }, () => 1 + Math.floor(rng() * 99))).heap);
            }}
          >
            Random heap
          </ActionButton>
          <ActionButton onClick={() => replace([])}>Clear</ActionButton>
          <ActionButton disabled={!shown.length} onClick={() => setPicked(sel === null ? 0 : (sel + 1) % shown.length)}>
            Next slot
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shown.length} label={`items (up to ${MAX_ITEMS})`} />
          <DemoStat value={shown.length ? levels : 0} label="levels" />
          <DemoStat value={shown.length ? shown[0] : '–'} label="minimum" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Yellow: compared, or the slot you tapped. Orange: swapped. Violet: just placed. Pink: the parent and children of the tapped slot.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
