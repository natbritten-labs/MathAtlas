'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { analyseBundle, torusGridMap, type BundleGeometry, type Mat2 } from '@/lib/poincare/geometries';
import { GLUE, INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Demo 3: a torus bundle over the circle. The reader types a 2 × 2 integer matrix A; the torus × [0, 1]
 * with its ends glued by A is a closed 3-manifold, and its geometry is decided by A's trace (and
 * determinant): finite order → flat, parabolic → Nil, Anosov → Sol. The torus picture shows A acting on
 * a grid of dots and on the two loops round the torus; Play applies it again and again.
 */

const GRID = 60;
const MAX_ENTRY = 50;
const SIZE = 340;

type Entries = [string, string, string, string];

const PRESETS: { label: string; entries: Entries }[] = [
  { label: 'Cat map', entries: ['2', '1', '1', '1'] },
  { label: 'Shear', entries: ['1', '1', '0', '1'] },
  { label: 'Quarter turn', entries: ['0', '−1', '1', '0'] },
  { label: 'Sixth turn', entries: ['1', '−1', '1', '0'] },
  { label: 'Identity', entries: ['1', '0', '0', '1'] },
  { label: 'Flip (det −1)', entries: ['0', '1', '1', '0'] },
  { label: 'Stretch by 2 (not allowed)', entries: ['2', '0', '0', '1'] },
];

function parseEntry(text: string): number | null {
  const t = text.trim().replace(/[−–]/g, '-');
  if (!/^-?\d+$/.test(t)) return null;
  return Number(t);
}

const fmtSigned = (x: number, digits = 3) => {
  const s = Math.abs(x) < 5e-13 ? 0 : x;
  return `${s < 0 ? '−' : ''}${Math.abs(s).toFixed(digits)}`;
};

interface GeometryEntry {
  id: string;
  name: string;
  example: string;
  bundle?: BundleGeometry;
}

const EIGHT: GeometryEntry[] = [
  { id: 'S3', name: 'S³ — spherical', example: 'S³ itself, lens spaces, Poincaré’s homology sphere' },
  { id: 'E3', name: 'E³ — flat', example: 'the 3-torus; torus bundles whose map has finite order', bundle: 'E3' },
  { id: 'H3', name: 'H³ — hyperbolic', example: 'the Seifert–Weber space; the figure-eight knot complement' },
  { id: 'S2R', name: 'S² × ℝ', example: 'S² × S¹' },
  { id: 'H2R', name: 'H² × ℝ', example: 'a surface of genus 2 or more, times a circle' },
  { id: 'Nil', name: 'Nil', example: 'the Heisenberg nilmanifold: the torus bundle with a shear', bundle: 'Nil' },
  { id: 'Sol', name: 'Sol', example: 'a torus bundle with a stretching (Anosov) map, such as the cat map', bundle: 'Sol' },
  { id: 'SL2', name: 'SL̃(2, ℝ)', example: 'the unit tangent bundle of a hyperbolic surface' },
];

/** The colour of a dot by where it started: four quadrants, and an amber letter F (which shows turns and flips). */
function startColour(i: number, j: number): string {
  const x = i / GRID;
  const y = j / GRID;
  const inF = (x > 0.3 && x < 0.4 && y > 0.2 && y < 0.8) || (x >= 0.4 && x < 0.7 && y > 0.7 && y < 0.8) || (x >= 0.4 && x < 0.6 && y > 0.45 && y < 0.55);
  if (inF) return INK.loop;
  return x < 0.5 ? (y < 0.5 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(232, 121, 249, 0.55)') : y < 0.5 ? 'rgba(163, 230, 53, 0.5)' : 'rgba(148, 163, 184, 0.45)';
}

function TorusPicture({ A, steps }: { A: Mat2 | null; steps: number }) {
  const colours = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) out.push(startColour(i, j));
    return out;
  }, []);
  // Positions after `steps` applications, built up one step at a time from the last ones computed.
  const cache = useRef<{ A: Mat2 | null; steps: number; pos: Int32Array } | null>(null);
  const positions = useMemo(() => {
    const fresh = () => {
      const pos = new Int32Array(2 * GRID * GRID);
      for (let i = 0; i < GRID; i++)
        for (let j = 0; j < GRID; j++) {
          pos[2 * (i * GRID + j)] = i;
          pos[2 * (i * GRID + j) + 1] = j;
        }
      return pos;
    };
    let c = cache.current;
    if (!c || c.A !== A || c.steps > steps) c = { A, steps: 0, pos: fresh() };
    if (A) {
      const pos = c.pos.slice();
      for (let s = c.steps; s < steps; s++)
        for (let k = 0; k < GRID * GRID; k++) {
          const [x, y] = torusGridMap(A, pos[2 * k], pos[2 * k + 1], GRID);
          pos[2 * k] = x;
          pos[2 * k + 1] = y;
        }
      c = { A, steps, pos };
    }
    cache.current = c;
    return c.pos;
  }, [A, steps]);

  /** Aᵏ applied to the two loops round the torus: the columns of Aᵏ. */
  const loops = useMemo(() => {
    if (!A) return null;
    let M: Mat2 = [
      [1, 0],
      [0, 1],
    ];
    for (let s = 0; s < steps; s++) {
      M = [
        [A[0][0] * M[0][0] + A[0][1] * M[1][0], A[0][0] * M[0][1] + A[0][1] * M[1][1]],
        [A[1][0] * M[0][0] + A[1][1] * M[1][0], A[1][0] * M[0][1] + A[1][1] * M[1][1]],
      ];
      if (!M.flat().every((v) => Math.abs(v) < 1e6)) return null;
    }
    return [
      [M[0][0], M[1][0]],
      [M[0][1], M[1][1]],
    ] as [number, number][];
  }, [A, steps]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const side = Math.max(60, Math.min(width - 24, height - 24, SIZE));
      const left = (width - side) / 2;
      const top = (height - side) / 2;
      const X = (x: number) => left + x * side;
      const Y = (y: number) => top + side - y * side;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fillRect(left, top, side, side);
      const dot = Math.max(1.5, side / GRID / 2.4);
      for (let k = 0; k < GRID * GRID; k++) {
        ctx.fillStyle = colours[k];
        ctx.fillRect(X(positions[2 * k] / GRID) - dot / 2, Y(positions[2 * k + 1] / GRID) - dot / 2, dot, dot);
      }
      // The images of the loops a (along the bottom) and b (up the side), wrapped round the torus.
      if (loops) {
        loops.forEach(([p, q], idx) => {
          const crossings = Math.abs(p) + Math.abs(q);
          if (crossings > 160 || crossings === 0) return;
          ctx.strokeStyle = GLUE[idx];
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.9;
          // Walk along t ↦ t(p, q), breaking the line wherever it wraps.
          const cuts = new Set<number>([0, 1]);
          for (let m = 1; m < Math.abs(p); m++) cuts.add(m / Math.abs(p));
          for (let m = 1; m < Math.abs(q); m++) cuts.add(m / Math.abs(q));
          const ts = [...cuts].sort((a, b) => a - b);
          for (let s = 0; s + 1 < ts.length; s++) {
            const t0 = ts[s];
            const t1 = ts[s + 1];
            const mid = (t0 + t1) / 2;
            const ox = Math.floor(mid * p);
            const oy = Math.floor(mid * q);
            ctx.beginPath();
            ctx.moveTo(X(t0 * p - ox), Y(t0 * q - oy));
            ctx.lineTo(X(t1 * p - ox), Y(t1 * q - oy));
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        });
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, side, side);
    },
    [positions, loops, colours],
  );

  return <canvas ref={ref} className="block h-[340px] w-full" aria-label="The square torus with A applied to a grid of dots and to the two loops round it" />;
}

export function WhichGeometry() {
  const [entries, setEntries] = useState<Entries>(PRESETS[0].entries);
  const [steps, setSteps] = useState(0);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  const parsed = entries.map(parseEntry);
  const key = parsed.every((x) => x !== null) ? parsed.join(',') : '';
  // Keep one Mat2 object per matrix, so the torus picture's caches are keyed on the matrix, not the render.
  const matrix = useMemo<Mat2 | null>(() => {
    if (!key) return null;
    const [a, b, c, d] = key.split(',').map(Number);
    return [
      [a, b],
      [c, d],
    ];
  }, [key]);
  const analysis = useMemo(() => (matrix ? analyseBundle(matrix, MAX_ENTRY) : null), [matrix]);
  const valid = analysis?.valid ? analysis : null;

  const setEntry = (i: number, text: string) => {
    const next = entries.slice() as Entries;
    next[i] = text;
    setEntries(next);
    // A new matrix: start the picture again.
    setSteps(0);
    setRunning(false);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current >= 0.7) {
      clock.current = 0;
      setSteps((s) => s + 1);
    }
  }, running && !!valid);

  const reason = !matrix ? 'Type a whole number in each box.' : analysis && !analysis.valid ? analysis.reason : null;
  const tone = valid ? (valid.geometry === 'E3' ? 'blue' : valid.geometry === 'Nil' ? 'amber' : 'purple') : 'rose';

  const kindText = valid
    ? valid.kind === 'periodic'
      ? `finite order, A${supOrder(valid.order)} = I`
      : valid.kind === 'parabolic'
        ? 'parabolic'
        : 'Anosov'
    : '—';
  const eig = valid
    ? valid.eigenvalues[0].im === 0
      ? `${fmtSigned(valid.eigenvalues[0].re)}, ${fmtSigned(valid.eigenvalues[1].re)}`
      : `${fmtSigned(valid.eigenvalues[0].re)} ± ${Math.abs(valid.eigenvalues[0].im).toFixed(3)}i`
    : '—';
  const geometryName = valid ? (valid.geometry === 'E3' ? 'E³ (flat)' : valid.geometry) : '—';
  const why = valid
    ? valid.kind === 'periodic'
      ? valid.orientable
        ? `|trace| < 2 or A = ±I, so some power of A is the identity.`
        : 'trace 0 and det −1, so A is a reflection and A² = I.'
      : valid.kind === 'parabolic'
        ? '|trace| = 2 but A ≠ ±I: A is a shear, fixing one direction and sliding everything along it.'
        : `|trace| > ${valid.orientable ? 2 : 0}: the eigenvalues are real, one bigger than 1 and one smaller, so A stretches one direction and squeezes another.`
    : '';
  const example = valid
    ? valid.geometry === 'E3'
      ? valid.order === 1
        ? 'the 3-torus itself'
        : `a flat manifold: the torus bundle comes back to itself after ${valid.order} times round, so ${valid.order} copies stacked make the 3-torus`
      : valid.geometry === 'Nil'
        ? 'a nilmanifold: the torus twists by a shear as you go round, like the Heisenberg group'
        : `a Sol manifold: each time round, lengths along one direction grow by ${valid.stretch?.toFixed(3)} and along another shrink by the same factor`
    : '';

  return (
    <DemoFrame>
      <div className="grid gap-0 border-b lg:grid-cols-[1fr_300px]">
        <div style={{ background: INK.background }}>
          <TorusPicture A={valid ? matrix : null} steps={valid ? steps : 0} />
        </div>
        <div className="space-y-2 border-t p-4 lg:border-l lg:border-t-0">
          <div className="text-xs font-semibold text-muted-foreground">The eight geometries, with an example each</div>
          <ul className="space-y-1.5 text-xs">
            {EIGHT.map((g) => {
              const on = !!valid && g.bundle === valid.geometry;
              return (
                <li key={g.id} className={`rounded-md border px-2 py-1.5 ${on ? 'border-primary bg-primary/15' : 'border-transparent'}`} aria-current={on ? 'true' : undefined}>
                  <span className={`font-semibold ${on ? 'text-foreground' : 'text-muted-foreground'}`}>{g.name}</span>
                  <span className="block text-muted-foreground">{g.example}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm">A =</span>
            <div className="grid grid-cols-2 gap-1 border-x-2 border-muted-foreground/60 px-1.5 py-0.5">
              {entries.map((e, i) => (
                <input
                  key={i}
                  value={e}
                  onChange={(ev) => setEntry(i, ev.target.value)}
                  inputMode="numeric"
                  aria-label={`Matrix entry, row ${i < 2 ? 1 : 2}, column ${(i % 2) + 1}`}
                  className={`h-9 w-14 rounded border bg-background text-center font-mono text-sm ${parsed[i] === null ? 'border-rose-500' : ''}`}
                />
              ))}
            </div>
          </div>
          <SimButtons running={running} onToggle={() => setRunning((r) => !r && !!valid)} onStep={() => valid && setSteps((s) => s + 1)} onReset={() => { setSteps(0); setRunning(false); }} />
          <span className="text-xs text-muted-foreground">applied {steps} {steps === 1 ? 'time' : 'times'}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              primary={p.entries.join() === entries.join()}
              onClick={() => {
                setEntries(p.entries);
                setSteps(0);
                setRunning(false);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={valid ? fmtSigned(valid.trace, 0) : '—'} label="trace" />
          <DemoStat value={matrix ? fmtSigned(matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0], 0) : '—'} label="determinant" alarming={!!matrix && !valid} />
          <DemoStat value={eig} label="eigenvalues" />
          <DemoStat value={valid ? (valid.stretch ? valid.stretch.toFixed(4) : valid.order ? `order ${valid.order}` : '—') : '—'} label="stretch factor, or order" />
          <DemoStat value={valid ? valid.h1Text : '—'} label="H₁ of the 3-manifold" />
          <DemoStat value={geometryName} label="geometry" tone={tone} />
          <DemoStat value={valid ? (valid.orientable ? 'yes' : 'no') : '—'} label="orientable" />
          <DemoStat value={kindText} label="type of map" />
        </div>
        <DemoCallout tone={tone}>
          {reason ? (
            <>
              <strong>Not a torus bundle.</strong> {reason}
            </>
          ) : valid ? (
            <>
              <strong>Geometry {geometryName}.</strong> {why} The torus crossed with an interval, its two ends glued by A, is {example}.
              {!valid.orientable && ' Because det A = −1, the gluing flips the torus over, so this 3-manifold is not orientable.'}
            </>
          ) : null}
        </DemoCallout>
        <Legend>
          <Key colour={GLUE[0]}>loop a (once round horizontally), carried along by A</Key>
          <Key colour={GLUE[1]}>loop b (once round vertically), carried along by A</Key>
          <Key colour={INK.loop}>the letter F, to show turns and flips</Key>
        </Legend>
        <DemoNote>
          The square is a torus: its opposite edges are glued. A acts on it because it maps whole-number points to whole-number points; it is a homeomorphism exactly when
          det A = ±1. The picture is a grid of {GRID} × {GRID} dots, so even the cat map must eventually bring them all back; on the real torus, it never does. H₁ = ℤ ⊕
          coker(A − I) comes from the Smith normal form of A − I.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function supOrder(order: number | null): string {
  if (order === null) return 'ⁿ';
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(order)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}
