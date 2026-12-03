'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { samePoint, toFloat, type RPoint } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { independenceCheck, INDEPENDENCE_THRESHOLD, searchPoints } from '@/lib/bsd/point-search';
import { torsionPoints } from '@/lib/bsd/torsion';
import { INK, MONO, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CURVES, dot, drawCurveWindow, formatPoint, num } from './plot';

/**
 * The rank: a gallery of the curves of smallest conductor with ranks 0 to 4, each with its
 * generators, height matrix and regulator; then an independence check where the reader ticks
 * points of 389a1 and watches the determinant of their height matrix collapse when they are dependent.
 */

type Tab = 'gallery' | 'independence';
const GALLERY = ['11a1', '37a1', '389a1', '5077a1', '234446a1'] as const;
type GalleryId = (typeof GALLERY)[number];

export function TheRank() {
  const [tab, setTab] = useState<Tab>('gallery');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'gallery', label: 'Ranks 0 to 4' },
            { value: 'independence', label: 'Independent or not?' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </DemoControls>
      {tab === 'gallery' ? <GalleryPanel /> : <IndependencePanel />}
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

function GalleryPanel() {
  const [id, setId] = useState<GalleryId>('389a1');
  const lesson = CURVES[id];
  const entry = getEntry(id);
  const E = lesson.curve;
  const data = useMemo(() => {
    const check = independenceCheck(E, lesson.generators);
    const torsion = torsionPoints(E).filter((t) => t.point !== null);
    return { check, torsion };
  }, [E, lesson.generators]);
  const { check, torsion } = data;
  const rank = lesson.generators.length;
  const ref = entry.ref?.regulator;

  return (
    <>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Curve"
          options={GALLERY.map((g) => ({ value: g, label: `rank ${CURVES[g].rank}: ${g}` }))}
          value={id}
          onValueChange={setId}
        />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <GalleryCurve id={id} torsion={torsion.map((t) => t.point)} />
        <div className="space-y-3 text-sm">
          <div>
            <div className="font-semibold text-foreground">{lesson.equation}</div>
            <div className="text-xs text-muted-foreground">
              Conductor {lesson.conductor?.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}: the smallest conductor of any curve of rank {rank}.
            </div>
          </div>
          <div className="space-y-1">
            {rank === 0 ? (
              <p className="text-muted-foreground">No generators: every rational point has finite order ({torsion.length + 1} of them, O included).</p>
            ) : (
              lesson.generators.map((G, i) => (
                <div key={i} className="break-all font-mono text-xs" style={{ color: INK.generator }}>
                  <MathText>{`G_${i + 1}`}</MathText> = {formatPoint(G)}
                </div>
              ))
            )}
          </div>
          <HeightMatrix matrix={check.matrix} names={lesson.generators.map((_, i) => `G_${i + 1}`)} />
          {rank === 2 && <CellPicture matrix={check.matrix} />}
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={rank} label="rank: generators of infinite order" tone="emerald" />
            <DemoStat value={num(check.determinant, 6)} label="determinant of the height matrix (the regulator)" tone="amber" />
            <DemoStat value={ref === undefined ? (rank === 0 ? '1' : '—') : num(ref, 6)} label={ref === undefined ? (rank === 0 ? 'regulator of rank 0, by convention' : 'no LMFDB value stored here') : 'LMFDB regulator, for comparison'} />
            <DemoStat value={torsion.length + 1} label="points of finite order, O included" tone="violet" />
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the real curve</Key>
          <Key colour={INK.generator}>generators</Key>
          <Key colour={INK.torsion}>points of finite order</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {rank === 0
            ? 'Rank 0: finitely many rational points. The height matrix is empty and its determinant is 1 by convention.'
            : `Rank from points: ${rank} (${rank} independent points found, and the catalogue’s proof that they generate). The height matrix is the table of pairings ⟨Gᵢ, Gⱼ⟩; its determinant, the regulator, is the squared size of one cell of the lattice the points make${rank === 1 ? ' (for rank 1, just ĥ(G₁))' : ''}.`}
        </DemoCallout>
        <DemoNote>
          ĥ is the canonical height in the LMFDB normalisation, computed from local heights; the lesson on{' '}
          <Link href="/birch-swinnerton-dyer/measuring-points" className="underline underline-offset-2">
            measuring points
          </Link> builds it. Generators are
          from the catalogue; that they generate everything is proved in the tables, not here.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function GalleryCurve({ id, torsion }: { id: GalleryId; torsion: RPoint[] }) {
  const lesson = CURVES[id];
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = drawCurveWindow(ctx, width, height, lesson.curve, lesson.window);
      for (const T of torsion) dot(ctx, plot, T, INK.torsion, 5);
      lesson.generators.forEach((G, i) => {
        dot(ctx, plot, G, INK.generator, 6);
        const f = toFloat(G);
        if (f === null) return;
        const x = plot.x(f.x);
        const y = plot.y(f.y);
        label(ctx, `G_${i + 1}`, x + 8, y - 8, INK.generator);
      });
      label(ctx, `${id}: rank ${lesson.rank}`, plot.left + 8, plot.top + 14, INK.dim);
    },
    [id, torsion],
  );
  return <canvas ref={ref} className="h-[340px] w-full rounded-lg" aria-label={`The real curve ${lesson.equation} with its generators and torsion points marked.`} />;
}

function HeightMatrix({ matrix, names }: { matrix: number[][]; names: string[] }) {
  if (matrix.length === 0) return null;
  return (
    <div className="relative overflow-x-auto">
      <table className="font-mono text-xs tabular-nums">
        <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">Height matrix ⟨Pᵢ, Pⱼ⟩</caption>
        <thead>
          <tr className="text-muted-foreground">
            <th />
            {names.map((n) => (
              <th key={n} className="px-2 py-1 text-right font-normal">
                <MathText>{n}</MathText>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <th className="px-2 py-1 text-left font-normal text-muted-foreground">
                <MathText>{names[i]}</MathText>
              </th>
              {row.map((v, j) => (
                <td key={j} className="px-2 py-1 text-right" style={{ color: i === j ? INK.generator : INK.measured }}>
                  {num(v, 6)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The lattice of a rank-2 curve drawn true to the height pairing: G₁ and G₂ become plane vectors
 * whose dot products are the matrix entries (a Cholesky factor), so squared lengths are heights
 * and the shaded cell has area √(regulator).
 */
function CellPicture({ matrix }: { matrix: number[][] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const a = Math.sqrt(Math.max(0, matrix[0][0]));
      if (!(a > 0)) return;
      const g1 = [a, 0];
      const bx = matrix[0][1] / a;
      const g2 = [bx, Math.sqrt(Math.max(0, matrix[1][1] - bx * bx))];
      const span = 3;
      const extent = (Math.abs(g1[0]) + Math.abs(g2[0]) + Math.abs(g2[1])) * span * 0.75;
      const scale = Math.min(width, height) / (2 * extent);
      const cx = width / 2;
      const cy = height / 2;
      const S = (x: number, y: number) => [cx + x * scale, cy - y * scale] as const;
      // The cell.
      const c = [S(0, 0), S(g1[0], g1[1]), S(g1[0] + g2[0], g1[1] + g2[1]), S(g2[0], g2[1])];
      ctx.fillStyle = INK.accentSoft;
      ctx.beginPath();
      c.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      for (let m = -span; m <= span; m++) {
        for (let n = -span; n <= span; n++) {
          const [x, y] = S(m * g1[0] + n * g2[0], m * g1[1] + n * g2[1]);
          if (x < 0 || x > width || y < 0 || y > height) continue;
          ctx.fillStyle = m === 0 && n === 0 ? INK.measured : INK.point;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      for (const [v, name] of [
        [g1, 'G_1'],
        [g2, 'G_2'],
      ] as const) {
        const [x, y] = S(v[0], v[1]);
        ctx.strokeStyle = INK.generator;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
        label(ctx, name, x + 4, y - 6, INK.generator);
      }
      label(ctx, 'the points as a lattice: length² = ĥ', 6, 12, INK.dim);
      label(ctx, `cell area² = ${num(matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0], 6)}`, 6, height - 8, INK.accent, 'left', MONO);
    },
    [matrix],
  );
  return <canvas ref={ref} className="h-[200px] w-full rounded-lg" aria-label="The rational points of the rank-2 curve drawn as a plane lattice whose squared lengths are canonical heights; the shaded cell is spanned by the two generators." />;
}

// ---------------------------------------------------------------------------
// Independence
// ---------------------------------------------------------------------------

const IND_CURVE = '389a1';
const IND_COUNT = 14;

function IndependencePanel() {
  const lesson = CURVES[IND_CURVE];
  const E = lesson.curve;
  // The first points the search finds on 389a1, by height (O left out).
  const points = useMemo(() => searchPoints(E, 400).slice(1, 1 + IND_COUNT).map((h) => h.point), [E]);
  const generatorIndex = useMemo(
    () => lesson.generators.map((G) => points.findIndex((P) => samePoint(P, G))),
    [points, lesson.generators],
  );
  const [ticked, setTicked] = useState<number[]>(() => generatorIndex.filter((i) => i >= 0));
  const chosen = useMemo(() => ticked.map((i) => points[i]), [ticked, points]);
  const check = useMemo(() => independenceCheck(E, chosen), [E, chosen]);
  // Greedy: how many of the ticked points are independent of the ones before them.
  const independentCount = useMemo(() => {
    const keep: RPoint[] = [];
    for (const P of chosen) if (independenceCheck(E, [...keep, P]).independent) keep.push(P);
    return keep.length;
  }, [E, chosen]);

  const toggle = (i: number) => setTicked((t) => (t.includes(i) ? t.filter((j) => j !== i) : [...t, i].sort((a, b) => a - b)));

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground">
            The first {IND_COUNT} points the search finds on 389a1, {lesson.equation}. Tick any of them:
          </div>
          <div className="flex flex-wrap gap-2">
            {points.map((P, i) => (
              <ToggleButton key={i} pressed={ticked.includes(i)} onPressedChange={() => toggle(i)} tone={generatorIndex.includes(i) ? 'emerald' : undefined} aria-label={`Point P${i + 1}, ${formatPoint(P)}`}>
                <span className="font-mono text-xs">
                  <MathText>{`P_${i + 1}`}</MathText> {formatPoint(P)}
                </span>
              </ToggleButton>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="text-xs underline underline-offset-2 text-muted-foreground" onClick={() => setTicked(generatorIndex.filter((i) => i >= 0))}>
              the two catalogue generators
            </button>
            <button type="button" className="text-xs underline underline-offset-2 text-muted-foreground" onClick={() => setTicked([0, 1, 2])}>
              the first three
            </button>
            <button type="button" className="text-xs underline underline-offset-2 text-muted-foreground" onClick={() => setTicked([])}>
              none
            </button>
          </div>
          <IndependenceCurve points={points} ticked={ticked} />
        </div>
        <div className="space-y-3">
          <DeterminantBar normalised={check.normalised} count={chosen.length} />
          <HeightMatrix matrix={check.matrix} names={ticked.map((i) => `P_${i + 1}`)} />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={chosen.length} label="points ticked" />
            <DemoStat value={chosen.length === 0 ? '1' : sci(check.determinant)} label="determinant of their height matrix" tone="amber" />
            <DemoStat value={independentCount} label="independent among them" tone="emerald" />
            <DemoStat value={chosen.length === 0 ? '—' : check.independent ? 'independent' : 'dependent'} label="verdict" alarming={chosen.length > 0 && !check.independent} />
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>points found</Key>
          <Key colour={INK.sum}>ticked</Key>
          <Key colour={INK.generator}>the catalogue generators</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {chosen.length === 0
            ? 'Tick points to compare their heights.'
            : check.independent
              ? `${chosen.length === 1 ? 'This point has infinite order, so on its own it is independent' : `These ${chosen.length} points are independent`}. Tick ${chosen.length === 1 ? 'more' : 'a third'} and watch the determinant: on a curve of rank 2 any three points are dependent.`
              : `Dependent: some combination with whole-number coefficients, not all zero, is the point at infinity, and the determinant is zero up to rounding (${sci(check.determinant)}). However they are ticked, no more than 2 of these points are independent. Rank from points: 2 (independent points found, and the catalogue’s proof that they generate).`}
        </DemoCallout>
        <DemoNote>
          The test: the points are dependent when det ⟨Pᵢ, Pⱼ⟩ divided by the product of the heights ĥ(Pᵢ) is below{' '}
          {sci(INDEPENDENCE_THRESHOLD)}, or a point has height 0 (finite order). Independent points give a determinant far above that; dependent
          ones give 10⁻¹⁵ or less, the rounding of 16-digit arithmetic. A numerical zero is evidence, not proof; the exact relation can then be
          found and checked with fractions, as in the demo before.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A determinant in scientific form with real superscripts. */
function sci(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  if (Math.abs(x) >= 1e-3 && Math.abs(x) < 1e4) return num(x, 6);
  return num(x);
}

function DeterminantBar({ normalised, count }: { normalised: number; count: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const right = width - 14;
      const y = height / 2 + 6;
      const lo = -20;
      const hi = 0;
      const X = (e: number) => left + ((e - lo) / (hi - lo)) * (right - left);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      for (let e = lo; e <= hi; e += 4) {
        ctx.beginPath();
        ctx.moveTo(X(e), y - 4);
        ctx.lineTo(X(e), y + 4);
        ctx.stroke();
        label(ctx, e === 0 ? '1' : `10^${e}`.replace('-', '−'), X(e), y + 18, INK.dim, 'center');
      }
      // Threshold.
      const th = Math.log10(INDEPENDENCE_THRESHOLD);
      ctx.strokeStyle = INK.sha;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(X(th), y - 18);
      ctx.lineTo(X(th), y + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'threshold', X(th), y - 22, INK.sha, 'center');
      if (count > 0) {
        const e = normalised > 0 ? Math.max(lo, Math.min(hi, Math.log10(normalised))) : lo;
        const independent = normalised > INDEPENDENCE_THRESHOLD;
        ctx.fillStyle = independent ? INK.generator : INK.sum;
        ctx.beginPath();
        ctx.arc(X(e), y, 7, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, e <= lo ? '≤ 10^−20' : '', X(e) + 10, y - 10, INK.sum);
      }
      label(ctx, 'det ÷ product of heights (log scale)', left, 14, INK.dim);
    },
    [normalised, count],
  );
  return <canvas ref={ref} className="h-[84px] w-full rounded-lg" aria-label="The determinant divided by the product of heights, on a log scale from 10 to the minus 20 to 1, with the threshold for dependence marked." />;
}

function IndependenceCurve({ points, ticked }: { points: RPoint[]; ticked: number[] }) {
  const lesson = CURVES[IND_CURVE];
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = drawCurveWindow(ctx, width, height, lesson.curve, lesson.window, true);
      points.forEach((P, i) => dot(ctx, plot, P, ticked.includes(i) ? INK.sum : INK.point, ticked.includes(i) ? 5 : 3.5, ticked.includes(i)));
      points.forEach((P, i) => {
        const f = toFloat(P);
        if (f === null || !ticked.includes(i)) return;
        const x = plot.x(f.x);
        const y = plot.y(f.y);
        if (x > plot.left && x < plot.left + plot.width && y > plot.top && y < plot.top + plot.height) label(ctx, `P_${i + 1}`, x + 8, y - 8, INK.sum);
      });
    },
    [points, ticked],
  );
  return <canvas ref={ref} className="h-[220px] w-full rounded-lg" aria-label="The real curve 389a1 with the first points found, the ticked ones ringed." />;
}
