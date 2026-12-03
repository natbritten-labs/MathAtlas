'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitMatrix, eliminateGF2 } from '@/lib/crypto/factoring';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { Dark } from './shared';
import type { SieveRun } from './TheSieve';

/**
 * The exponent vectors mod 2 as a bit matrix: one row per relation, one column for the sign and
 * one per prime of the factor base. A product of values is a square exactly when its rows add up
 * to zero mod 2, so Gaussian elimination over GF(2) finds the squares: each column picks a pivot
 * row and adds it (XOR) to every other row with a 1 there. Rows that end all zero are dependencies.
 */

const CELL = 12;
const TOP = 26;
const LEFT = 26;

export function MatrixPanel({ run }: { run: SieveRun }) {
  const { relations, base } = run.qs.state;
  const cols = base.length + 1;
  const result = useMemo(
    () =>
      eliminateGF2(
        bitMatrix(
          relations.map((r) => r.exponents),
          cols,
        ),
        true,
      ),
    [relations, cols],
  );
  const original = useMemo(() => bitMatrix(relations.map((r) => r.exponents), cols).data, [relations, cols]);
  const steps = result.steps;
  const [s, setS] = useState(0); // columns processed
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const perStep = 0.55;
  const done = s >= steps.length;

  useAnimationLoop((dt) => {
    let t = clock + dt;
    let next = s;
    while (t >= perStep && next < steps.length) {
      t -= perStep;
      next++;
    }
    setClock(t);
    if (next !== s) setS(next);
    if (next >= steps.length) setRunning(false);
  }, running && steps.length > 0);

  const restart = (play: boolean) => {
    setS(0);
    setClock(0);
    setRunning(play);
  };

  const data = s === 0 ? original : (steps[s - 1].snapshot ?? original);
  const step = s > 0 ? steps[s - 1] : null;
  const pivots = new Set(steps.slice(0, s).map((st) => st.pivot).filter((p): p is number => p !== null));
  const zeroRows = done ? new Set(relations.map((_, r) => r).filter((r) => !pivots.has(r))) : new Set<number>();
  const firstDep = result.dependencies[0] ?? null;
  const rows = relations.length;
  const height = TOP + rows * CELL + 8;

  const ref = useCanvas(
    (ctx, w) => {
      const cell = Math.min(CELL, (w - LEFT - 6) / cols);
      // Column headers: −1 then the primes.
      const headerEvery = cell >= 11 ? 1 : 2;
      for (let c = 0; c < cols; c++) {
        if (c % headerEvery !== 0 && c !== 0) continue;
        const text = c === 0 ? '−1' : String(base[c - 1].p);
        ctx.save();
        ctx.translate(LEFT + (c + 0.5) * cell, TOP - 4);
        ctx.rotate(-Math.PI / 3);
        ctx.font = '9px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = step && step.col === c ? INK.key : INK.dim;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }
      for (let r = 0; r < rows; r++) {
        const y = TOP + r * CELL;
        const isPivotNow = step && step.pivot === r;
        const wasXored = step && step.xored.includes(r);
        const isZero = zeroRows.has(r);
        if (isZero) {
          ctx.fillStyle = 'rgba(248, 113, 113, 0.18)';
          ctx.fillRect(LEFT - 2, y, cols * cell + 4, CELL);
        }
        label(ctx, String(r + 1), LEFT - 5, y + CELL / 2, isZero ? INK.attack : pivots.has(r) ? INK.dim : INK.muted, 'right', '9px ui-sans-serif, system-ui, sans-serif');
        for (let c = 0; c < cols; c++) {
          const bit = (data[r][c >>> 5] >>> (c & 31)) & 1;
          ctx.fillStyle = bit ? (wasXored ? INK.changed : INK.bitOn) : INK.bitOff;
          ctx.fillRect(LEFT + c * cell + 0.5, y + 0.5, cell - 1.5, CELL - 1.5);
        }
        if (isPivotNow) {
          ctx.strokeStyle = INK.key;
          ctx.lineWidth = 2;
          ctx.strokeRect(LEFT - 1, y, cols * cell + 1, CELL);
        }
      }
      if (step) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(LEFT + step.col * cell, TOP - 1, cell, rows * CELL + 1);
      }
    },
    [data, s, zeroRows.size, cols, rows],
  );

  return (
    <>
      <Dark>
        <div className="relative overflow-x-auto">
          <canvas ref={ref} className="w-full rounded-md" style={{ height, minWidth: LEFT + cols * 8 + 8 }} aria-label="The exponent vectors mod 2 as a bit matrix during Gaussian elimination" />
        </div>
        <Legend>
          <Key colour={INK.bitOn}>1: odd exponent</Key>
          <Key colour={INK.key}>current column and its pivot row</Key>
          <Key colour={INK.changed}>row just changed by adding the pivot</Key>
          <Key colour={INK.attack}>all-zero row: a dependency</Key>
        </Legend>
        <div className="text-xs text-slate-300">
          {!step && 'Each row is one relation; a 1 means that prime appears to an odd power. Press Play to eliminate.'}
          {step && !done &&
            (step.pivot !== null
              ? `Column ${step.col === 0 ? '−1' : base[step.col - 1].p}: pivot is row ${step.pivot + 1}, added to ${step.xored.length} other row${step.xored.length === 1 ? '' : 's'}.`
              : `Column ${step.col === 0 ? '−1' : base[step.col - 1].p}: no unused row has a 1 here, so nothing to do.`)}
          {done &&
            (firstDep
              ? `${result.dependencies.length} rows ended all zero. The first is the sum of relations ${firstDep.map((r) => r + 1).join(', ')}: their values multiply to a perfect square.`
              : 'No row ended all zero: there are not more relations than columns.')}
        </div>
      </Dark>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && done) restart(true);
            else setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setS((v) => (v >= steps.length ? 0 : v + 1));
          }}
          onReset={() => restart(false)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={rows} label="rows (relations)" />
          <DemoStat value={cols} label="columns (sign and primes)" />
          <DemoStat value={pivots.size} label="pivots so far" />
          <DemoStat value={done ? result.dependencies.length : '…'} label="dependencies (zero rows)" tone="rose" />
        </div>
        <DemoCallout>
          With more rows than columns, some rows must add up to zero: that is why the sieve collects a few more relations than primes. Each dependency is a set of
          relations whose product is a square, and each has about an even chance of splitting n.
        </DemoCallout>
        <DemoNote>
          Adding rows mod 2 is the bitwise XOR ⊕, so a row is stored as a string of bits and a whole row is added in a few machine instructions. Record
          factorisations solve the same problem with tens of millions of rows.
        </DemoNote>
      </DemoControls>
    </>
  );
}
