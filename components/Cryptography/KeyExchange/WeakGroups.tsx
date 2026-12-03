'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { crt, formatBig, modPow } from '@/lib/crypto/bigint';
import {
  bsgsCost,
  bsgsSearch,
  log2Big,
  pohligHellmanCost,
  pohligHellmanParts,
  solvePrimePower,
  type BsgsSearch,
  type PrimePowerPart,
} from '@/lib/crypto/discrete-log';
import { freshSeed, randomBelow, seededRng } from '@/lib/crypto/random';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { safeGroup, smoothGroup, type AttackGroup } from './groups';

/**
 * Pohlig–Hellman. g is a primitive root, so its order is n = p − 1, and the attack splits the
 * logarithm into one piece per prime power of n: x mod 2, x mod 3², …, each found by baby-step
 * giant-step inside a subgroup of that size, then glued by the Chinese remainder theorem. For a
 * smooth p every piece is tiny. For a safe p, n = 2q, and the piece mod q is as hard as the whole
 * problem: it is run for real up to 40 bits and only estimated above.
 */

type Kind = 'smooth' | 'safe';

const SIZES = [32, 40, 48, 64];
/** Largest table the page will build for the piece modulo q (40-bit safe primes need about 741,000). */
const MAX_TABLE = 1_500_000;
const SECONDS_PER_PIECE = 0.45;

interface Piece {
  part: PrimePowerPart;
  /** Solved at once for small pieces; null for the large piece, which runs step by step. */
  pre: { residue: bigint | null; work: number } | null;
}

interface Run {
  group: AttackGroup;
  x: bigint;
  h: bigint;
  pieces: Piece[];
  /** Index of the large piece (a safe prime's q), or −1. */
  bigIndex: number;
  big: BsgsSearch | null;
  /** True when the large piece is too big for the page. */
  skipped: boolean;
  revealed: number;
  clock: number;
}

function makeRun(kind: Kind, bits: number, seed: number): Run {
  const group = kind === 'safe' ? safeGroup(bits) : smoothGroup(bits);
  const x = randomBelow(seededRng(seed * 7919 + bits + (kind === 'safe' ? 1 : 0)), group.n);
  const h = modPow(group.g, x, group.p);
  const parts = pohligHellmanParts(group.g, h, group.p, group.factors);
  const bigIndex = kind === 'safe' ? parts.findIndex((part) => part.q > BigInt(2)) : -1;
  const pieces = parts.map((part, i) => ({ part, pre: i === bigIndex ? null : solvePrimePower(part, group.p) }));
  let big: BsgsSearch | null = null;
  let skipped = false;
  if (bigIndex >= 0) {
    const part = parts[bigIndex];
    skipped = bsgsCost(part.q) > BigInt(MAX_TABLE);
    if (!skipped) big = bsgsSearch(part.g, part.h, group.p, part.q, 0);
  }
  return { group, x, h, pieces, bigIndex, big, skipped, revealed: 0, clock: 0 };
}

function result(run: Run, i: number): { residue: bigint | null; work: number } | null {
  if (i >= run.revealed) return null;
  if (i === run.bigIndex) return run.big && run.big.done ? { residue: run.big.found, work: run.big.operations } : null;
  return run.pieces[i].pre;
}

/** Play a run to the end at once (small pieces only), for the first paint. */
function finishSmall(run: Run): Run {
  run.revealed = run.pieces.length;
  return run;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 1) return 'under a second';
  if (seconds < 120) return `about ${Math.round(seconds)} seconds`;
  if (seconds < 7200) return `about ${Math.round(seconds / 60)} minutes`;
  if (seconds < 172800) return `about ${Math.round(seconds / 3600)} hours`;
  return `about ${Math.round(seconds / 86400).toLocaleString('en-US')} days`;
}

function Power({ q, e }: { q: bigint; e: number }) {
  const big = q > BigInt(1000);
  return (
    <span className="font-mono">
      {big ? 'q' : q.toString()}
      {e > 1 && <sup>{e}</sup>}
    </span>
  );
}

export function WeakGroups() {
  const [kind, setKind] = useState<Kind>('smooth');
  const [bits, setBits] = useState(40);
  const [run, setRun] = useState(() => finishSmall(makeRun('smooth', 40, 1)));
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const [rate, setRate] = useState<number | null>(null);

  // Measure this browser's speed at baby-step giant-step on a 40-bit group, once, after the first paint.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const group = safeGroup(40);
      const search = bsgsSearch(group.g, group.g, group.p, group.n, 0);
      if (!search) return;
      const start = performance.now();
      let ops = 0;
      while (performance.now() - start < 60 && search.step(2000)) ops = search.operations;
      const seconds = (performance.now() - start) / 1000;
      if (ops > 0 && seconds > 0) setRate(ops / seconds);
    }, 300);
    return () => window.clearTimeout(id);
  }, []);

  const n = run.pieces.length;
  const solvingBig = run.revealed === run.bigIndex && run.revealed < n;
  const stuck = solvingBig && run.skipped;
  const done = run.revealed >= n;

  useAnimationLoop((dt) => {
    if (run.revealed < n) {
      if (run.revealed === run.bigIndex) {
        if (run.skipped || !run.big) {
          setRunning(false);
          return;
        }
        const start = performance.now();
        while (performance.now() - start < 10 && run.big.step(2048));
        if (run.big.done) {
          run.revealed++;
          run.clock = 0;
        }
      } else {
        run.clock += dt;
        if (run.clock >= SECONDS_PER_PIECE) {
          run.revealed++;
          run.clock = 0;
        }
      }
    } else setRunning(false);
    setTick((t) => (t + 1) % 1_000_000);
  }, running);

  const restart = (k: Kind, b: number, seed: number, play: boolean) => {
    setRun(makeRun(k, b, seed));
    setRunning(play);
  };

  const step = () => {
    if (run.revealed < n) {
      if (run.revealed === run.bigIndex) {
        if (run.big && !run.big.done) run.big.step(Math.max(1, Math.ceil((2 * run.big.m) / 10)));
        if (run.big && run.big.done) run.revealed++;
      } else run.revealed++;
      run.clock = 0;
    }
    setTick((t) => (t + 1) % 1_000_000);
  };

  const results = run.pieces.map((_, i) => result(run, i));
  const solvedCount = results.filter((r) => r && r.residue !== null).length;
  const work = results.reduce((acc, r) => acc + (r ? r.work : 0), 0);

  const crtLines = useMemo(() => {
    const lines: { modulus: bigint; value: bigint | null }[] = [];
    const residues: bigint[] = [];
    const moduli: bigint[] = [];
    for (let i = 0; i < run.pieces.length; i++) {
      const r = result(run, i);
      if (!r || r.residue === null) break;
      residues.push(r.residue);
      moduli.push(run.pieces[i].part.modulus);
      lines.push({ modulus: moduli.reduce((a, m) => a * m, BigInt(1)), value: crt(residues, moduli) });
    }
    return lines;
    // run is mutated in place; revealed and the big search's progress say when the lines change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, run.revealed, run.big?.done]);

  const recovered = done && crtLines.length === n ? crtLines[n - 1].value : null;
  const check = recovered !== null ? modPow(run.group.g, recovered, run.group.p) : null;

  const smooth = smoothGroup(bits);
  const safe = safeGroup(bits);
  const smoothCost = pohligHellmanCost(smooth.factors);
  const safeCost = pohligHellmanCost(safe.factors);
  const bigPiece = run.bigIndex >= 0 ? run.pieces[run.bigIndex].part : null;
  const bigCost = bigPiece ? bsgsCost(bigPiece.q) : null;
  // A 2048-bit safe prime: q ≈ 2²⁰⁴⁷, so √q ≈ 2^1023.5.
  const log2Huge = log2Big(bsgsCost(BigInt(1) << BigInt(2047)));
  const hugeYearsLog10 = rate ? log2Huge * Math.LOG10E * Math.LN2 - Math.log10(rate) - Math.log10(31_557_600) : null;

  const blockGrow = (part: PrimePowerPart) => Math.max(1, log2Big(part.modulus));

  return (
    <DemoFrame>
      <div className="space-y-4 bg-background p-4" style={{ background: INK.background }}>
        <div className="text-xs text-slate-400">
          p − 1 = {formatBig(run.group.n, 30)} split into prime powers (block width ∝ number of bits):
        </div>
        <div className="flex flex-wrap gap-1.5">
          {run.pieces.map((piece, i) => {
            const r = results[i];
            const active = i === run.revealed && !done && !(i === run.bigIndex && run.skipped);
            const isSkipped = i === run.bigIndex && run.skipped;
            const progress = i === run.bigIndex && run.big ? Math.min(1, run.big.operations / Math.max(1, 2 * run.big.m)) : 0;
            const border = r && r.residue !== null ? INK.attack : isSkipped && i === run.revealed ? INK.muted : active ? INK.accent : 'rgba(148, 163, 184, 0.35)';
            return (
              <div
                key={i}
                className="relative min-w-[52px] overflow-hidden rounded-md border-2 px-2 py-1.5 text-center"
                style={{
                  flexGrow: blockGrow(piece.part),
                  flexBasis: 0,
                  borderColor: border,
                  background: r && r.residue !== null ? INK.attackSoft : 'rgba(30, 41, 59, 0.5)',
                }}
              >
                {active && i === run.bigIndex && run.big && (
                  <div className="absolute inset-y-0 left-0" style={{ width: `${progress * 100}%`, background: INK.accentSoft }} />
                )}
                <div className="relative text-sm text-slate-100">
                  <Power q={piece.part.q} e={piece.part.e} />
                </div>
                <div className="relative break-all font-mono text-[10px] leading-tight" style={{ color: r && r.residue !== null ? INK.attack : INK.dim }}>
                  {r && r.residue !== null
                    ? `x ≡ ${r.residue.toString()}`
                    : isSkipped
                      ? 'too big here'
                      : active
                        ? i === run.bigIndex && run.big
                          ? `${run.big.operations.toLocaleString('en-US')} steps`
                          : 'solving'
                        : '?'}
                </div>
                {piece.part.q > BigInt(1000) && (
                  <div className="relative break-all font-mono text-[9px] leading-tight text-slate-500">q = {piece.part.q.toString()}</div>
                )}
                {r && <div className="relative text-[9px] text-slate-500">{r.work.toLocaleString('en-US')} ops</div>}
              </div>
            );
          })}
        </div>

        <div className="rounded-md border border-slate-700 p-2 font-mono text-[11px] leading-relaxed text-slate-300">
          <div className="mb-1 font-sans text-xs text-slate-400">Chinese remainder theorem: combining the pieces</div>
          {crtLines.length === 0 && <div className="text-slate-500">— waiting for the first piece</div>}
          {crtLines.map((line, k) => (
            <div key={k} className="break-all">
              x ≡ <span style={{ color: INK.attack }}>{line.value === null ? '—' : line.value.toString()}</span>{' '}
              <span className="text-slate-500">(mod {line.modulus.toString()})</span>
            </div>
          ))}
          {stuck && (
            <div className="font-sans text-xs" style={{ color: INK.muted }}>
              Stopped: x mod q needs baby-step giant-step on q itself, about {(bigCost ?? BigInt(0)).toLocaleString('en-US')} table entries.
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (done || stuck) restart(kind, bits, freshSeed(), true);
            else setRunning((r) => !r);
          }}
          onStep={step}
          onReset={() => restart(kind, bits, freshSeed(), false)}
          resetLabel="New secret"
        />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Kind>
            aria-label="Kind of prime"
            options={[
              { value: 'smooth', label: 'smooth p: p − 1 = small primes' },
              { value: 'safe', label: 'safe p: p − 1 = 2q' },
            ]}
            value={kind}
            onValueChange={(k) => {
              setKind(k);
              restart(k, bits, 1, true);
            }}
          />
          <OptionGroup<number>
            aria-label="Size of the prime"
            options={SIZES.map((b) => ({ value: b, label: `${b} bits` }))}
            value={bits}
            onValueChange={(b) => {
              setBits(b);
              restart(kind, b, 1, true);
            }}
          />
        </div>
        <div className="space-y-1 rounded-lg border border-red-400/40 p-3 text-xs">
          <div className="font-semibold" style={{ color: INK.attack }}>
            Eve sees
          </div>
          <div className="break-all">
            <span className="text-muted-foreground">p = </span>
            <span className="font-mono" style={{ color: INK.public }}>
              {run.group.p.toString()}
            </span>
            <span className="text-muted-foreground"> ({run.group.bits} bits), g = </span>
            <span className="font-mono" style={{ color: INK.public }}>
              {run.group.g.toString()}
            </span>
            <span className="text-muted-foreground">, h = g</span>
            <sup className="text-muted-foreground">x</sup>
            <span className="text-muted-foreground"> mod p = </span>
            <span className="font-mono" style={{ color: INK.public }}>
              {run.h.toString()}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${solvedCount} of ${n}`} label="pieces solved" tone="rose" />
          <DemoStat value={work.toLocaleString('en-US')} label="operations done here" tone="rose" />
          <DemoStat value={smoothCost.toLocaleString('en-US')} label={`estimate for the smooth ${bits}-bit p: Σ e_i⌈√q_i⌉`} />
          <DemoStat value={safeCost.toLocaleString('en-US')} label={`estimate for the safe ${bits}-bit p: ⌈√2⌉ + ⌈√q⌉`} alarming />
        </div>
        <DemoCallout tone={recovered !== null ? 'rose' : undefined}>
          {recovered !== null && check !== null ? (
            <>
              Recovered x = {recovered.toString()} from {n} pieces in {work.toLocaleString('en-US')} operations. Check: g<sup>x</sup> mod p ={' '}
              {check.toString()}, {check === run.h ? 'which matches h' : 'which does not match h'}. The true secret was {run.x.toString()}
              {run.x === recovered ? ', the same.' : '.'}
            </>
          ) : stuck && bigCost !== null ? (
            <>
              The piece mod 2 fell at once, but the piece mod q is the whole problem over again: baby-step giant-step on q needs a table of
              about {bigCost.toLocaleString('en-US')} entries and up to twice that many steps
              {rate ? `, ${formatDuration((2 * Number(bigCost)) / rate)} at this browser’s measured speed, if it had the memory` : ''}. This page
              stops at 40 bits. A {bits}-bit prime is still tiny: Pollard’s rho method would solve it on an ordinary computer with almost no
              memory.
            </>
          ) : solvingBig && run.big ? (
            <>
              Solving x mod q by baby-step giant-step: {run.big.operations.toLocaleString('en-US')} of at most{' '}
              {(2 * run.big.m).toLocaleString('en-US')} operations. Every other piece took a handful.
            </>
          ) : (
            <>
              Each block is solved on its own, in a subgroup only as big as that block, then the Chinese remainder theorem joins the answers.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Red marks what Eve has recovered. g is a primitive root, so x can be anything from 0 to p − 2 and the blocks multiply to p − 1.
          Operations count baby-step giant-step steps inside each piece; the estimates count ⌈√q⌉ per digit, and a real run takes up to
          twice that. For a 2048-bit safe prime the piece mod q needs about 2
          <sup>{log2Huge.toFixed(1)}</sup> operations
          {hugeYearsLog10 !== null && rate !== null ? (
            <>
              : at the {Math.round(rate).toLocaleString('en-US')} operations per second this browser just measured, about 10
              <sup>{Math.round(hugeYearsLog10)}</sup> years.
            </>
          ) : (
            '.'
          )}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
