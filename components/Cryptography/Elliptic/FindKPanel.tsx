'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ecAdd, ecAllPoints, ecEqual, ecMultiply, type ECPoint } from '@/lib/crypto/ec';
import { bruteForceLog, doubleAndAddSteps, randomScalar, smallCurveDiscreteLog } from '@/lib/crypto/ecdsa';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { bigOrderPoint } from './ClockPanel';
import { FIG, curveModP, drawGridFrame, drawPoints, fieldGrid, markPoint, type DemoCurve } from './shared';

/**
 * Easy one way, hard the other. Alice computes Q = k·P from her secret k by double-and-add, a
 * handful of steps; Eve, who sees only P and Q, adds P to itself until she lands on Q. On a toy curve
 * she gets there quickly (and faster still with baby-step giant-step); the readouts say how both
 * costs grow for a 256-bit k.
 */

const show = (P: ECPoint) => (P === null ? 'O' : `(${P.x}, ${P.y})`);

export function FindKPanel({ c, primes, pIndex, onPIndex }: { c: DemoCurve; primes: number[]; pIndex: number; onPIndex: (i: number) => void }) {
  const p = primes[pIndex];
  const E = useMemo(() => curveModP(c, p), [c, p]);
  const points = useMemo(() => ecAllPoints(E), [E]);
  const finite = useMemo(() => points.slice(1), [points]);
  const { P, order } = useMemo(() => bigOrderPoint(E, points), [E, points]);
  const [seed, setSeed] = useState(7);
  const k = useMemo(() => (order > 2 ? randomScalar(seededRng(seed), BigInt(order)) : BigInt(1)), [seed, order]);
  const Q = useMemo(() => ecMultiply(E, k, P), [E, k, P]);
  const alice = useMemo(() => doubleAndAddSteps(E, k, P), [E, k, P]);
  const brute = useMemo(() => bruteForceLog(E, P, Q, 2 * p + 2), [E, P, Q, p]);
  const bsgs = useMemo(() => smallCurveDiscreteLog(E, P, Q, BigInt(order)), [E, P, Q, order]);

  // Eve's walk: guess j, point j·P, the points she has tried.
  const runKey = `${c.id}:${p}:${seed}`;
  const [eve, setEve] = useState<{ key: string; j: number; point: ECPoint; tried: ECPoint[] }>({ key: '', j: 1, point: null, tried: [] });
  const cur = eve.key === runKey ? eve : { key: runKey, j: 1, point: P, tried: [P] };
  const found = ecEqual(cur.point, Q);
  const [running, setRunning] = useState(false);
  const [showBsgs, setShowBsgs] = useState(false);
  const acc = useRef(0);

  const stepEve = () =>
    setEve((e) => {
      const s = e.key === runKey ? e : { key: runKey, j: 1, point: P, tried: [P] };
      if (ecEqual(s.point, Q)) return s;
      const next = ecAdd(E, s.point, P);
      return { key: runKey, j: s.j + 1, point: next, tried: [...s.tried, next] };
    });
  useAnimationLoop((dt) => {
    if (found) {
      setRunning(false);
      return;
    }
    acc.current += dt;
    // About 25 guesses a second, so the search is visible but a few hundred finish in seconds.
    while (acc.current >= 0.04) {
      acc.current -= 0.04;
      stepEve();
    }
  }, running);

  const ref = useCanvas(
    (ctx, width, height) => {
      const g = fieldGrid(width, height, p);
      drawGridFrame(ctx, g);
      drawPoints(ctx, g, finite, FIG.curve);
      drawPoints(ctx, g, cur.tried, INK.attackSoft, 1.4);
      markPoint(ctx, g, P, FIG.P, 'P');
      markPoint(ctx, g, Q, INK.public, found ? 'Q, found' : 'Q = k·P');
      if (!found && cur.point !== null) markPoint(ctx, g, cur.point, INK.attack, `${cur.j}P`, true);
    },
    [p, finite, cur, P, Q, found],
  );

  const newSecret = () => {
    setRunning(false);
    setShowBsgs(false);
    setSeed(freshSeed());
  };

  return (
    <>
      <canvas
        ref={ref}
        className="h-[380px] w-full"
        aria-label={`Eve’s search on ${c.equation} modulo ${p}: she adds P to itself, marking each guess, until she reaches Alice’s public point Q.`}
      />
      <DemoControls>
        <LabeledSlider
          label="Prime p"
          value={pIndex}
          displayValue={p}
          min={0}
          max={primes.length - 1}
          onValueChange={(i) => {
            setRunning(false);
            setShowBsgs(false);
            onPIndex(i);
          }}
        />
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={stepEve}
          onReset={() => {
            setRunning(false);
            setEve({ key: runKey, j: 1, point: P, tried: [P] });
          }}
          resetLabel="Restart Eve"
        >
          <ActionButton onClick={newSecret}>New secret k</ActionButton>
          <ActionButton onClick={() => setShowBsgs(true)} disabled={showBsgs}>
            Eve: baby steps, giant steps
          </ActionButton>
        </SimButtons>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: 'rgba(56, 189, 248, 0.45)' }}>
            <div className="mb-1 text-sm font-semibold" style={{ color: INK.plain }}>
              Alice knows k = <span style={{ color: INK.secret }}>{k.toString()}</span> = {k.toString(2)}
              <sub>2</sub>
            </div>
            <div className="mb-2 text-xs text-muted-foreground">
              Read the binary digits left to right: double for each digit, and add P for each 1.
            </div>
            <ol className="max-h-56 space-y-0.5 overflow-y-auto font-mono text-xs">
              {alice.steps.map((s, i) => (
                <li key={i} className="flex flex-wrap gap-x-2">
                  <span className="w-20 text-slate-500">{s.op === 'start' ? 'start' : s.op === 'double' ? `double (${s.bit})` : 'add P'}</span>
                  <span style={{ color: s.op === 'add' ? INK.secret : INK.text }}>{s.multiple.toString()}P</span>
                  <span className="text-slate-400">= {show(s.point)}</span>
                </li>
              ))}
            </ol>
            <div className="mt-2 text-xs">
              {alice.doublings} doublings + {alice.additions} additions = <strong>{alice.doublings + alice.additions}</strong> operations.
            </div>
          </div>
          <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: 'rgba(248, 113, 113, 0.45)' }}>
            <div className="mb-1 text-sm font-semibold" style={{ color: INK.attack }}>
              Eve sees only P = {show(P)} and Q = {show(Q)}
            </div>
            <div className="text-xs text-muted-foreground">She tries P, 2P, 3P, … until one equals Q.</div>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <DemoStat label="Eve’s guess j" value={cur.j} alarming />
              <DemoStat label="j·P" value={show(cur.point)} alarming />
            </div>
            {found && (
              <div className="mt-2 text-xs">
                Found: k = <span style={{ color: INK.attack }}>{cur.j}</span> after {cur.j - 1} additions (check: Alice’s k is {k.toString()}).
              </div>
            )}
            {showBsgs && (
              <div className="mt-2 text-xs">
                Baby-step giant-step: k = <span style={{ color: INK.attack }}>{bsgs ? bsgs.k.toString() : '—'}</span> in{' '}
                {bsgs ? `${bsgs.operations} operations (${bsgs.babySteps} baby steps stored, ${bsgs.giantSteps} giant steps)` : '— (Q is not a multiple of P)'}.
              </div>
            )}
          </div>
        </div>

        <DemoCallout>
          Here P has order {order}, so Eve needs at most {order - 1} additions; for this k, brute force takes{' '}
          {brute ? brute.additions : '—'}. Alice’s cost grows with the number of digits of k, Eve’s with its size. For a 256-bit k, Alice
          needs at most 255 doublings and 255 additions (about 384 on average), while brute force needs about 2<sup>255</sup> additions on average
          and the best known attacks on a good curve about 2<sup>128</sup>.
        </DemoCallout>
        <Legend>
          <Key colour={FIG.P}>P (public)</Key>
          <Key colour={INK.public}>Q = k·P (public)</Key>
          <Key colour={INK.secret}>k (Alice’s secret)</Key>
          <Key colour={INK.attack}>Eve’s guesses</Key>
        </Legend>
        <DemoNote>
          The secret k comes from a seeded generator so the page looks the same each visit; real keys come from a secure random generator.
          On this toy curve both of Eve’s methods finish in a blink; the same methods on a 256-bit curve would outlast the universe.
        </DemoNote>
      </DemoControls>
    </>
  );
}
