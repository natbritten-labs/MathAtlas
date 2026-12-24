'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SMALL_CODE, convEncode, traceBack, transition, viterbiTrace } from '@/lib/codes/convolutional';
import { Board, Caption, Cells, Key, PixelSvg, linear, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const CODE = SMALL_CODE;
const MESSAGE = 8;

/** The four-state trellis: every path is a possible message, and only the best path into each state is kept. */
export function ViterbiPaths() {
  const [message, setMessage] = useState([1, 0, 1, 1, 0, 0, 1, 0]);
  const [hits, setHits] = useState<ReadonlySet<number>>(new Set([3, 10]));
  const [step, setStep] = useState(6);
  const sent = useMemo(() => convEncode(CODE, message), [message]);
  const got = sent.map((b, i) => (hits.has(i) ? b ^ 1 : b));
  const steps = sent.length / 2;
  const key = got.join('');
  const trace = useMemo(() => viterbiTrace(CODE, Array.from(key, (c) => (c === '1' ? -1 : 1))), [key]);
  const at = Math.min(step, steps);
  const finished = at === steps;
  const ends = finished ? [0] : [0, 1, 2, 3].filter((s) => Number.isFinite(trace.cost[at][s]));
  const paths = ends.map((s) => ({ s, ...traceBack(CODE, trace, at, s), cost: trace.cost[at][s] }));
  const best = paths.reduce((a, b) => (b.cost < a.cost ? b : a));
  // How far back all the survivors agree.
  let agreed = 0;
  while (agreed < at && paths.every((p) => p.states[agreed + 1] === paths[0].states[agreed + 1])) agreed++;
  const decoded = best.bits.slice(0, MESSAGE);
  const right = finished && decoded.every((b, i) => b === message[i]);

  return (
    <DemoFrame>
      <Board>
        <div>
          <Caption>Message, then the pairs that arrive. Press a bit to change the message, or a pulse to flip it.</Caption>
          <div className="mt-1 space-y-2">
            <Cells label="Message bits" size={26} cells={message.map((b, i) => ({ text: b, colour: INK.data, label: `Message bit ${i + 1}: ${b}. Press to change.` }))} onPick={(i) => setMessage((m) => m.map((b, j) => (i === j ? b ^ 1 : b)))} />
            <Cells label="Received bits, two for each step" size={26} columns={10} cells={got.map((b, i) => ({ text: b, colour: INK.check, fill: hits.has(i) ? INK.hit : undefined, dim: i >= 2 * at, label: `Step ${(i >> 1) + 1}, bit ${(i % 2) + 1}: ${b}${hits.has(i) ? ', flipped' : ''}. Press to flip.` }))} onPick={(i) => setHits((old) => { const next = new Set(old); if (!next.delete(i)) next.add(i); return next; })} />
          </div>
        </div>
        <PixelSvg height={204} label={`Trellis after ${at} of ${steps} steps. ${paths.length} surviving paths; the best has ${best.cost} mismatches.`}>
          {(w) => {
            const x = linear(0, steps, 40, w - 14);
            const y = (s: number) => 24 + s * 52;
            return (
              <>
                {[0, 1, 2, 3].map((s) => <text key={s} x={6} y={y(s) + 4} fontSize={12} fontFamily="monospace" fill={INK.dim}>{s.toString(2).padStart(2, '0')}</text>)}
                {Array.from({ length: at }, (_, t) => [0, 1, 2, 3].filter((s) => Number.isFinite(trace.cost[t][s])).flatMap((s) => [0, 1].map((b) => {
                  const to = transition(CODE, s, b).next;
                  return <line key={`${t}-${s}-${b}`} x1={x(t)} y1={y(s)} x2={x(t + 1)} y2={y(to)} stroke={INK.faint} strokeWidth={1} strokeDasharray={b ? '4 3' : undefined} />;
                })))}
                {paths.map((p) => p.states.slice(1).map((s, t) => <line key={`${p.s}-${t}`} x1={x(t)} y1={y(p.states[t])} x2={x(t + 1)} y2={y(s)} stroke={p === best ? (finished && !right ? INK.fooled : INK.fixed) : INK.data} strokeWidth={p === best ? 4 : 2} opacity={p === best ? 1 : 0.75} />))}
                {Array.from({ length: steps + 1 }, (_, t) => [0, 1, 2, 3].map((s) => <circle key={`${t}-${s}`} cx={x(t)} cy={y(s)} r={t === at && Number.isFinite(trace.cost[t][s]) ? 11 : 3} fill={t === at && Number.isFinite(trace.cost[t][s]) ? INK.background : INK.axis} stroke={t === at && Number.isFinite(trace.cost[t][s]) ? INK.text : 'none'} />))}
                {[0, 1, 2, 3].map((s) => Number.isFinite(trace.cost[at][s]) && <text key={s} x={x(at)} y={y(s) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.text}>{trace.cost[at][s]}</text>)}
              </>
            );
          }}
        </PixelSvg>
        <Caption>Each column is a step. The four rows are what the sender remembers: its last two bits.</Caption>
        <Key items={[[INK.fixed, 'best path so far'], [INK.data, 'best paths to the other states'], [INK.faint, 'other moves the sender could have made'], [INK.hit, 'flipped on the way'], ...(finished && !right ? [[INK.fooled, 'chosen path, which is wrong'] as const] : [])]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Steps received" value={at} displayValue={`${at} of ${steps}`} min={1} max={steps} onValueChange={setStep} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setHits(new Set([3, 10]))}>Two flips, far apart</ActionButton>
          <ActionButton onClick={() => setHits(new Set([4, 5, 7]))}>Three, close together</ActionButton>
          <ActionButton onClick={() => setHits(new Set())}>Undo all damage</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={(2 ** Math.min(at, MESSAGE)).toLocaleString('en-US')} label="messages possible so far" />
          <DemoStat value={paths.length} label="paths kept" tone="emerald" />
          <DemoStat value={agreed} label="steps all of them agree on" />
        </div>
        <DemoCallout tone={finished ? (right ? 'emerald' : 'amber') : undefined}>
          {finished
            ? right
              ? `The path that fits best, with ${plural(best.cost, 'mismatch', 'mismatches')}, spells ${decoded.join('')}: the message, exactly.`
              : `The best-fitting path has ${plural(best.cost, 'mismatch', 'mismatches')}, ${best.cost < hits.size ? 'fewer than' : 'no more than'} the true one, and spells ${decoded.join('')} instead of ${message.join('')}. Flips close together are this code’s weakness.`
            : `The number in each circle counts mismatches on the best way to get there. Any worse way to the same state can be forgotten, because whatever comes next would cost both the same. ${agreed ? `All survivors already agree on the first ${plural(agreed, 'step')}.` : ''}`}
        </DemoCallout>
        <DemoNote>The sender turns each message bit into two pulses that also depend on the two bits before it. Two zeros at the end bring it back to 00. Voyager’s version remembered six bits, so its chart has 64 rows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
