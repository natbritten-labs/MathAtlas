'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { gcd, primesUpTo } from '@/lib/langlands/arith';
import { patternLabel, polyToString } from '@/lib/langlands/polymod';
import {
  PatternTally,
  type PrimeSplit,
  SplitScanner,
  centredCoefficients,
  expectedProportion,
  factorMod,
  getPolynomial,
  largestGap,
  splitAt,
} from '@/lib/langlands/reciprocity';
import { FONT, INK, MONO, disc, label, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { patternColour, patternPhrase, patternWords, percent } from './shared';

/**
 * How a polynomial factors modulo p, drawn as a permutation of its roots: one
 * cycle per irreducible factor, of length the factor's degree. Below, a race
 * through the primes up to 50,000 tallying the cycle types, against the exact
 * share of each cycle type in the Galois group (Frobenius's density theorem).
 */

const PRESETS = ['x3-x-1', 'x3-3x+1', 'x4+x+1', 'x4-2', 'x4+1', 'phi5', 'x5-x-1'] as const;
const SMALL_PRIMES = primesUpTo(199);
const RACE_LIMIT = 50_000;
const DIAGRAM_HEIGHT = 230;
const RACE_HEIGHT = 300;
const TURN_SECONDS = 0.9;

/** Cycle types worth showing as empty bars: no element of the group has them. */
const ABSENT: Record<string, number[][]> = {
  'x3-3x+1': [[2, 1]],
  'x4-2': [[3, 1]],
  'x4+1': [[2, 1, 1], [4]],
  phi5: [[2, 1, 1]],
};

const NOTES: Record<string, string> = {
  'x3-x-1':
    'S₃ is every permutation of three roots: the identity, three swaps and two rotations. So one prime in six splits the cubic completely, half give (quadratic)(linear), and a third leave it irreducible.',
  'x3-3x+1':
    'The group is C₃: only the three rotations. No element swaps two roots and fixes the third, so (quadratic)(linear) never happens. At every prime but 3 this cubic either splits completely or stays irreducible.',
  'x4+x+1':
    'S₄ is all 24 permutations of four roots, with five cycle types. Only the identity fixes every root, so only one prime in 24 splits the quartic completely.',
  'x4-2':
    'D₄ is the eight symmetries of a square, acting on the four roots at its corners. A square has no symmetry that fixes one corner and cycles the other three, so (cubic)(linear) never appears.',
  'x4+1':
    'x⁴ + 1 cannot be factored over the integers, yet it factors modulo every prime. Its group V₄ has no element of order 4, so no prime can make Frobenius a 4-cycle, and the “irreducible” bar stays empty for ever.',
  phi5:
    'The roots are the fifth roots of unity other than 1, and Frobenius sends each root to its p-th power. The group is cyclic of order 4, and the cycle length is the order of p modulo 5.',
  'x5-x-1':
    'S₅ is all 120 permutations of five roots: seven cycle types. Only one prime in 120 splits the quintic completely, and one in five leaves it irreducible.',
};

interface CycleGroup {
  /** Centre x and width of the slot this cycle is drawn in. */
  cx: number;
  width: number;
  length: number;
  /** Index of the first root in this cycle; roots are numbered 1 … n across the cycles. */
  first: number;
  text: string;
}

function lcm(values: readonly number[]): number {
  return values.reduce((acc, v) => (acc * v) / gcd(acc, v), 1);
}

function fraction(count: number, order: number): string {
  if (count === 0) return '0';
  const g = gcd(count, order);
  return `${count / g}/${order / g}`;
}

function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, direction: number, size = 6) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(direction - 0.45), y - size * Math.sin(direction - 0.45));
  ctx.lineTo(x - size * Math.cos(direction + 0.45), y - size * Math.sin(direction + 0.45));
  ctx.closePath();
  ctx.fill();
}

function tokenNumber(ctx: CanvasRenderingContext2D, n: number, x: number, y: number) {
  ctx.save();
  ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0a0a1a';
  ctx.fillText(String(n), x, y + 0.5);
  ctx.restore();
}

export function FrobeniusCycles() {
  const [polyId, setPolyId] = useState<string>('x3-x-1');
  const [primeIndex, setPrimeIndex] = useState(2); // p = 5
  const [applied, setApplied] = useState(1);
  const [turn, setTurn] = useState(0);
  const [running, setRunning] = useState(false);
  const [version, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  const poly = getPolynomial(polyId);
  const degree = poly.coeffs.length - 1;
  const p = SMALL_PRIMES[primeIndex];
  const split = useMemo(() => splitAt(poly.coeffs, p), [poly, p]);
  const factors = useMemo(() => factorMod(poly.coeffs, p), [poly, p]);

  // ── the race state lives in refs; `version` triggers redraws ──
  const raceRef = useRef<{ id: string; scanner: SplitScanner; tally: PatternTally; last: PrimeSplit | null } | null>(null);
  if (!raceRef.current || raceRef.current.id !== polyId) {
    raceRef.current = { id: polyId, scanner: new SplitScanner(poly.coeffs, RACE_LIMIT), tally: new PatternTally(), last: null };
  }
  const race = raceRef.current;

  const advance = (count: number) => {
    const added = race.scanner.advance(count);
    for (const s of added) race.tally.add(s);
    if (added.length) race.last = added[added.length - 1];
    setVersion((v) => v + 1);
  };

  useChunkedLoop(
    () => {
      // a few primes per frame at first, so the early wobble is visible, then faster
      advance(Math.max(1, Math.min(60, Math.ceil(race.scanner.done / 60))));
      return !race.scanner.finished;
    },
    running,
    { onDone: () => setRunning(false) }
  );

  // start the race the first time the demo scrolls into view
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !startedRef.current) {
        startedRef.current = true;
        setRunning(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const resetRace = () => {
    raceRef.current = { id: polyId, scanner: new SplitScanner(poly.coeffs, RACE_LIMIT), tally: new PatternTally(), last: null };
    setRunning(false);
    setVersion((v) => v + 1);
  };

  const choosePoly = (id: string) => {
    setPolyId(id);
    setApplied(1);
    setTurn(0);
    setRunning(startedRef.current);
  };
  const choosePrime = (i: number) => {
    setPrimeIndex(Math.max(0, Math.min(SMALL_PRIMES.length - 1, i)));
    setApplied(1);
    setTurn(0);
  };

  useAnimationLoop((dt) => setTurn((t) => Math.min(applied, t + dt / TURN_SECONDS)), turn < applied);

  // ── the permutation diagram ──
  const diagramRef = useCanvas(
    (ctx, width, height) => {
      const colour = split.ramified ? INK.bad : patternColour(split.degrees);
      label(ctx, `Frobenius at p = ${p}`, 14, 18, INK.dim, 'left', FONT);
      label(
        ctx,
        split.ramified ? 'repeated factor' : `cycle type ${split.key}`,
        width - 14,
        18,
        colour,
        'right',
        'bold 13px ui-monospace, Menlo, monospace'
      );

      if (!factors) {
        label(ctx, `${poly.label} has a repeated factor modulo ${p}`, width / 2, height / 2 - 12, INK.bad, 'center', FONT);
        label(ctx, `${p} divides the discriminant ${poly.discriminant}: no cycle type here`, width / 2, height / 2 + 12, INK.muted, 'center', FONT);
        return;
      }

      // one slot per factor, wider for longer cycles
      const weights = factors.map((f) => f.length - 1 + 1.2);
      const totalWeight = weights.reduce((a, b) => a + b, 0);
      const groups: CycleGroup[] = [];
      let x = 8;
      let first = 0;
      factors.forEach((f, i) => {
        const w = ((width - 16) * weights[i]) / totalWeight;
        groups.push({ cx: x + w / 2, width: w, length: f.length - 1, first, text: polyToString(centredCoefficients(f, p)) });
        x += w;
        first += f.length - 1;
      });

      const cy = height / 2 + 2;
      const token = groups.length >= 5 && width < 480 ? 8 : 10;
      for (const g of groups) {
        const d = g.length;
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.lineWidth = 1.5;
        if (d === 1) {
          // a fixed point: a small loop back to itself
          const loopR = 11;
          const ly = cy - token - loopR + 3;
          ctx.beginPath();
          ctx.arc(g.cx, ly, loopR, 0.75 * Math.PI, 2.25 * Math.PI);
          ctx.stroke();
          const endAngle = 2.25 * Math.PI;
          arrowHead(ctx, g.cx + loopR * Math.cos(endAngle), ly + loopR * Math.sin(endAngle), endAngle + Math.PI / 2);
          disc(ctx, g.cx, cy, token + 4, INK.galoisSoft);
          disc(ctx, g.cx, cy, token, INK.galois);
          tokenNumber(ctx, g.first + 1, g.cx, cy);
        } else {
          const r = Math.max(18, Math.min(g.width / 2 - token - 6, d === 2 ? 26 : 30 + 4 * d, height / 2 - 58));
          const slot = (j: number) => -Math.PI / 2 + (2 * Math.PI * j) / d;
          const gapAngle = (token + 5) / r;
          for (let j = 0; j < d; j++) {
            const a0 = slot(j) + gapAngle;
            const a1 = slot(j + 1) - gapAngle;
            if (a1 > a0) {
              ctx.beginPath();
              ctx.arc(g.cx, cy, r, a0, a1);
              ctx.stroke();
              arrowHead(ctx, g.cx + r * Math.cos(a1), cy + r * Math.sin(a1), a1 + Math.PI / 2);
            }
            ctx.beginPath();
            ctx.arc(g.cx + r * Math.cos(slot(j)), cy + r * Math.sin(slot(j)), token + 2, 0, 2 * Math.PI);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
            ctx.stroke();
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
          }
          // the roots, carried round by Frobenius
          for (let j = 0; j < d; j++) {
            const a = slot(j + turn);
            const tx = g.cx + r * Math.cos(a);
            const ty = cy + r * Math.sin(a);
            disc(ctx, tx, ty, token, INK.galois);
            tokenNumber(ctx, g.first + j + 1, tx, ty);
          }
        }
        // the factor this cycle comes from
        const fits = g.text.length * 6.7 < g.width - 4;
        label(ctx, fits ? g.text : `degree ${d}`, g.cx, height - 18, d === 1 ? INK.galois : INK.text, 'center', fits ? MONO : FONT);
      }
    },
    [poly, p, split, factors, turn]
  );

  // ── the race ──
  const rows = useMemo(() => {
    const present = poly.cycleTypes.map((c) => c.degrees);
    const all = [...present, ...(ABSENT[poly.id] ?? [])];
    return all
      .map((degrees) => ({ degrees, key: patternLabel(degrees), expected: expectedProportion(poly, patternLabel(degrees)) }))
      .sort((a, b) => b.degrees.filter((d) => d === 1).length - a.degrees.filter((d) => d === 1).length || a.degrees.length - b.degrees.length);
  }, [poly]);

  const raceCanvasRef = useCanvas(
    (ctx, width, height) => {
      const { tally, scanner, last } = race;
      const top = 34;
      const rowHeight = Math.min(40, (height - top - 8) / rows.length);
      const left = 74;
      const right = width < 480 ? 104 : 150;
      const barWidth = Math.max(40, width - left - right);
      const scale = Math.min(1, Math.max(...rows.map((r) => r.expected)) * 1.25);

      label(
        ctx,
        scanner.done === 0
          ? 'no primes tallied yet'
          : `${tally.unramified.toLocaleString('en-US')} primes tallied, up to p = ${scanner.primes[scanner.done - 1].toLocaleString('en-US')}`,
        14,
        16,
        INK.dim,
        'left',
        FONT
      );
      label(ctx, 'observed · exact', width - 10, 16, INK.dim, 'right', FONT);

      rows.forEach((row, i) => {
        const y = top + i * rowHeight;
        const mid = y + rowHeight / 2;
        const colour = patternColour(row.degrees);
        const observed = tally.proportion(row.key);
        const flash = last !== null && !last.ramified && last.key === row.key && !scanner.finished;
        label(ctx, row.key, left - 8, mid, flash ? '#ffffff' : colour, 'right', MONO);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.fillRect(left, mid - rowHeight * 0.3, barWidth, rowHeight * 0.6);
        ctx.fillStyle = colour;
        ctx.fillRect(left, mid - rowHeight * 0.3, Math.min(1, observed / scale) * barWidth, rowHeight * 0.6);
        // the exact share of the group
        const tx = left + (row.expected / scale) * barWidth;
        ctx.save();
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(tx, y + 2);
        ctx.lineTo(tx, y + rowHeight - 2);
        ctx.stroke();
        ctx.restore();
        const count = Math.round(row.expected * poly.groupOrder);
        label(
          ctx,
          `${tally.unramified ? percent(observed) : '—'} · ${fraction(count, poly.groupOrder)}`,
          width - 10,
          mid,
          row.expected === 0 ? INK.muted : INK.text,
          'right',
          MONO
        );
      });
    },
    [poly, rows, version, race]
  );

  const { tally, scanner } = race;
  const gap = tally.unramified ? largestGap(poly, tally) : null;
  const order = factors ? lcm(factors.map((f) => f.length - 1)) : null;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={diagramRef}
          className="block w-full"
          style={{ height: DIAGRAM_HEIGHT }}
          aria-label={`${poly.label} modulo ${p}: ${split.ramified ? 'repeated factor' : `factors as ${patternWords(split.degrees)}`}, drawn as cycles on the ${degree} roots`}
        />
        <canvas
          ref={raceCanvasRef}
          className="block w-full border-t border-white/10"
          style={{ height: RACE_HEIGHT }}
          aria-label={`Observed share of each cycle type among the primes tallied so far, against its exact share in the group ${poly.group}`}
        />
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Polynomial"
          value={polyId}
          onValueChange={choosePoly}
          options={PRESETS.map((id) => ({ value: id, label: getPolynomial(id).label }))}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Prime p for the diagram"
            min={0}
            max={SMALL_PRIMES.length - 1}
            value={primeIndex}
            displayValue={`p = ${p}`}
            onValueChange={choosePrime}
          />
          <ActionButton onClick={() => choosePrime(primeIndex + 1)} disabled={primeIndex === SMALL_PRIMES.length - 1}>
            Next prime
          </ActionButton>
          <ActionButton onClick={() => setApplied((k) => k + 1)} disabled={!factors || turn < applied} primary>
            Apply Frobenius
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Race through the primes:</span>
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={scanner.finished} primary>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(1)} disabled={running || scanner.finished}>
            Step one prime
          </ActionButton>
          <ActionButton onClick={resetRace}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={split.ramified ? 'repeated' : patternPhrase(split.degrees)}
            label={`${poly.label} modulo ${p}`}
            tone="amber"
            alarming={split.ramified}
          />
          <DemoStat
            value={order === null ? '—' : order}
            label={`applications of Frobenius that return every root (so far: ${applied})`}
            tone="amber"
          />
          <DemoStat value={`${poly.group}, order ${poly.groupOrder}`} label="Galois group of the polynomial" />
          <DemoStat
            value={gap === null ? '—' : percent(gap, 2)}
            label={`largest gap, observed against exact, over ${tally.unramified.toLocaleString('en-US')} primes`}
            tone={gap !== null && gap < 0.01 ? 'emerald' : undefined}
          />
        </div>
        <DemoCallout>{NOTES[poly.id]}</DemoCallout>
        <DemoNote>
          Top: the amber discs are the {degree} roots of the polynomial in a large enough extension of the integers
          modulo p, numbered arbitrarily. Raising to the p-th power permutes them, and each irreducible factor is
          one cycle; a root that is an ordinary residue modulo p is a fixed point. Bottom: the race factors the
          polynomial modulo each prime up to {RACE_LIMIT.toLocaleString('en-US')} and fills one bar per cycle type.
          The dashed marks are exact: the number of elements of {poly.group} with that cycle type, over{' '}
          {poly.groupOrder}. Primes dividing the discriminant ({tally.ramified} so far) are left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
