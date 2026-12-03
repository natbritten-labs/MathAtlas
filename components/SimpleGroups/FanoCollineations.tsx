'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  FANO_GENERATORS,
  FANO_LINES,
  IDENTITY,
  applyMatrix,
  composeMatrices,
  lineImage,
  matrixOrder,
  matrixRows,
  pointLabel,
  type FanoMatrix,
} from '@/lib/simple-groups/fano';
import { cycleString } from '@/lib/simple-groups/permutation-groups';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';

/** Slot positions: the basis points at the corners, sums at midpoints, 111 in the middle. */
const SLOT: Record<number, [number, number]> = {
  1: [0, -1],
  2: [-0.866, 0.5],
  4: [0.866, 0.5],
  3: [-0.433, -0.25],
  5: [0.433, -0.25],
  6: [0, 0.5],
  7: [0, 0],
};
const LINE_COLORS = ['#f59e0b', '#38bdf8', '#f43f5e', '#34d399', '#a78bfa', '#fb923c', '#e879f9'];
const U = 150;
const DISC = 0.15;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** SVG path for a line slot: a segment through its points, or the inscribed circle. */
function linePath(line: readonly number[]): string {
  if ([3, 5, 6].every((p) => line.includes(p))) return '';
  const pts = line.map((p) => SLOT[p]);
  // The two farthest-apart points are the ends.
  let best = [pts[0], pts[1]];
  let d = 0;
  for (const a of pts)
    for (const b of pts) {
      const dd = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (dd > d) {
        d = dd;
        best = [a, b];
      }
    }
  return `M${best[0][0] * U},${best[0][1] * U}L${best[1][0] * U},${best[1][1] * U}`;
}

function isCollinear(a: number, b: number, c: number) {
  return (a ^ b) === c;
}

export function FanoCollineations() {
  const [current, setCurrent] = useState<FanoMatrix>(IDENTITY);
  const [previous, setPrevious] = useState<FanoMatrix>(IDENTITY);
  const [progress, setProgress] = useState(1);
  const [word, setWord] = useState<string[]>([]);
  const [building, setBuilding] = useState<number[] | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const frame = useRef(0);

  const go = (next: FanoMatrix, label: string | null) => {
    setPrevious(current);
    setCurrent(next);
    setProgress(0);
    setAnimKey((k) => k + 1);
    setWord((w) => (label === null ? [] : [...w, label].slice(-12)));
  };

  useEffect(() => {
    if (animKey === 0) return;
    const start = performance.now();
    const loop = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setProgress(p);
      if (p < 1) frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame.current);
  }, [animKey]);

  const t = ease(progress);
  const discPos = (v: number): [number, number] => {
    const a = SLOT[applyMatrix(previous, v)];
    const b = SLOT[applyMatrix(current, v)];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };

  // Slot line s now holds the image of original line ℓ with C(ℓ) = s.
  const holder = FANO_LINES.map((_, slot) => FANO_LINES.findIndex((__, l) => lineImage(current, l) === slot));
  const prevHolder = FANO_LINES.map((_, slot) => FANO_LINES.findIndex((__, l) => lineImage(previous, l) === slot));

  const startBuild = () => {
    if (current.join() !== IDENTITY.join()) go(IDENTITY, null);
    setBuilding([]);
  };
  const pickSlot = (slot: number) => {
    if (!building) return;
    const next = [...building, slot];
    if (next.length < 3) {
      setBuilding(next);
      return;
    }
    setBuilding(null);
    go([next[0], next[1], next[2]] as FanoMatrix, null);
  };
  const allowed = (slot: number) => {
    if (!building) return false;
    if (building.includes(slot)) return false;
    if (building.length === 2 && isCollinear(building[0], building[1], slot)) return false;
    return true;
  };
  const choices = building ? [7, 6, 4][building.length] : null;

  const perm = Array.from({ length: 7 }, (_, i) => applyMatrix(current, i + 1) - 1);
  const labels = Array.from({ length: 7 }, (_, i) => pointLabel(i + 1));
  const rows = matrixRows(current);
  const ord = matrixOrder(current);

  return (
    <DemoFrame>
      <div className="flex flex-col items-center gap-4 bg-[#0a0a1a] px-4 py-5 md:flex-row md:justify-center md:gap-10">
        <svg viewBox={`${-1.25 * U} ${-1.25 * U} ${2.5 * U} ${2.1 * U}`} className="h-auto w-full max-w-[400px]" role="img" aria-label="The Fano plane: 7 points and 7 lines, one of them drawn as a circle">
          {FANO_LINES.map((line, slot) => {
            const color = LINE_COLORS[progress < 1 ? prevHolder[slot] : holder[slot]];
            const opacity = progress < 1 ? 0.25 + 0.5 * Math.abs(1 - 2 * progress) : 0.85;
            const d = linePath(line);
            return d ? (
              <path key={slot} d={d} stroke={color} strokeWidth={4} strokeOpacity={opacity} strokeLinecap="round" />
            ) : (
              <circle key={slot} r={0.5 * U} fill="none" stroke={color} strokeWidth={4} strokeOpacity={opacity} />
            );
          })}
          {building &&
            [1, 2, 3, 4, 5, 6, 7].map((slot) => (
              <circle
                key={`slot-${slot}`}
                cx={SLOT[slot][0] * U}
                cy={SLOT[slot][1] * U}
                r={DISC * U + 7}
                fill="none"
                stroke={allowed(slot) ? '#fde68a' : '#334155'}
                strokeWidth={2}
                strokeDasharray={allowed(slot) ? '0' : '3 4'}
              />
            ))}
          {building?.map((slot, i) => (
            <text
              key={`tag-${slot}`}
              x={SLOT[slot][0] * U}
              y={SLOT[slot][1] * U - DISC * U - 12}
              textAnchor="middle"
              fontSize={12}
              fontFamily="ui-monospace, monospace"
              fill="#fde68a"
            >
              {pointLabel([1, 2, 4][i])} goes here
            </text>
          ))}
          {[1, 2, 3, 4, 5, 6, 7].map((v) => {
            const [px, py] = discPos(v);
            const basis = v === 1 || v === 2 || v === 4;
            return (
              <g key={v}>
                <circle cx={px * U} cy={py * U} r={DISC * U} fill="#0f172a" stroke={basis ? '#fde68a' : '#e2e8f0'} strokeWidth={basis ? 3 : 2} />
                <text x={px * U} y={py * U + 5} textAnchor="middle" fontSize={14} fontFamily="ui-monospace, monospace" fill="#f8fafc">
                  {pointLabel(v)}
                </text>
              </g>
            );
          })}
          {building &&
            [1, 2, 3, 4, 5, 6, 7].map((slot) => (
              <circle
                key={`hit-${slot}`}
                cx={SLOT[slot][0] * U}
                cy={SLOT[slot][1] * U}
                r={DISC * U + 8}
                fill="transparent"
                className={allowed(slot) ? 'cursor-pointer' : 'cursor-not-allowed'}
                onClick={() => allowed(slot) && pickSlot(slot)}
              />
            ))}
        </svg>
        <div className="space-y-3 text-sm text-white/85">
          <div>
            <div className="mb-1 text-xs text-white/60">The symmetry as a matrix over F₂</div>
            <div className="inline-grid grid-cols-3 gap-x-3 rounded border border-white/20 px-3 py-1.5 font-mono text-base">
              {rows.flat().map((b, i) => (
                <span key={i} className={b ? 'text-white' : 'text-white/40'}>
                  {b}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs text-white/60">On the 7 points</div>
            <div className="font-mono text-xs">
              {ord === 1 ? 'identity: every point stays put' : cycleString(perm, labels)}
            </div>
          </div>
          <div className="text-xs text-white/60">
            Order of this symmetry: <span className="font-mono text-white">{ord}</span>
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {FANO_GENERATORS.map((g) => (
            <ActionButton key={g.id} primary onClick={() => go(composeMatrices(current, g.matrix), g.name.split(' ')[0])} disabled={!!building}>
              {g.name}
            </ActionButton>
          ))}
          <ActionButton onClick={() => go(IDENTITY, null)} disabled={!!building}>
            Reset
          </ActionButton>
          <ActionButton onClick={building ? () => setBuilding(null) : startBuild}>
            {building ? 'Cancel' : 'Build one yourself'}
          </ActionButton>
        </div>
        {building ? (
          <DemoCallout>
            Where should <span className="font-mono">{pointLabel([1, 2, 4][building.length])}</span> go? Tap a
            ringed spot: {choices} choices.
            {building.length === 2 && ' The third point cannot sit on the line through the first two, or lines would break.'}
            <span className="mt-1 block text-xs text-muted-foreground">
              7 × 6 × 4 = 168: the three corner points can go to any three points not on one line, and that choice
              decides everything else.
            </span>
          </DemoCallout>
        ) : (
          <DemoCallout>
            Every move permutes the 7 points and carries each colored line onto a line: the three points of a
            color always land on a straight line or the circle.
            {word.length > 0 && <span className="mt-1 block text-xs text-muted-foreground">Moves so far: {word.join(' · ')}</span>}
          </DemoCallout>
        )}
        <DemoNote>
          Each point is a nonzero vector of three bits; a line is three points that add to zero. Spin is
          multiplication by x in the field with 8 elements, Twist is the Frobenius map a ↦ a², and Shear adds the
          third coordinate to the first.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
