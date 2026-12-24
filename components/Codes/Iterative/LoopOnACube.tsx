'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { noisyVoltages } from '@/lib/codes/channel';
import { beliefRound, cubeGraph, decide, failingChecks, startBeliefs, type BeliefState } from '@/lib/codes/ldpc';
import { makeRng } from '@/lib/codes/random';
import { Board, Key, PixelSvg, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const GRAPH = cubeGraph();
/** The loop that was sent: six edges that go all the way round the cube. */
const SENT = [...'011011001100'].map(Number);
const ROUNDS = 8;
/** Corner v of the cube on a unit square: two bits give the face, the third pushes it back. */
const corner = (v: number): [number, number] => [0.06 + 0.58 * (v & 1) + 0.3 * ((v >> 2) & 1), 0.94 - 0.58 * ((v >> 1) & 1) - 0.3 * ((v >> 2) & 1)];
const NAMES = 'ABCDEFGH';
const signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`;

/** Belief propagation on a graph small enough to follow by eye: bits are the edges of a cube, checks its corners. */
export function LoopOnACube() {
  const [noise, setNoise] = useState(8);
  const [seed, setSeed] = useState(2);
  const [flipped, setFlipped] = useState<ReadonlySet<number>>(new Set());
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState(8);
  const heard = useMemo(() => {
    const sigma = noise / 10;
    return noisyVoltages(SENT, sigma, makeRng(seed)).map((v, i) => ((flipped.has(i) ? -v : v) * 2) / sigma ** 2);
  }, [flipped, noise, seed]);
  const history = useMemo(() => {
    const out: BeliefState[] = [startBeliefs(GRAPH, heard)];
    for (let r = 0; r < ROUNDS; r++) out.push(beliefRound(GRAPH, heard, out[r]));
    return out;
  }, [heard]);
  const { belief, toBit } = history[round];
  const word = decide(belief);
  const objecting = failingChecks(GRAPH, word);
  const wrong = word.filter((b, i) => b !== SENT[i]).length;
  const loud = Math.max(4, ...belief.map(Math.abs));
  const ends = GRAPH.bits;
  const change = (f: () => void) => {
    f();
    setRound(0);
  };
  const edgeColour = (i: number) => (word[i] !== SENT[i] ? INK.hit : word[i] ? INK.data : INK.axis);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(400, w * 0.96)} label={`A cube with twelve edges. ${plural(wrong, 'edge')} wrong and ${plural(objecting.length, 'corner')} objecting after ${plural(round, 'round')}.`}>
          {(w, h) => {
            const size = Math.min(w, h) - 28;
            const at = (v: number) => {
              const [x, y] = corner(v);
              return [(w - size) / 2 + x * size, (h - size) / 2 + y * size] as const;
            };
            return (
              <>
                {ends.map(([a, b], i) => {
                  const [x1, y1] = at(a);
                  const [x2, y2] = at(b);
                  // Labels sit off the middle so that crossing edges do not hide each other's.
                  const t = i % 2 ? 0.62 : 0.4;
                  const lx = x1 + (x2 - x1) * t;
                  const ly = y1 + (y2 - y1) * t;
                  const strength = Math.min(1, Math.abs(belief[i]) / loud);
                  return (
                    <g key={i} onClick={() => setPick(i)} style={{ cursor: 'pointer' }}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={26} />
                      {pick === i && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.picked} strokeWidth={13} opacity={0.35} />}
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={edgeColour(i)} strokeWidth={word[i] ? 7 : 2.5} opacity={0.35 + 0.65 * strength} strokeLinecap="round" />
                      <rect x={lx - 18} y={ly - 9} width={36} height={18} rx={4} fill={INK.background} stroke={pick === i ? INK.picked : INK.faint} />
                      <text x={lx} y={ly + 4} textAnchor="middle" fontSize={12} fill={edgeColour(i) === INK.axis ? INK.text : edgeColour(i)}>{signed(belief[i])}</text>
                    </g>
                  );
                })}
                {Array.from({ length: 8 }, (_, v) => {
                  const [x, y] = at(v);
                  return (
                    <g key={v}>
                      <circle cx={x} cy={y} r={12} fill={objecting.includes(v) ? INK.hit : INK.fixed} />
                      <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.background}>{NAMES[v]}</text>
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'thick: thought to be in the loop'], [INK.axis, 'thin: thought to be out of it'], [INK.hit, 'wrong edge, or objecting corner'], [INK.fixed, 'satisfied corner']]} />
        <p className="rounded p-2 text-sm" style={{ background: INK.panel }}>
          <span style={{ color: INK.picked }}>Edge {ends[pick].map((c) => NAMES[c]).join('')}</span>
          {`: heard ${signed(heard[pick])}`}
          {round > 0 && ends[pick].map((c) => `, corner ${NAMES[c]} says ${signed(toBit[c][GRAPH.checks[c].indexOf(pick)])}`).join('')}
          {`. ${round ? 'Total' : 'No corner has spoken yet. For now'} ${signed(belief[pick])}, so ${belief[pick] < 0 ? 'in' : 'out'}.`}
        </p>
      </Board>
      <DemoControls>
        <LabeledSlider label="Rounds of talking" value={round} displayValue={`${round} of ${ROUNDS}`} min={0} max={ROUNDS} onValueChange={setRound} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Edge you are looking at" value={pick + 1} displayValue={ends[pick].map((c) => NAMES[c]).join('')} min={1} max={12} onValueChange={(v) => setPick(v - 1)} />
          <LabeledSlider label="Noise, compared with the signal" value={noise} displayValue={(noise / 10).toFixed(1)} min={3} max={20} onValueChange={(v) => change(() => setNoise(v))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={round === ROUNDS} onClick={() => setRound((r) => Math.min(ROUNDS, r + 1))}>One more round</ActionButton>
          <ActionButton onClick={() => change(() => setFlipped((s) => { const n = new Set(s); if (!n.delete(pick)) n.add(pick); return n; }))}>Reverse what this edge heard</ActionButton>
          <ActionButton onClick={() => change(() => { setSeed((s) => s + 1); setFlipped(new Set()); })}>Fresh noise</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${wrong} of 12`} label="edges judged wrongly" tone={wrong ? 'rose' : 'emerald'} />
          <DemoStat value={`${objecting.length} of 8`} label="corners objecting" tone={objecting.length ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={objecting.length ? undefined : wrong ? 'amber' : 'emerald'}>
          {objecting.length
            ? round === 0
              ? `Going by the noisy signal alone, ${plural(objecting.length, 'corner')} ${objecting.length === 1 ? 'has' : 'have'} an odd number of loop edges, which is impossible for a closed loop. Let them talk.`
              : `After ${plural(round, 'round')}, ${plural(objecting.length, 'corner')} still ${objecting.length === 1 ? 'objects' : 'object'}. ${round === ROUNDS ? 'The opinions have not settled into a loop, so the decoder reports failure.' : 'Edges with weak opinions give way first.'}`
            : wrong
              ? `Every corner is satisfied, but this is a different loop from the one sent: ${wrong} edges differ. The noise made a wrong loop look better, and nothing on the cube can reveal it.`
              : round === 0
                ? 'The noise did no harm this time. Reverse what an edge heard, or ask for fresh noise.'
                : `Every corner is satisfied and this is the loop that was sent. No edge or corner ever saw the whole cube. Each spoke only to its neighbours.`}
        </DemoCallout>
        <DemoNote>A positive number favours “out of the loop”, a negative one “in”, and size is confidence (a log-likelihood ratio). A corner has three edges and must have an even number in the loop, so what it says to one edge depends on the other two.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
