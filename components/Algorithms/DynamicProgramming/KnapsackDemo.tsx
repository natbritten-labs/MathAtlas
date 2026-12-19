'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { knapsackBrute, knapsackChoice, knapsackTable, type Item } from '@/lib/algorithms/core/dp';
import { seededRng } from '@/lib/algorithms/core/random';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const nf = new Intl.NumberFormat('en-GB');

function randomItems(n: number, seed: number): Item[] {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => {
    const weight = 1 + Math.floor(rng() * 12);
    // Values loosely follow weight, so no item is an obvious bargain.
    const value = Math.max(1, Math.round(weight * (0.6 + rng() * 1.2) + rng() * 4));
    return { weight, value };
  });
}

/** Greedy by value per unit weight: the natural rule, and not optimal for whole items. */
function greedyByRatio(items: readonly Item[], capacity: number): number[] {
  const order = items.map((_, i) => i).sort((x, y) => items[y].value / items[y].weight - items[x].value / items[x].weight || x - y);
  const take: number[] = [];
  let left = capacity;
  for (const i of order)
    if (items[i].weight <= left) {
      take.push(i);
      left -= items[i].weight;
    }
  return take.sort((x, y) => x - y);
}

/**
 * The 0/1 knapsack problem: pack items of given weights and values into a bag of limited capacity,
 * maximising value. The table has a row per item and a column per capacity; each row is filled
 * from the one above. The answer is checked against trying every subset.
 */
export function KnapsackDemo() {
  const [count, setCount] = useState(8);
  const [seed, setSeed] = useState(5);
  const [capacity, setCapacity] = useState(20);
  const items = useMemo(() => randomItems(count, seed), [count, seed]);
  const K = useMemo(() => knapsackTable(items, capacity), [items, capacity]);
  const take = useMemo(() => knapsackChoice(items, capacity, K), [items, capacity, K]);
  const brute = useMemo(() => knapsackBrute(items, capacity), [items, capacity]);
  const greedy = useMemo(() => greedyByRatio(items, capacity), [items, capacity]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, items.length, K, 2);
  const k = stepper.step;
  const done = stepper.finished;
  const best = K[items.length][capacity];
  const greedyValue = greedy.reduce((s, i) => s + items[i].value, 0);
  const takeSet = new Set(take);
  const greedySet = new Set(greedy);
  // The cells the traceback passes through.
  const pathCells = useMemo(() => {
    const cells = new Set<string>();
    const taken = new Set(take);
    let c = capacity;
    for (let i = items.length; i >= 0; i--) {
      cells.add(`${i},${c}`);
      if (i > 0 && taken.has(i - 1)) c -= items[i - 1].weight;
    }
    return cells;
  }, [items, capacity, take]);
  const maxValue = Math.max(1, best);

  let callout: string;
  if (k === 0)
    callout = `Row i, column c holds the best value using only the first i items with capacity c. Each cell either skips item i (copy the cell above) or takes it (the cell above and its weight to the left, plus its value). Press Step to fill a row.`;
  else if (!done) {
    const it = items[k - 1];
    callout = `Row ${k} adds item ${k} (weight ${it.weight}, value ${it.value}). Columns below ${it.weight} cannot fit it and copy the row above; the rest take whichever is better.`;
  } else
    callout = `Best value ${best}, taking items ${take.map((i) => i + 1).join(', ')} (emerald). The table has ${nf.format((items.length + 1) * (capacity + 1))} cells; trying every subset means ${nf.format(brute.subsets)} subsets, and agrees: ${brute.best}. Packing by best value per unit weight gets ${greedyValue}${greedyValue < best ? ', less' : ', the same here'}.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-2" style={{ background: INK.background }}>
        <div className="flex flex-wrap gap-1">
          {items.map((it, i) => (
            <span
              key={i}
              className="rounded border px-1.5 py-0.5 font-mono text-[11px]"
              style={{
                borderColor: done && takeSet.has(i) ? INK.done : done && greedySet.has(i) ? INK.moving : 'rgba(148,163,184,0.3)',
                background: i === k - 1 && !done ? 'rgba(253, 224, 71, 0.15)' : undefined,
                color: INK.text,
              }}
            >
              #{i + 1} w{it.weight} v{it.value}
            </span>
          ))}
        </div>
        <PixelSvg height={(w) => Math.max(160, Math.min(320, 30 + (items.length + 1) * Math.min(18, (w - 40) / (capacity + 1))))} label={`Knapsack table, ${k} of ${items.length} rows filled`}>
          {(w, h) => {
            const cw = (w - 36) / (capacity + 1);
            const ch = (h - 22) / (items.length + 1);
            return (
              <g>
                {K.map((row, i) =>
                  row.map((v, c) => {
                    const shown = i <= k;
                    const onPath = done && pathCells.has(`${i},${c}`);
                    const t = v / maxValue;
                    return (
                      <rect
                        key={`${i}-${c}`}
                        x={30 + c * cw}
                        y={i * ch}
                        width={Math.max(1, cw - 1)}
                        height={Math.max(1, ch - 1)}
                        fill={onPath ? INK.done : i === k && !done ? `rgba(253, 224, 71, ${0.15 + 0.75 * t})` : shown ? `rgba(129, 140, 248, ${0.08 + 0.85 * t})` : INK.panel}
                      />
                    );
                  }),
                )}
                {K.map((_, i) => (
                  <text key={i} x={26} y={i * ch + ch / 2 + 4} textAnchor="end" fontSize={10} fill={INK.dim}>
                    {i}
                  </text>
                ))}
                <text x={30} y={h - 6} fontSize={FONT.tick} fill={INK.dim}>
                  capacity 0
                </text>
                <text x={w - 6} y={h - 6} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                  {capacity}
                </text>
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Number of items" value={count} min={3} max={16} onValueChange={setCount} />
        <LabeledSlider label="Capacity of the bag" value={capacity} min={5} max={40} onValueChange={setCapacity} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New items</ActionButton>
        <StepControls stepper={stepper} label="rows" showSpeed={false} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={done ? best : '–'} label="best value (table)" />
          <DemoStat value={greedyValue} label="best value per weight first" />
          <DemoStat value={nf.format((items.length + 1) * (capacity + 1))} label="table cells" />
          <DemoStat value={nf.format(brute.subsets)} label="subsets to try" className={WRAP_STAT} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Brighter cells hold larger values. Items: w is weight, v is value. Emerald: the items the table chooses, and the path that reads them back; orange outline: chosen only by the per-weight rule.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
