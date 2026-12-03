'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ATTACK_DELTA, ATTACK_Q, LllRun, attackEquations, bigLength, checkLwe, embeddingBasis, makeLweInstance, recoverSecret, type LweInstance } from '@/lib/crypto/lattices';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { EVE, INK, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark, NumberRow, SMALL, formatMs } from './shared';

/**
 * Demo 3, first tab: the primal attack, driven by the reader. Choose the number of unknowns n, make a
 * seeded LWE instance with a small secret (m = 2n equations, q = 97), build the embedding basis and run
 * LLL on it step by step. The bars are the lengths of the basis vectors on a log scale; when a row of
 * the form ±(e, s, 1) with small entries appears, the secret is read off it and checked.
 */

const ETA = 2;
type Speed = 'slow' | 'medium' | 'fast';
const STEPS_PER_FRAME: Record<Speed, number> = { slow: 4, medium: 40, fast: Infinity };

function AttackRun({ inst }: { inst: LweInstance }) {
  const { n, m } = inst;
  const dim = m + n + 1;
  const basis0 = useMemo(() => embeddingBasis(inst), [inst]);
  const initialLengths = useMemo(() => basis0.map(bigLength), [basis0]);
  const [run, setRun] = useState(() => new LllRun(basis0, ATTACK_DELTA));
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<Speed>('medium');
  const [, setTick] = useState(0);
  const elapsed = useRef(0);

  const advance = (budgetMs: number, maxSteps: number) => {
    const t0 = performance.now();
    let steps = 0;
    while (!run.done && steps < maxSteps && performance.now() - t0 < budgetMs) {
      run.step();
      steps++;
    }
    elapsed.current += performance.now() - t0;
    setTick((t) => t + 1);
    if (run.done) setRunning(false);
    return !run.done;
  };

  useChunkedLoop((budget) => advance(budget, STEPS_PER_FRAME[speed]), running, { budgetMs: 14 });

  const lengths = run.basis.map(bigLength);
  const recovered = run.done && !run.dependent ? recoverSecret(inst, run.basis, ETA) : null;
  const expected = Math.sqrt((m + n) * (ETA / 2) + 1);
  const shortest = Math.min(...lengths);

  const matrixRef = useCanvas(
    (ctx, w, h) => {
      const size = Math.min(w - 8, h - 22);
      const x0 = (w - size) / 2;
      const y0 = 18;
      const cell = size / dim;
      const logQ = Math.log(1 + ATTACK_Q);
      for (let i = 0; i < dim; i++) {
        const row = run.basis[i];
        for (let j = 0; j < dim; j++) {
          const v = Number(row[j]);
          if (v === 0) continue;
          const t = Math.min(1, Math.log(1 + Math.abs(v)) / logQ);
          ctx.globalAlpha = 0.25 + 0.75 * t;
          ctx.fillStyle = v > 0 ? INK.lattice : INK.secret;
          ctx.fillRect(x0 + j * cell, y0 + i * cell, Math.max(0.6, cell - (cell > 4 ? 0.5 : 0)), Math.max(0.6, cell - (cell > 4 ? 0.5 : 0)));
        }
      }
      ctx.globalAlpha = 1;
      if (recovered) {
        ctx.strokeStyle = INK.attack;
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 - 2, y0 + recovered.row * cell - 1, size + 4, cell + 2);
      }
      label(ctx, `the ${dim} × ${dim} basis, one row per vector`, w / 2, 8, INK.text, 'center', SMALL);
    },
    [run, run.steps, recovered, dim],
  );

  const barsRef = useCanvas(
    (ctx, w, h) => {
      const left = 34;
      const right = 8;
      const top = 18;
      const bottom = 20;
      const maxLen = Math.max(...initialLengths, ...lengths, 10);
      const logMax = Math.log10(maxLen * 1.2);
      const y = (len: number) => top + (h - top - bottom) * (1 - Math.log10(Math.max(1, len)) / logMax);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const t of [1, 10, 100, 1000]) {
        if (Math.log10(t) > logMax) continue;
        ctx.beginPath();
        ctx.moveTo(left, y(t));
        ctx.lineTo(w - right, y(t));
        ctx.stroke();
        label(ctx, `${t}`, left - 4, y(t), INK.dim, 'right', SMALL);
      }
      const bw = (w - left - right) / dim;
      const pos = run.done ? -1 : run.position;
      for (let i = 0; i < dim; i++) {
        const top_ = y(lengths[i]);
        ctx.fillStyle = recovered && i === recovered.row ? INK.attack : i === pos || i === pos - 1 ? INK.changed : INK.lattice;
        ctx.globalAlpha = recovered && i === recovered.row ? 1 : 0.8;
        ctx.fillRect(left + i * bw + (bw > 3 ? bw * 0.12 : 0), top_, Math.max(0.8, bw > 3 ? bw * 0.76 : bw), h - bottom - top_);
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.strokeStyle = INK.attack;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(left, y(expected));
      ctx.lineTo(w - right, y(expected));
      ctx.stroke();
      ctx.restore();
      label(ctx, `expected length of the hidden (e, s, 1): about ${expected.toFixed(1)}`, w - right, y(expected) + 10, INK.attack, 'right', SMALL);
      label(ctx, 'length of each basis vector (log scale)', left, 8, INK.text, 'left', SMALL);
    },
    [run, run.steps, recovered, initialLengths],
  );

  const reset = () => {
    setRunning(false);
    elapsed.current = 0;
    setRun(new LllRun(basis0, ATTACK_DELTA));
  };

  const correct = recovered ? recovered.s.every((x, i) => x === inst.s[i]) : false;

  return (
    <>
      <Dark>
        <div className="grid gap-3 sm:grid-cols-2">
          <canvas ref={matrixRef} className="h-[280px] w-full rounded-md" aria-label="The embedding basis as a grid of coloured cells" />
          <canvas ref={barsRef} className="h-[280px] w-full rounded-md" aria-label="The length of each basis vector, on a log scale" />
        </div>
        <Legend>
          <Key colour={INK.lattice}>positive entries and vector lengths</Key>
          <Key colour={INK.secret}>negative entries</Key>
          <Key colour={INK.changed}>the pair LLL is comparing</Key>
          <Key colour={INK.attack}>the short vector that gives the secret away</Key>
        </Legend>
        <div className="space-y-1 rounded-lg border border-slate-700 p-3 text-xs text-slate-300">
          <div>
            <span style={{ color: EVE.colour }}>{EVE.name}</span> sees only A ({m} × {n} numbers mod {ATTACK_Q}) and b. The basis rows are {m} copies of {ATTACK_Q}·(unit
            vector), one row (−column of A, unit vector) per unknown, and (b, 0, 1). Since b − As = e mod {ATTACK_Q}, the combination with coefficients s gives the
            vector (e, s, 1), whose entries are all between −{ETA} and {ETA}.
          </div>
          {recovered ? (
            <>
              <NumberRow label="secret read off the red row:" values={recovered.s} colour={INK.attack} />
              <NumberRow label="the real secret, revealed to check:" values={inst.s} colour={INK.secret} />
              <div style={{ color: checkLwe(inst, recovered.s, recovered.e) && correct ? INK.public : INK.attack }}>
                {checkLwe(inst, recovered.s, recovered.e) && correct ? 'A·s + e ≡ b (mod q) holds with the recovered s and e: the secret is broken.' : 'The check failed.'}
              </div>
            </>
          ) : run.done ? (
            <div style={{ color: INK.attack }}>
              LLL finished, but no row has the form ±(e, s, 1) with small entries: the shortest vector it found has length {shortest.toFixed(1)}, against about{' '}
              {expected.toFixed(1)} for the hidden one. The attack failed at this size.
            </div>
          ) : null}
        </div>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => (run.done ? reset() : setRunning((v) => !v))} onStep={() => advance(1000, 1)} onReset={reset} />
          <OptionGroup<Speed>
            aria-label="Speed"
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'medium', label: 'Medium' },
              { value: 'fast', label: 'Fast' },
            ]}
            value={speed}
            onValueChange={setSpeed}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${dim}`} label={`lattice dimension, m + n + 1`} />
          <DemoStat value={run.steps.toLocaleString('en-GB')} label="LLL steps" />
          <DemoStat value={run.swaps.toLocaleString('en-GB')} label="swaps" />
          <DemoStat value={shortest.toFixed(1)} label="shortest vector so far" tone="teal" />
          <DemoStat value={formatMs(run.steps ? elapsed.current : null)} label="computing time" />
        </div>
        <DemoCallout>
          {recovered
            ? `Broken: after ${run.steps.toLocaleString('en-GB')} steps and ${run.swaps.toLocaleString('en-GB')} swaps, a vector of length ${bigLength(run.basis[recovered.row]).toFixed(1)} appeared, and it is (e, s, 1). Try a larger n.`
            : run.done
              ? `At n = ${n} LLL’s guarantee is too weak: it finds vectors only within a factor that grows exponentially with the dimension of the shortest, and the hidden vector is no longer short enough to stand out. A stronger reduction (BKZ) would be needed.`
              : run.steps === 0
                ? 'Press Play. LLL repeatedly makes each vector shorter using the ones before it and swaps neighbours that are out of order; watch the bars come down.'
                : `Working: comparing vectors ${run.position} and ${run.position + 1}. The long q-rows and A-rows are being traded for shorter combinations.`}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

export function AttackPanel() {
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(3);
  const inst = useMemo(() => makeLweInstance(seededRng(seed * 1000 + n), n, attackEquations(n), ATTACK_Q, ETA), [n, seed]);
  return (
    <>
      <DemoControls className="border-t-0">
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Unknowns n (with m = 2n equations, q = 97)" value={n} displayValue={`n = ${n}`} min={4} max={48} step={4} onValueChange={setN} />
          <div className="flex items-end">
            <ActionButton onClick={() => setSeed(freshSeed())}>New instance</ActionButton>
          </div>
        </div>
        <DemoNote>
          The secret and errors are small, between −2 and 2, as in Kyber. Up to about n = 36 LLL finds the secret within a few seconds; from n = 40 it finishes but
          fails. ML-KEM-512 hides its secret in a lattice problem with n·k = 512 unknowns.
        </DemoNote>
      </DemoControls>
      <AttackRun key={`${n}-${seed}`} inst={inst} />
    </>
  );
}
