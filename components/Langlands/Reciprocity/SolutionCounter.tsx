'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { polyEval, rootsMod } from '@/lib/langlands/polymod';
import { type PrimeSplit, type PurityReport, getPolynomial, purityAnalysis, splitTable } from '@/lib/langlands/reciprocity';
import { FONT, INK, MONO, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Legend, type LegendItem, RAMIFIED_LEGEND, patternColour, percent, rootsPhrase } from './shared';

/**
 * Count the roots of a polynomial modulo each prime. On top, one prime: the
 * residues 0 … p − 1 on a ring, each tried in turn. Below, every prime up to
 * 2000 as a tile coloured by its number of roots, which can be regrouped into
 * columns by p mod m. For the right m the columns turn solid: the root count
 * depends only on the residue class of p, which is a reciprocity law.
 */

const LIMIT = 2000;
const PRESETS = ['x2+1', 'x2-2', 'x2-5', 'x2+x+1', 'x3-2', 'x3-x-1'] as const;
const MODULI = [3, 4, 5, 8, 12, 20, 23] as const;
const RING_HEIGHT = 280;
const STRIP_HEIGHT = 320;
const HEADER = 32;
const SWEEP_SECONDS = 0.9;

interface Tile {
  index: number;
  x: number;
  y: number;
}

interface Column {
  x: number;
  width: number;
  /** The residue class, or null for the column of primes dividing m. */
  residue: number | null;
  pure: boolean;
  total: number;
}

interface StripLayout {
  size: number;
  tiles: Tile[];
  columns: Column[];
}

function layoutWrapped(width: number, height: number, count: number): StripLayout {
  const pad = 8;
  let size = 30;
  for (; size > 4; size--) {
    if (Math.floor((width - 2 * pad) / size) * Math.floor((height - 2 * pad) / size) >= count) break;
  }
  const cols = Math.max(1, Math.floor((width - 2 * pad) / size));
  const left = (width - cols * size) / 2;
  const tiles: Tile[] = [];
  for (let i = 0; i < count; i++) {
    tiles.push({ index: i, x: left + (i % cols) * size, y: pad + Math.floor(i / cols) * size });
  }
  return { size, tiles, columns: [] };
}

function layoutByResidue(width: number, height: number, splits: readonly PrimeSplit[], report: PurityReport): StripLayout {
  const pad = 8;
  const m = report.modulus;
  const groups: Array<{ residue: number | null; members: number[]; pure: boolean; total: number }> = report.classes.map((c) => ({
    residue: c.residue,
    members: [],
    pure: c.pure,
    total: c.total,
  }));
  const dividing: number[] = [];
  const byResidue = new Map(groups.map((g) => [g.residue, g]));
  splits.forEach((s, i) => {
    if (m % s.p === 0) dividing.push(i);
    else byResidue.get(s.p % m)?.members.push(i);
  });
  groups.push({ residue: null, members: dividing, pure: false, total: dividing.length });

  const columnWidth = (width - 2 * pad) / groups.length;
  const largest = Math.max(...groups.map((g) => g.members.length));
  const bodyHeight = height - 2 * pad - HEADER;
  let size = 26;
  for (; size > 3; size--) {
    const per = Math.floor((columnWidth - 4) / size);
    if (per >= 1 && per * Math.floor(bodyHeight / size) >= largest) break;
  }
  const per = Math.max(1, Math.floor((columnWidth - 4) / size));
  const tiles: Tile[] = [];
  const columns: Column[] = [];
  groups.forEach((g, k) => {
    const x0 = pad + k * columnWidth;
    const inner = x0 + (columnWidth - per * size) / 2;
    columns.push({ x: x0, width: columnWidth, residue: g.residue, pure: g.pure, total: g.total });
    g.members.forEach((index, j) => {
      tiles.push({ index, x: inner + (j % per) * size, y: pad + HEADER + Math.floor(j / per) * size });
    });
  });
  return { size, tiles, columns };
}

/** f(x) as an ordinary integer (exact for the small x and low degrees used here). */
function evaluate(coeffs: readonly number[], x: number): number {
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) acc = acc * x + coeffs[i];
  return acc;
}

export function SolutionCounter() {
  const [polyId, setPolyId] = useState<string>('x2+1');
  const [index, setIndex] = useState(5); // p = 13
  const [arranged, setArranged] = useState(false);
  const [modulus, setModulus] = useState<number>(4);
  const [revealed, setRevealed] = useState(0);
  const [probe, setProbe] = useState<number | null>(null);
  const layoutRef = useRef<StripLayout | null>(null);

  const poly = getPolynomial(polyId);
  const splits = useMemo(() => splitTable(poly.coeffs, LIMIT), [poly]);
  const split = splits[index];
  const p = split.p;
  const roots = useMemo(() => rootsMod(poly.coeffs, p), [poly, p]);
  const report = useMemo(() => purityAnalysis(splits, modulus), [splits, modulus]);

  const sweeping = revealed < p;
  useAnimationLoop((dt) => setRevealed((r) => Math.min(p, r + (dt * p) / SWEEP_SECONDS)), sweeping);

  const choosePrime = (i: number) => {
    setIndex(Math.max(0, Math.min(splits.length - 1, i)));
    setRevealed(0);
    setProbe(null);
  };
  const choosePoly = (id: string) => {
    setPolyId(id);
    setRevealed(0);
    setProbe(null);
  };

  // ── the ring: try every residue ──
  const ringRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 2 - 30;
      const dot = Math.max(1.1, Math.min(11, ((Math.PI * radius) / p) * 0.8));
      const rootSet = new Set(roots);
      const angle = (x: number) => -Math.PI / 2 + (2 * Math.PI * x) / p;
      const shown = Math.floor(revealed);

      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.stroke();

      // the sweeping hand
      if (sweeping) {
        const a = angle(Math.min(p - 1, shown));
        ctx.strokeStyle = INK.accentSoft;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + radius * Math.cos(a), cy + radius * Math.sin(a));
        ctx.stroke();
      }

      for (let x = 0; x < p; x++) {
        if (rootSet.has(x)) continue;
        const px = cx + radius * Math.cos(angle(x));
        const py = cy + radius * Math.sin(angle(x));
        disc(ctx, px, py, dot, x < shown ? 'rgba(148, 163, 184, 0.4)' : 'rgba(148, 163, 184, 0.13)');
      }
      for (const x of roots) {
        const px = cx + radius * Math.cos(angle(x));
        const py = cy + radius * Math.sin(angle(x));
        if (x < shown) {
          disc(ctx, px, py, Math.max(dot + 5, 8), INK.galoisSoft);
          disc(ctx, px, py, Math.max(dot, 4.5), INK.galois);
        } else {
          disc(ctx, px, py, dot, 'rgba(148, 163, 184, 0.13)');
        }
      }

      // numbers round the outside
      const outside = radius + Math.max(dot, 4.5) + 11;
      const place = (x: number, colour: string) => {
        const a = angle(x);
        label(ctx, String(x), cx + outside * Math.cos(a), cy + outside * Math.sin(a), colour, 'center', MONO);
      };
      if (p <= 31) for (let x = 0; x < p; x++) if (!rootSet.has(x)) place(x, INK.muted);
      for (const x of roots) if (x < shown) place(x, INK.galois);

      if (probe !== null && probe < p) {
        const a = angle(probe);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + radius * Math.cos(a), cy + radius * Math.sin(a), Math.max(dot, 4.5) + 4, 0, 2 * Math.PI);
        ctx.stroke();
        if (!rootSet.has(probe) && p > 31) place(probe, INK.accent);
      }

      // centre text
      label(ctx, `p = ${p}`, cx, cy - 34, INK.text, 'center', 'bold 22px ui-sans-serif, system-ui, sans-serif');
      label(ctx, `${poly.label} ≡ 0  (mod ${p})`, cx, cy - 8, INK.dim, 'center', FONT);
      if (probe !== null && probe < p) {
        const value = evaluate(poly.coeffs, probe);
        const residue = polyEval(poly.coeffs, probe, p);
        label(ctx, `x = ${probe}:  ${String(value).replace('-', '−')} ≡ ${residue}`, cx, cy + 16, residue === 0 ? INK.galois : INK.accent, 'center', MONO);
        label(ctx, residue === 0 ? 'a root' : 'not a root', cx, cy + 36, residue === 0 ? INK.galois : INK.muted, 'center', FONT);
      } else if (sweeping) {
        label(ctx, `trying x = ${Math.min(p - 1, shown)}`, cx, cy + 16, INK.accent, 'center', MONO);
      } else {
        const found = roots.length === 0 ? 'no roots' : `x = ${roots.join(', ')}`;
        label(ctx, rootsPhrase(roots.length), cx, cy + 16, roots.length ? INK.galois : INK.muted, 'center', 'bold 14px ui-sans-serif, system-ui, sans-serif');
        if (roots.length) label(ctx, found, cx, cy + 36, INK.galois, 'center', MONO);
      }
    },
    [poly, p, roots, revealed, probe, sweeping]
  );

  const onRingPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const turn = (Math.atan2(py - h / 2, px - w / 2) + Math.PI / 2) / (2 * Math.PI);
    setProbe(((Math.round(turn * p) % p) + p) % p);
  };

  // ── the strip: every prime up to 2000 ──
  const stripRef = useCanvas(
    (ctx, width, height) => {
      const layout = arranged ? layoutByResidue(width, height, splits, report) : layoutWrapped(width, height, splits.length);
      layoutRef.current = layout;
      const { size, tiles, columns } = layout;
      const gap = size >= 10 ? 1 : 0.5;

      for (const column of columns) {
        const mid = column.x + column.width / 2;
        const narrow = column.width < 34;
        const text = column.residue === null ? (narrow ? '|' : 'p | m') : narrow ? String(column.residue) : `≡ ${column.residue}`;
        label(ctx, text, mid, 16, column.residue === null ? INK.muted : INK.text, 'center', narrow ? '10px ui-monospace, Menlo, monospace' : MONO);
        if (column.residue !== null && column.total > 0) {
          ctx.fillStyle = column.pure ? INK.match : 'rgba(148, 163, 184, 0.3)';
          ctx.fillRect(column.x + 3, 29, column.width - 6, 3);
        }
      }

      for (const tile of tiles) {
        const s = splits[tile.index];
        const colour = s.ramified ? INK.bad : patternColour(s.degrees);
        ctx.fillStyle = colour;
        ctx.fillRect(tile.x + gap, tile.y + gap, size - 2 * gap, size - 2 * gap);
        if (size >= 24) {
          ctx.font = '9px ui-monospace, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = s.roots === 0 && !s.ramified ? 'rgba(226, 232, 240, 0.85)' : '#0a0a1a';
          ctx.fillText(String(s.p), tile.x + size / 2, tile.y + size / 2 + 0.5);
        }
      }

      const current = tiles.find((t) => t.index === index);
      if (current) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(current.x - 1, current.y - 1, size + 2, size + 2);
        ctx.strokeStyle = INK.accent;
        ctx.strokeRect(current.x - 3, current.y - 3, size + 6, size + 6);
      }
    },
    [splits, arranged, report, index]
  );

  const onStripClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const [px, py] = pointerPos(e);
    let best = -1;
    let bestDistance = Infinity;
    for (const tile of layout.tiles) {
      const d = Math.hypot(px - (tile.x + layout.size / 2), py - (tile.y + layout.size / 2));
      if (d < bestDistance) {
        bestDistance = d;
        best = tile.index;
      }
    }
    if (best >= 0 && bestDistance < Math.max(layout.size, 14)) choosePrime(best);
  };

  // ── readouts ──
  const unramified = useMemo(() => splits.filter((s) => !s.ramified), [splits]);
  const withRoot = useMemo(() => unramified.filter((s) => s.roots > 0).length, [unramified]);

  const legend: LegendItem[] = useMemo(() => {
    const seen = new Map<number, string>();
    for (const s of splits) if (!s.ramified && !seen.has(s.roots)) seen.set(s.roots, patternColour(s.degrees));
    const items = [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([count, colour]) => ({ colour, label: rootsPhrase(count) }));
    return [...items, RAMIFIED_LEGEND];
  }, [splits]);

  const occupied = report.classes.filter((c) => c.total > 0);
  const pureColumns = occupied.filter((c) => c.pure);
  const allPure = report.purity === 1;

  return (
    <DemoFrame>
      <canvas
        ref={ringRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: RING_HEIGHT }}
        aria-label={`The residues 0 to ${p - 1} on a ring; ${rootsPhrase(roots.length)} of ${poly.label} modulo ${p}`}
        onPointerDown={onRingPointer}
        onPointerMove={onRingPointer}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setProbe(null)}
      />
      <canvas
        ref={stripRef}
        className="block w-full cursor-pointer border-t border-white/10"
        style={{ height: STRIP_HEIGHT }}
        aria-label={`The primes up to ${LIMIT}, each coloured by the number of roots of ${poly.label} modulo that prime`}
        onClick={onStripClick}
      />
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
            label="Prime p"
            min={0}
            max={splits.length - 1}
            value={index}
            displayValue={`p = ${p}`}
            onValueChange={choosePrime}
          />
          <ActionButton onClick={() => choosePrime(index - 1)} disabled={index === 0}>
            Previous prime
          </ActionButton>
          <ActionButton onClick={() => choosePrime(index + 1)} disabled={index === splits.length - 1} primary>
            Next prime
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={arranged} onPressedChange={setArranged}>
            Arrange by p mod m
          </ToggleButton>
          <OptionGroup<number>
            aria-label="Modulus m"
            value={modulus}
            onValueChange={(m) => {
              setModulus(m);
              setArranged(true);
            }}
            options={MODULI.map((m) => ({ value: m, label: `m = ${m}` }))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={split.ramified ? `${roots.length} (repeated)` : roots.length} label={`roots modulo ${p}`} tone="amber" alarming={split.ramified} />
          <DemoStat value={`${p} mod ${modulus} = ${p % modulus}`} label="residue class of this prime" />
          <DemoStat
            value={`${withRoot} of ${unramified.length}`}
            label={`primes up to ${LIMIT} where a root exists`}
            tone="amber"
          />
          <DemoStat
            value={percent(report.purity, 0)}
            label={`of primes sit in a single-colour class modulo ${modulus}`}
            tone={allPure ? 'emerald' : undefined}
          />
        </div>
        <DemoCallout tone={arranged && allPure ? 'emerald' : undefined}>
          {!arranged ? (
            <>
              Each tile is a prime, from 2 on the left to 1999, coloured by how many roots {poly.label} has modulo
              that prime. In this order the colours look like noise. Press “Arrange by p mod m” and try a few values
              of m: the same tiles are dealt into columns by the remainder of p on division by m.
            </>
          ) : allPure ? (
            <>
              Every column is a single colour. The number of roots of {poly.label} modulo p depends only on the
              remainder of p on division by {modulus}: {describeLaw(report)}. A rule of this kind is a reciprocity
              law.
            </>
          ) : pureColumns.length > 0 ? (
            <>
              Modulo {modulus}, {pureColumns.length} of the {occupied.length} columns are a single colour (those
              with p ≡ {pureColumns.map((c) => c.residue).join(', ')}), but the rest are mixed, so p mod {modulus}{' '}
              does not settle the count. {poly.abelian ? 'Another modulus does better.' : 'None of the moduli here sorts every column for this cubic.'}
            </>
          ) : (
            <>
              Modulo {modulus} every column is still a mixture: knowing p mod {modulus} tells you nothing certain
              about the roots of {poly.label}. {poly.abelian ? 'Try another modulus.' : 'None of the moduli here sorts every column for this cubic.'}
            </>
          )}
        </DemoCallout>
        <Legend items={legend} />
        <DemoNote>
          Top: the residues 0 to p − 1 round a ring, each one tried in turn; roots light up amber. Point at a
          residue to see the value of the polynomial there. Bottom: the {splits.length} primes up to {LIMIT}; tap
          a tile to send that prime to the ring. When arranged, a green bar marks a column whose primes all have
          the same number of roots, and the last column holds the primes dividing m. Rose tiles are the finitely
          many primes where the polynomial has a repeated root; they are left out of the tally.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** "2 roots when p ≡ 1, no roots when p ≡ 3", read off the pure classes. */
function describeLaw(report: PurityReport): string {
  const byKey = new Map<string, number[]>();
  for (const c of report.classes) {
    if (c.total === 0) continue;
    const key = c.counts[0][0];
    byKey.set(key, [...(byKey.get(key) ?? []), c.residue]);
  }
  return [...byKey.entries()]
    .map(([key, residues]) => {
      const count = key.split('+').filter((d) => d === '1').length;
      return `${rootsPhrase(count)} when p ≡ ${residues.join(', ')}`;
    })
    .join('; ');
}
