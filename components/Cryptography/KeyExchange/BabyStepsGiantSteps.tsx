'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { formatBig, modPow } from '@/lib/crypto/bigint';
import { bruteForceLog, bsgsSearch, log2Big, type BruteForceSearch, type BsgsSearch } from '@/lib/crypto/discrete-log';
import { freshSeed, randomBelow, seededRng } from '@/lib/crypto/random';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { RacePlot, type RaceResult } from './RacePlot';
import { safeGroup, type AttackGroup } from './groups';

/**
 * Eve's attack on a small group, two ways at once. Brute force tries x = 0, 1, 2, …; Shanks's
 * baby-step giant-step stores gʲ for j < m = ⌈√n⌉ and then looks up h·g^(−im) for i = 0, 1, …
 * Both get the same number of operations per second until baby-step giant-step finishes; then brute
 * force is fast-forwarded at full speed, up to a cap. The circle is the n exponents 0 … n − 1: the
 * baby steps cover the first m of them, and giant step i asks whether x is in the block
 * [im, im + m). Eve never sees x on the circle; it is drawn only once found.
 */

const SIZES = [
  { bits: 10, label: 'p ≈ 10^3' },
  { bits: 17, label: 'p ≈ 10^5' },
  { bits: 24, label: 'p ≈ 10^7' },
  { bits: 30, label: 'p ≈ 10^9' },
  { bits: 40, label: 'p ≈ 10^12' },
];

/** Brute force stops here even if it has not found x (it would take minutes more). */
const BRUTE_CAP = 20_000_000;
/** Seconds the baby-step giant-step run is spread over while racing. */
const RACE_SECONDS = 8;
const CELLS = 48;

interface Run {
  group: AttackGroup;
  x: bigint;
  h: bigint;
  bsgs: BsgsSearch;
  brute: BruteForceSearch;
  /** Brute-force tries when baby-step giant-step finished. */
  bruteAtBsgsDone: number | null;
  carry: number;
}

function makeRun(bits: number, seed: number): Run {
  const group = safeGroup(bits);
  const x = randomBelow(seededRng(seed * 104729 + bits), group.n);
  const h = modPow(group.g, x, group.p);
  const limit = Number(group.n < BigInt(BRUTE_CAP) ? group.n : BigInt(BRUTE_CAP));
  return {
    group,
    x,
    h,
    bsgs: bsgsSearch(group.g, h, group.p, group.n, CELLS)!,
    brute: bruteForceLog(group.g, h, group.p, limit),
    bruteAtBsgsDone: null,
    carry: 0,
  };
}

/** Operations per second while racing, so that baby-step giant-step takes about RACE_SECONDS. */
function raceRate(run: Run): number {
  return Math.max(4, Math.ceil((2 * run.bsgs.m) / RACE_SECONDS));
}

function advance(run: Run, ops: number) {
  if (!run.bsgs.done) {
    // Brute force gets exactly as many operations as baby-step giant-step used.
    const before = run.bsgs.operations;
    run.bsgs.step(ops);
    run.brute.step(run.bsgs.operations - before);
    if (run.bsgs.done) run.bruteAtBsgsDone = run.brute.tries;
  }
}

function finished(run: Run): RaceResult {
  return {
    bits: run.group.bits,
    log2n: log2Big(run.group.n),
    bsgsOps: run.bsgs.operations,
    bruteTries: run.brute.found !== null ? run.brute.tries : null,
  };
}

function initialState() {
  // The default run is played to the end on first paint (it is tiny), so the point shows at once.
  const run = makeRun(10, 1);
  while (!run.bsgs.done) advance(run, 1);
  while (run.brute.step(1024));
  return { run, history: [finished(run)] };
}

export function BabyStepsGiantSteps() {
  const [state, setState] = useState(initialState);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const { run, history } = state;
  const { group, bsgs, brute } = run;
  const rate = raceRate(run);
  const done = bsgs.done && brute.done;

  const record = (r: Run) => {
    const result = finished(r);
    setState((s) => (s.run !== r ? s : { run: r, history: [...s.history.filter((h) => h.bits !== result.bits), result] }));
  };

  useAnimationLoop((dt) => {
    if (!bsgs.done) {
      const budget = rate * dt + run.carry;
      const ops = Math.floor(budget);
      run.carry = budget - ops;
      advance(run, ops);
    } else if (!brute.done) {
      // Fast-forward: as many tries as fit in about 8 ms of this frame.
      const start = performance.now();
      while (performance.now() - start < 8 && brute.step(4096));
    }
    if (bsgs.done && brute.done) {
      setRunning(false);
      record(run);
    }
    setTick((t) => (t + 1) % 1_000_000);
  }, running && !done);

  const restart = (bits: number, seed: number, play: boolean) => {
    setState((s) => ({ run: makeRun(bits, seed), history: s.history }));
    setRunning(play);
  };

  const step = () => {
    const n = Math.max(1, Math.round(rate / 10));
    if (!bsgs.done) advance(run, n);
    else brute.step(Math.max(n, 4096));
    if (bsgs.done && brute.done) record(run);
    setTick((t) => (t + 1) % 1_000_000);
  };

  const n = group.n;
  const m = bsgs.m;
  const found = bsgs.found;
  const check = found !== null ? modPow(group.g, found, group.p) : null;
  const hitJ = bsgs.hit?.j ?? null;

  const circleRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const R = Math.min(width / 2 - 36, height / 2 - 30);
      const nNum = Number(n);
      const angle = (e: number) => -Math.PI / 2 + (2 * Math.PI * e) / nNum;
      const ring = (radius: number, from: number, to: number, colour: string, w: number, minArc = 0.012) => {
        if (to <= from) return;
        let a0 = angle(from);
        let a1 = angle(Math.min(to, nNum));
        if (a1 - a0 < minArc) a1 = a0 + minArc;
        if (a1 - a0 >= 2 * Math.PI - 1e-9) {
          a0 = -Math.PI / 2;
          a1 = a0 + 2 * Math.PI;
        }
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, a0, a1);
        ctx.stroke();
        ctx.restore();
      };
      // The track: every exponent 0 … n − 1.
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const radius of [R, R - 16, R - 32]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      // Outer ring: blocks covered by giant steps.
      const covered = Math.min(nNum, bsgs.giantSteps * m);
      ring(R, 0, covered, INK.attackSoft, 12);
      if (bsgs.phase === 'giant' || bsgs.phase === 'found') {
        const i = bsgs.phase === 'found' ? bsgs.hit!.i : bsgs.giantSteps;
        ring(R, i * m, (i + 1) * m, bsgs.phase === 'found' ? INK.attack : 'rgba(248, 113, 113, 0.6)', 12, 0.03);
      }
      // Middle ring: the baby-step table, exponents 0 … m − 1.
      ring(R - 16, 0, bsgs.babySteps, INK.key, 10, 0.02);
      // Inner ring: brute force so far.
      ring(R - 32, 0, brute.tries, INK.measured, 8, brute.tries > 0 ? 0.01 : 0);
      // Markers.
      label(ctx, '0', cx, cy - R - 14, INK.dim, 'center');
      label(ctx, `n/2`, cx, cy + R + 14, INK.dim, 'center');
      if (found !== null) {
        const a = angle(Number(found));
        const px = cx + Math.cos(a) * (R + 14);
        const py = cy + Math.sin(a) * (R + 14);
        ctx.save();
        ctx.strokeStyle = INK.secret;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = INK.attack;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      // Centre readout.
      const pct = (v: number) => {
        const f = (100 * v) / nNum;
        return f >= 1 || f === 0 ? `${f.toFixed(0)}%` : f >= 0.01 ? `${f.toFixed(2)}%` : '<0.01%';
      };
      label(ctx, `giant steps cover ${pct(covered)}`, cx, cy - 18, INK.attack, 'center', '11px ui-sans-serif, system-ui, sans-serif');
      label(ctx, `table: ${pct(bsgs.babySteps)}`, cx, cy, INK.key, 'center', '11px ui-sans-serif, system-ui, sans-serif');
      label(ctx, `brute force: ${pct(brute.tries)}`, cx, cy + 18, INK.measured, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    },
    [run, bsgs.operations, brute.tries, n, m, found],
  );

  const cells = bsgs.firstEntries;
  const phaseText =
    bsgs.phase === 'baby'
      ? `Baby steps: storing g^j mod p for j = 0 … ${m - 1} (${bsgs.babySteps.toLocaleString('en-US')} so far).`
      : bsgs.phase === 'giant'
        ? `Giant steps: looking up h·g^(−${m.toLocaleString('en-US')}i) in the table, i = ${bsgs.giantSteps.toLocaleString('en-US')} next.`
        : bsgs.phase === 'found'
          ? `Hit: giant step i = ${bsgs.hit!.i.toLocaleString('en-US')} landed on table entry j = ${bsgs.hit!.j.toLocaleString('en-US')}, so x = im + j.`
          : 'No giant step hit the table: h is not a power of g.';

  const bruteText =
    brute.found !== null
      ? `Brute force found x after ${brute.tries.toLocaleString('en-US')} tries.`
      : brute.done
        ? `Brute force stopped at its cap of ${brute.tries.toLocaleString('en-US')} tries without finding x; it would need up to ${formatBig(n, 16)} tries, about half that on average.`
        : bsgs.done
          ? `Brute force is now fast-forwarded: ${brute.tries.toLocaleString('en-US')} tries so far.`
          : `Brute force: ${brute.tries.toLocaleString('en-US')} tries so far, at the same pace.`;

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[3fr_2fr]">
        <canvas
          ref={circleRef}
          className="h-[340px] w-full bg-background"
          role="img"
          aria-label="A circle of all the exponents from 0 to n − 1. The outer ring fills as giant steps check blocks of m exponents, the middle ring is the baby-step table of the first m exponents, and the inner ring creeps forward as brute force tries exponents one by one."
        />
        <RacePlot history={history} current={done ? null : finished(run)} />
      </div>
      <DemoControls>
        <SimButtons
          running={running && !done}
          onToggle={() => {
            if (done) restart(group.bits, freshSeed(), true);
            else setRunning((r) => !r);
          }}
          onStep={step}
          onReset={() => restart(group.bits, freshSeed(), false)}
          resetLabel="New secret"
        />
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Group</span>
          <OptionGroup<number>
            aria-label="Size of the prime"
            options={SIZES.map((s) => ({ value: s.bits, label: s.label }))}
            value={group.bits}
            onValueChange={(bits) => restart(bits, 1, true)}
          />
        </div>
        <div className="space-y-1 rounded-lg border border-red-400/40 p-3 text-xs">
          <div className="font-semibold" style={{ color: INK.attack }}>
            Eve sees
          </div>
          <div>
            <span className="text-muted-foreground">p = </span>
            <span className="break-all font-mono" style={{ color: INK.public }}>
              {group.p.toString()}
            </span>
            <span className="text-muted-foreground"> ({group.bits} bits), g = </span>
            <span className="font-mono" style={{ color: INK.public }}>
              {group.g.toString()}
            </span>
            <span className="text-muted-foreground">, h = g</span>
            <sup className="text-muted-foreground">x</sup>
            <span className="text-muted-foreground"> mod p = </span>
            <span className="break-all font-mono" style={{ color: INK.public }}>
              {run.h.toString()}
            </span>
          </div>
          <div className="text-muted-foreground">
            g generates all n = p − 1 = {formatBig(n, 16)} non-zero residues, so x is one of n exponents.
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Baby-step table: g<sup>j</sup> mod p for j = 0 … m − 1
            {m > CELLS ? `, first ${CELLS} of ${m.toLocaleString('en-US')} shown` : ''}
          </div>
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-8">
            {Array.from({ length: Math.min(m, CELLS) }, (_, j) => {
              const v = cells[j];
              const isHit = hitJ === j && bsgs.phase === 'found';
              return (
                <div
                  key={j}
                  className="rounded border px-1 py-0.5 text-[10px] leading-tight"
                  style={{
                    borderColor: isHit ? INK.attack : v !== undefined ? 'rgba(251, 191, 36, 0.5)' : undefined,
                    background: isHit ? INK.attackSoft : v !== undefined ? 'rgba(251, 191, 36, 0.08)' : undefined,
                  }}
                >
                  <div className="text-muted-foreground">j = {j}</div>
                  <div className="break-all font-mono" style={{ color: v !== undefined ? INK.key : undefined }}>
                    {v !== undefined ? v.toString() : '·'}
                  </div>
                </div>
              );
            })}
          </div>
          {hitJ !== null && hitJ >= CELLS && bsgs.phase === 'found' && (
            <div className="mt-1 text-xs" style={{ color: INK.attack }}>
              The hit was entry j = {hitJ.toLocaleString('en-US')}, beyond the cells shown.
            </div>
          )}
          {bsgs.phase === 'giant' && (
            <div className="mt-1 break-all text-xs text-muted-foreground">
              Next giant-step value: <span className="font-mono text-foreground">{bsgs.giantValue.toString()}</span>, not yet looked up.
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m.toLocaleString('en-US')} label="m = ⌈√n⌉: table size and stride" tone="amber" />
          <DemoStat value={bsgs.operations.toLocaleString('en-US')} label="baby-step giant-step: operations" tone="rose" />
          <DemoStat value={brute.tries.toLocaleString('en-US')} label="brute force: tries" />
          <DemoStat
            value={bsgs.phase === 'failed' ? 'none' : found !== null ? formatBig(found, 14) : '—'}
            label="x recovered by baby-step giant-step"
            tone="rose"
          />
        </div>
        <DemoCallout tone={found !== null ? 'rose' : undefined}>
          {phaseText} {bruteText}
          {found !== null && check !== null && (
            <>
              {' '}
              Check: g<sup>x</sup> mod p = {check.toString()} {check === run.h ? 'matches h' : 'does not match h'}. The true secret was{' '}
              {run.x.toString()}
              {run.x === found ? ', the same.' : '.'}
              {run.bruteAtBsgsDone !== null && ` When baby-step giant-step finished, brute force had tried ${run.bruteAtBsgsDone.toLocaleString('en-US')} exponents.`}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.attack}>giant steps (blocks of m checked)</Key>
          <Key colour={INK.key}>baby-step table</Key>
          <Key colour={INK.measured}>brute force</Key>
          <Key colour={INK.secret}>true x (shown once found)</Key>
        </Legend>
        <DemoNote>
          Eve knows p, g and h only. The circle is all n exponents, starting at 0 at the top: giant step i asks whether x lies in the block
          from im to im + m − 1, and a hit in the table answers yes and gives the position. Both methods get the same operations per second
          until baby-step giant-step finishes; brute force is then fast-forwarded, and stops after {BRUTE_CAP.toLocaleString('en-US')} tries.
          Baby-step giant-step needs at most 2m operations and a table of m entries.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
