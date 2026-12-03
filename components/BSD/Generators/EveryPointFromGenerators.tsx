'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { combination, type RPoint } from '@/lib/bsd/curve';
import { heightMatrix } from '@/lib/bsd/heights';
import { expressInBasis, searchPoints, type Expression, type SearchHit } from '@/lib/bsd/point-search';
import { formatQ } from '@/lib/bsd/rational';
import { torsionPoints } from '@/lib/bsd/torsion';
import { INK, MONO, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CURVES, digitsOf, dot, drawCurveWindow, formatPoint, inWindow, num, vec } from './plot';

/**
 * Every point from generators: each point the search finds on a rank-2 or rank-3 curve is written
 * as n₁G₁ + n₂G₂ (+ n₃G₃) by solving the height-pairing system and checking exactly. The coefficient
 * vectors sit on the integer lattice; clicking a lattice point builds that combination exactly.
 */

const CHOICES = ['389a1', '5077a1'] as const;
type Choice = (typeof CHOICES)[number];
const BOUNDS = [200, 1000, 2000] as const;

/** The lattice shown runs from −R to R in each coordinate. */
const R = 6;

const key = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);
const vkey = (n: readonly number[]) => n.join(',');

/** H = max(|u|, v²) of x(P) = u/v², as a BigInt (1 for O). */
const bigH = (P: RPoint): bigint => {
  if (P === null) return BigInt(1);
  const u = P.x.num < BigInt(0) ? -P.x.num : P.x.num;
  return u > P.x.den ? u : P.x.den;
};

interface Found {
  hit: SearchHit;
  expression: Expression | null;
}

/** "2G₁ − G₂ + 3G₃", or "O" when every coefficient is zero. */
function combinationText(n: readonly number[]): string {
  const terms: string[] = [];
  n.forEach((c, i) => {
    if (c === 0) return;
    const name = `G${'₁₂₃₄'[i]}`;
    const size = Math.abs(c) === 1 ? '' : String(Math.abs(c));
    if (terms.length === 0) terms.push(`${c < 0 ? '−' : ''}${size}${name}`);
    else terms.push(`${c < 0 ? '−' : '+'} ${size}${name}`);
  });
  return terms.length ? terms.join(' ') : 'O';
}

/** Colour of a lattice point by how many digits its point needs: pale for few, deep blue for many. */
function digitColour(digits: number, maxDigits: number): string {
  const t = Math.max(0, Math.min(1, (digits - 2) / Math.max(1, maxDigits - 2)));
  const a = [224, 242, 254]; // few digits
  const b = [30, 58, 138]; // many digits
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function EveryPointFromGenerators() {
  const [choice, setChoice] = useState<Choice>('389a1');
  const [bound, setBound] = useState<number>(1000);
  const [slice, setSlice] = useState(0);
  const [selected, setSelected] = useState<number[]>([1, 1]);
  const lesson = CURVES[choice];
  const E = lesson.curve;
  const gens = lesson.generators;
  const rank = gens.length;

  const matrix = useMemo(() => heightMatrix(E, gens), [E, gens]);
  const found: Found[] = useMemo(() => {
    const torsion = torsionPoints(E).map((t) => t.point);
    return searchPoints(E, bound).map((hit) => ({ hit, expression: expressInBasis(E, hit.point, gens, torsion, 40, matrix) }));
  }, [E, gens, bound, matrix]);
  const expressed = found.filter((f) => f.expression !== null).length;
  const foundByVector = useMemo(() => {
    const m = new Map<string, number>();
    found.forEach((f, i) => {
      if (f.expression) m.set(vkey(f.expression.coefficients), i);
    });
    return m;
  }, [found]);

  // Every lattice point of the visible slice, built exactly: its digits, and whether it lies in the search box.
  const lattice = useMemo(() => {
    const cells: { n: number[]; digits: number; inBox: boolean }[] = [];
    for (let a = -R; a <= R; a++) {
      for (let b = -R; b <= R; b++) {
        const n = rank === 3 ? [a, b, slice] : [a, b];
        const P = combination(E, n, gens);
        cells.push({ n, digits: digitsOf(P), inBox: bigH(P) <= BigInt(bound) });
      }
    }
    return cells;
  }, [E, gens, rank, slice, bound]);
  const missing = lattice.filter((c) => c.inBox && !foundByVector.has(vkey(c.n))).length;
  const inBoxCount = lattice.filter((c) => c.inBox).length;

  const sel = useMemo(
    () => (selected.length === rank ? selected : rank === 3 ? [selected[0] ?? 1, selected[1] ?? 1, slice] : selected.slice(0, 2)),
    [selected, rank, slice],
  );
  const point = useMemo(() => combination(E, sel, gens), [E, sel, gens]);
  const selFound = foundByVector.get(vkey(sel));
  const H = bigH(point);
  const inBox = H <= BigInt(bound);

  const choose = (n: number[]) => {
    setSelected(n);
    if (rank === 3 && n.length === 3) setSlice(n[2]);
  };
  const changeCurve = (c: Choice) => {
    setChoice(c);
    setSlice(0);
    setSelected(c === '5077a1' ? [1, 1, 0] : [1, 1]);
  };

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Curve"
          options={CHOICES.map((c) => ({ value: c, label: `${c} (rank ${CURVES[c].rank})` }))}
          value={choice}
          onValueChange={changeCurve}
        />
        <OptionGroup
          aria-label="Search box"
          options={BOUNDS.map((b) => ({ value: b, label: `search H ≤ ${b === 200 ? '200' : b === 1000 ? '1,000' : '2,000'}` }))}
          value={bound}
          onValueChange={(b) => setBound(b)}
        />
        {rank === 3 && (
          <LabeledSlider
            label="Slice of the lattice: n₃ ="
            aria-label="Third coefficient of the slice shown"
            value={slice}
            min={-R}
            max={R}
            onValueChange={(v) => {
              setSlice(v);
              setSelected((s) => [s[0] ?? 1, s[1] ?? 1, v]);
            }}
            displayValue={String(slice).replace('-', '−')}
          />
        )}
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <LatticePanel
          rank={rank}
          slice={slice}
          lattice={lattice}
          found={found}
          foundByVector={foundByVector}
          selected={sel}
          onSelect={choose}
        />
        <div className="space-y-3">
          <CurvePanel choice={choice} found={found} point={point} />
          <div className="rounded-lg border p-3 text-sm">
            <div className="text-muted-foreground">
              {combinationText(sel)} =
            </div>
            <div className="mt-1 break-all font-mono text-xs" style={{ color: INK.sum }}>
              {formatPoint(point, 40)}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {point === null
                ? 'The point at infinity, the zero of the group.'
                : `x needs ${digitsOf(point)} digits; H has ${H.toString().length} digits, so this point is ${inBox ? 'inside' : 'outside'} the search box${inBox ? (selFound !== undefined ? ' and the search found it.' : ', but the search missed it.') : ', and the search could not see it.'}`}
              {point !== null && !inWindow(point, lesson.window) ? ' It lies outside the picture of the curve.' : ''}
            </div>
          </div>
        </div>
      </div>
      <div className="px-4 pb-4">
        <FoundTable found={found} selected={sel} onSelect={choose} rank={rank} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={found.length} label="points found, O included" tone="blue" />
          <DemoStat value={`${expressed} of ${found.length}`} label="written in the generators, checked exactly" tone="emerald" alarming={expressed !== found.length} />
          <DemoStat value={inBoxCount} label={rank === 3 ? 'lattice points of this slice inside the box' : 'lattice points shown inside the box'} />
          <DemoStat value={missing} label="of those the search missed" alarming={missing > 0} />
        </div>
        <DemoCallout tone="emerald">
          {expressed === found.length
            ? `All ${found.length} points found are combinations of the ${rank} generators (checked exactly), and every lattice point${rank === 3 ? ' of this slice' : ''} whose point fits in the box was found. The far lattice points are points with many digits, beyond the box.`
            : `${expressed} of ${found.length} points were written in the generators; the rest failed the exact check.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.generator}>generators G₁, G₂{rank === 3 ? ', G₃' : ''}</Key>
          <Key colour={INK.point}>ring: found by the search</Key>
          <Key colour={INK.sum}>the chosen combination</Key>
          <Key colour="rgb(30, 58, 138)">lattice point needing many digits</Key>
        </Legend>
        <DemoNote>
          Click or tap a lattice point (or focus the lattice and use the arrow keys) to build n₁G₁ + n₂G₂{rank === 3 ? ' + n₃G₃' : ''} exactly;
          click a row of the table to find a point on the lattice. Coefficients come from solving the height-pairing system ⟨P, Gⱼ⟩ = Σ nᵢ⟨Gᵢ, Gⱼ⟩
          in floating point, rounding, and confirming P = Σ nᵢGᵢ with exact fractions.
          {rank === 3 ? ' For rank 3 the lattice is three-dimensional: the picture is one slice, and found points from other slices are shown faint, projected onto it.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function LatticePanel({
  rank,
  slice,
  lattice,
  found,
  foundByVector,
  selected,
  onSelect,
}: {
  rank: number;
  slice: number;
  lattice: { n: number[]; digits: number; inBox: boolean }[];
  found: Found[];
  foundByVector: Map<string, number>;
  selected: number[];
  onSelect: (n: number[]) => void;
}) {
  const maxDigits = Math.max(4, ...lattice.map((c) => c.digits));
  const geometry = (width: number, height: number) => {
    const size = Math.min(width - 16, height - 40);
    const cell = size / (2 * R + 1);
    const ox = width / 2;
    const oy = 16 + size / 2;
    return { cell, toScreen: (a: number, b: number) => [ox + a * cell, oy - b * cell] as const, ox, oy, size };
  };
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = geometry(width, height);
      // Axes.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.ox - R * g.cell - g.cell / 2, g.oy);
      ctx.lineTo(g.ox + R * g.cell + g.cell / 2, g.oy);
      ctx.moveTo(g.ox, g.oy - R * g.cell - g.cell / 2);
      ctx.lineTo(g.ox, g.oy + R * g.cell + g.cell / 2);
      ctx.stroke();
      // Projected found points from other slices (rank 3).
      if (rank === 3) {
        for (const f of found) {
          const n = f.expression?.coefficients;
          if (!n || n[2] === slice || Math.abs(n[0]) > R || Math.abs(n[1]) > R) continue;
          const [x, y] = g.toScreen(n[0], n[1]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x + g.cell * 0.28, y - g.cell * 0.28, Math.max(2, g.cell * 0.12), 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      const r = Math.max(2.5, g.cell * 0.2);
      for (const c of lattice) {
        const [x, y] = g.toScreen(c.n[0], c.n[1]);
        ctx.fillStyle = digitColour(c.digits, maxDigits);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
        if (foundByVector.has(vkey(c.n))) {
          ctx.strokeStyle = INK.point;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      // Generators: arrows from the origin to the unit vectors in this slice.
      const origin = g.toScreen(0, 0);
      const units: [number, number, string][] = [
        [1, 0, 'G_1'],
        [0, 1, 'G_2'],
      ];
      if (rank === 3 && slice === 1) {
        // G₃ itself sits at the centre of the slice n₃ = 1.
        label(ctx, 'G_3 at the centre', origin[0] + 6, origin[1] + 16, INK.generator);
      }
      for (const [a, b, name] of units) {
        const [x, y] = g.toScreen(a, b);
        ctx.strokeStyle = INK.generator;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(origin[0], origin[1]);
        ctx.lineTo(x, y);
        ctx.stroke();
        label(ctx, name, x + (a ? 4 : 6), y - (b ? 6 : 6), INK.generator);
      }
      // Selection.
      if (selected[2] === undefined || selected[2] === slice) {
        const [x, y] = g.toScreen(selected[0], selected[1]);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = INK.sum;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, rank === 3 ? `(n_1, n_2) with n_3 = ${slice}`.replace('-', '−') : '(n_1, n_2)', 8, 12, INK.dim);
      label(ctx, `n_1 = ${R}`, g.ox + R * g.cell, g.oy + 16, INK.dim, 'center', MONO);
      label(ctx, `n_2 = ${R}`, g.ox + 8, g.oy - R * g.cell - 2, INK.dim, 'left', MONO);
      label(ctx, `digits: pale ≈ 2, deep blue ≈ ${maxDigits}`, 8, height - 8, INK.dim);
    },
    [rank, slice, lattice, found, foundByVector, selected, maxDigits],
  );
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const g = geometry(el.clientWidth, el.clientHeight);
    const a = Math.round((px - g.ox) / g.cell);
    const b = Math.round((g.oy - py) / g.cell);
    if (Math.abs(a) > R || Math.abs(b) > R) return;
    onSelect(rank === 3 ? [a, b, slice] : [a, b]);
  };
  const onKey = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const step = d[e.key];
    if (!step) return;
    e.preventDefault();
    const a = Math.max(-R, Math.min(R, selected[0] + step[0]));
    const b = Math.max(-R, Math.min(R, selected[1] + step[1]));
    onSelect(rank === 3 ? [a, b, slice] : [a, b]);
  };
  return (
    <canvas
      ref={ref}
      tabIndex={0}
      onPointerDown={pick}
      onKeyDown={onKey}
      className="h-[380px] w-full cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={`The integer lattice of coefficient vectors${rank === 3 ? `, slice n3 = ${slice}` : ''}. Points found by the search are ringed; click a lattice point, or use the arrow keys, to build that combination of the generators.`}
    />
  );
}

function CurvePanel({ choice, found, point }: { choice: Choice; found: Found[]; point: RPoint }) {
  const lesson = CURVES[choice];
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = drawCurveWindow(ctx, width, height, lesson.curve, lesson.window, true);
      for (const f of found) dot(ctx, plot, f.hit.point, INK.point, 3);
      for (const G of lesson.generators) dot(ctx, plot, G, INK.generator, 5);
      if (point !== null && inWindow(point, lesson.window)) dot(ctx, plot, point, INK.sum, 5, true);
      label(ctx, lesson.equation, plot.left + 8, plot.top + 14, INK.dim);
    },
    [choice, found, point],
  );
  return (
    <canvas
      ref={ref}
      className="h-[240px] w-full rounded-lg"
      aria-label={`The real curve ${lesson.equation} with the points found, the generators and the chosen combination marked.`}
    />
  );
}

function FoundTable({ found, selected, onSelect, rank }: { found: Found[]; selected: number[]; onSelect: (n: number[]) => void; rank: number }) {
  const selKey = vkey(selected);
  return (
    <div className="relative max-h-[260px] overflow-auto rounded-lg border">
      <table className="w-full text-left font-mono text-xs tabular-nums">
        <caption className="px-2 pt-2 text-left font-sans text-xs text-muted-foreground">
          Every point found, by height, with its coefficients (n₁, n₂{rank === 3 ? ', n₃' : ''}); click a row
        </caption>
        <thead className="sticky top-0 bg-card">
          <tr className="text-muted-foreground">
            <th className="px-2 py-1 font-sans font-normal">point</th>
            <th className="px-2 py-1 font-sans font-normal">coefficients</th>
            <th className="px-2 py-1 text-right font-sans font-normal">h</th>
          </tr>
        </thead>
        <tbody>
          {found.map((f) => {
            const n = f.expression?.coefficients;
            const isSel = n !== undefined && vkey(n) === selKey;
            return (
              <tr
                key={key(f.hit.point)}
                onClick={() => n && onSelect(n)}
                className={`cursor-pointer border-t border-border/50 hover:bg-muted/40 ${isSel ? 'bg-primary/15' : ''}`}
              >
                <td className="break-all px-2 py-1" style={{ color: isSel ? INK.sum : INK.point }}>
                  {f.hit.point === null ? 'O' : `(${formatQ(f.hit.point.x)}, ${formatQ(f.hit.point.y)})`}
                </td>
                <td className="whitespace-nowrap px-2 py-1" style={{ color: INK.generator }}>
                  {n ? vec(n) : 'not found'}
                </td>
                <td className="px-2 py-1 text-right">{f.hit.point === null ? '0' : num(Math.log(f.hit.H), 3)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
