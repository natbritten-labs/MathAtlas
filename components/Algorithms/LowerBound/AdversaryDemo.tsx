'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { adversaryAnswer, comparisonLowerBound, startAdversary, type AdversaryState } from '@/lib/algorithms/core/lower-bound';
import { INK } from '../shared/palette';

const NAMES = 'ABCDEF';

/**
 * Sorting against an adversary. The reader asks “is X smaller than Y?” about hidden items; the
 * adversary has not chosen an order, and answers whichever way leaves more orderings possible. Each
 * answer can at best halve the orderings left, so ⌈log₂ n!⌉ questions are unavoidable.
 */
export function AdversaryDemo() {
  const [n, setN] = useState(4);
  const [state, setState] = useState<AdversaryState>(() => startAdversary(4));
  const [first, setFirst] = useState<number | null>(null);
  const bound = comparisonLowerBound(n);
  const total = useMemo(() => startAdversary(n).alive.length, [n]);
  const left = state.alive.length;
  const done = left === 1;

  const restart = (m: number) => {
    setN(m);
    setState(startAdversary(m));
    setFirst(null);
  };
  const tap = (i: number) => {
    if (done) return;
    if (first === null) setFirst(i);
    else if (first === i) setFirst(null);
    else {
      setState((s) => adversaryAnswer(s, first, i));
      setFirst(null);
    }
  };
  // Pairs whose order is already forced by the answers (true in every ordering still alive).
  const known = (i: number, j: number) => state.alive.every((r) => r[i] < r[j]);
  const last = state.asked[state.asked.length - 1];
  const prevAlive = useMemo(() => {
    let s = startAdversary(n);
    for (const q of state.asked.slice(0, -1)) s = adversaryAnswer(s, q.i, q.j);
    return s.alive.length;
  }, [n, state.asked]);
  const order = done
    ? state.alive[0]
        .map((rank, item) => [rank, item] as const)
        .sort((a, b) => a[0] - b[0])
        .map(([, item]) => NAMES[item])
        .join(' < ')
    : '';

  let callout: string;
  if (state.asked.length === 0) callout = `Tap two items to ask which is smaller. There are ${n}! = ${total} possible orders, and you must narrow them to one.`;
  else if (done)
    callout = `Sorted: ${order}, after ${state.asked.length} questions. ⌈log₂ ${total}⌉ = ${bound}, and no strategy can do better against this adversary${state.asked.length > bound ? `; you used ${state.asked.length - bound} more` : ''}.`;
  else {
    const wasted = prevAlive === left;
    callout = wasted
      ? `You already knew that ${last.less ? NAMES[last.i] : NAMES[last.j]} < ${last.less ? NAMES[last.j] : NAMES[last.i]}: the answer ruled nothing out and the question was wasted. ${left} orders remain.`
      : `The adversary answered “${last.less ? 'yes' : 'no'}”, the side that keeps more orders: ${prevAlive} → ${left}. At best a question halves them, so at least ${Math.ceil(Math.log2(left))} more ${Math.ceil(Math.log2(left)) === 1 ? 'question is' : 'questions are'} needed.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap justify-center gap-3">
          {Array.from({ length: n }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              disabled={done}
              className="h-14 w-14 rounded-xl border-2 font-mono text-xl font-bold"
              style={{ borderColor: first === i ? INK.current : INK.item, color: first === i ? INK.current : INK.text, background: first === i ? 'rgba(253,224,71,0.12)' : INK.panelLight }}
              aria-label={`Item ${NAMES[i]}${first === i ? ', selected' : ''}`}
            >
              {NAMES[i]}
            </button>
          ))}
        </div>
        <div className="text-center text-xs" style={{ color: INK.dim }}>
          {first === null ? 'Tap an item, then another to compare them.' : `Compare ${NAMES[first]} with…`}
        </div>
        <div className="flex flex-wrap justify-center gap-1.5 font-mono text-xs">
          {state.asked.map((q, k) => (
            <span key={k} className="rounded border px-1.5 py-0.5" style={{ borderColor: 'rgba(148,163,184,0.3)' }}>
              {q.less ? `${NAMES[q.i]} < ${NAMES[q.j]}` : `${NAMES[q.j]} < ${NAMES[q.i]}`}
            </span>
          ))}
        </div>
        <div className="h-3 w-full overflow-hidden rounded" style={{ background: INK.panel }} aria-hidden>
          <div className="h-full" style={{ width: `${(100 * Math.log2(left)) / Math.max(1, Math.log2(total))}%`, background: done ? INK.done : INK.item }} />
        </div>
        <div className="text-center text-xs" style={{ color: INK.dim }}>
          bits of uncertainty left: log₂ {left} = {Math.log2(left).toFixed(2)}
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Number of items"
          options={[3, 4, 5, 6].map((m) => ({ value: m, label: `${m} items` }))}
          value={n}
          onValueChange={restart}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => restart(n)}>Start again</ActionButton>
          <ActionButton
            disabled={done}
            onClick={() => {
              // A hint: the unresolved pair whose answer splits the orderings most evenly.
              let best: [number, number] | null = null;
              let bestScore = -1;
              for (let i = 0; i < n; i++)
                for (let j = i + 1; j < n; j++) {
                  if (known(i, j) || known(j, i)) continue;
                  const yes = state.alive.filter((r) => r[i] < r[j]).length;
                  const score = Math.min(yes, left - yes);
                  if (score > bestScore) {
                    bestScore = score;
                    best = [i, j];
                  }
                }
              if (best) setState((s) => adversaryAnswer(s, best![0], best![1]));
              setFirst(null);
            }}
          >
            Ask the most even question for me
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={left} label={`orders still possible (of ${total})`} />
          <DemoStat value={state.asked.length} label="questions asked" />
          <DemoStat value={bound} label="⌈log₂ n!⌉" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The adversary never cheats: every answer is consistent with at least one order. It simply has not decided which.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
