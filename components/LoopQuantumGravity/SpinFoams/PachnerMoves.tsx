'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { wigner6j } from '@/lib/loop-quantum-gravity/recoupling';
import { isAdmissibleTriple } from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 640;
const CANVAS_H = 330;
const LEFT_CX = 168;
const LEFT_CY = 158;
const RIGHT_CX = 470;
const RIGHT_CY = 158;

type Mode = 'move23' | 'move14' | 'histories';

interface P3 {
  x: number;
  y: number;
  z: number;
}

const p3 = (x: number, y: number, z: number): P3 => ({ x, y, z });

/** The bipyramid: a triangle with an apex above and an apex below. */
const TRIANGLE: P3[] = [0, 1, 2].map((i) => {
  const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
  return p3(1.75 * Math.cos(a), 0, 1.75 * Math.sin(a));
});
const APEX_UP = p3(0, 1.85, 0);
const APEX_DOWN = p3(0, -1.85, 0);

/** A tetrahedron and the point that will land inside it. */
const TET: P3[] = [
  p3(1.25, 1.25, 1.25),
  p3(1.25, -1.25, -1.25),
  p3(-1.25, 1.25, -1.25),
  p3(-1.25, -1.25, 1.25),
];
const INTERIOR = p3(0, 0, 0);

const TET_EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];

function project(v: P3, azimuth: number, scaleFactor: number, cx: number, cy: number) {
  const ca = Math.cos(azimuth);
  const sa = Math.sin(azimuth);
  const x = v.x * ca + v.z * sa;
  const z = -v.x * sa + v.z * ca;
  const ce = Math.cos(0.36);
  const se = Math.sin(0.36);
  return {
    x: cx + x * scaleFactor,
    y: cy - (v.y * ce - z * se) * scaleFactor,
    depth: v.y * se + z * ce,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: P3, b: P3, t: number): P3 =>
  p3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

interface Term {
  x: number;
  weight: number;
  product: number;
  value: number;
}

interface Identity {
  terms: Term[];
  sum: number;
  product: number;
  difference: number;
}

/**
 * The Biedenharn-Elliott identity, which is the 2-3 Pachner move written in
 * representation theory. The nine spins live on the boundary of the bipyramid;
 * the sum runs over the one internal edge the move creates, with the
 * Ponzano-Regge face weight (2x + 1).
 */
function biedenharnElliott(s: number[]): Identity {
  const [a, b, c, d, e, f, p, q, r] = s;
  const total = s.reduce((sum, v) => sum + v, 0);
  const lo = Math.max(Math.abs(a - b), Math.abs(c - d), Math.abs(e - f));
  const hi = Math.min(a + b, c + d, e + f);
  const terms: Term[] = [];
  let sum = 0;
  for (let x = lo; x <= hi + 1e-9; x += 1) {
    const product =
      wigner6j(a, b, x, c, d, p) * wigner6j(c, d, x, e, f, q) * wigner6j(e, f, x, b, a, r);
    if (product === 0) continue;
    const sign = Math.round(total + x) % 2 === 0 ? 1 : -1;
    const weight = sign * (2 * x + 1);
    const value = weight * product;
    terms.push({ x, weight, product, value });
    sum += value;
  }
  const twoTetrahedra = wigner6j(p, q, r, e, a, d) * wigner6j(p, q, r, f, b, c);
  return { terms, sum, product: twoTetrahedra, difference: sum - twoTetrahedra };
}

/**
 * How many ways the four new internal edges of a 1-4 move can be labelled with
 * spins up to a cutoff. Every triangle of the subdivided tetrahedron has to be
 * admissible, which couples the four new spins to each other and to the six that
 * were already there.
 */
function labellingCount(boundary: number[], cutoff: number): number {
  // boundary in the order l01, l02, l03, l12, l13, l23.
  const pairs: [number, number, number][] = [
    [0, 1, boundary[0]],
    [0, 2, boundary[1]],
    [0, 3, boundary[2]],
    [1, 2, boundary[3]],
    [1, 3, boundary[4]],
    [2, 3, boundary[5]],
  ];
  const values: number[] = [];
  for (let v = 0.5; v <= cutoff + 1e-9; v += 0.5) values.push(v);
  let count = 0;
  const k = [0, 0, 0, 0];
  const recurse = (index: number) => {
    if (index === 4) {
      for (const [i, j, l] of pairs) {
        if (!isAdmissibleTriple(k[i], k[j], l)) return;
      }
      count += 1;
      return;
    }
    for (const v of values) {
      k[index] = v;
      recurse(index + 1);
    }
  };
  recurse(0);
  return count;
}

const SPIN_NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'p', 'q', 'r'];

const IDENTITY_PRESETS: { label: string; spins: number[] }[] = [
  { label: 'all ones', spins: [1, 1, 1, 1, 1, 1, 1, 1, 1] },
  { label: 'mixed', spins: [2, 1, 1, 2, 1, 2, 1, 2, 2] },
  { label: 'larger', spins: [2, 2, 3, 1, 2, 2, 2, 3, 1] },
];

const TETRA_BOUNDARY = [1, 1, 1, 1, 1, 1];

/**
 * The elementary moves a spin foam vertex performs on a triangulation.
 *
 * A spin foam is a history, and in three dimensions the history is built out of
 * two local moves on a triangulation: the 2-3 move, in which two tetrahedra
 * sharing a face are replaced by three sharing an edge, and the 1-4 move, in
 * which a tetrahedron is subdivided around an interior point. Every vertex of
 * the two-complex is one of these, and the amplitude of a history is the product
 * of the amplitudes of its moves.
 *
 * The reason three-dimensional gravity is exactly solvable is that the amplitude
 * does not depend on which history you take. That is the Biedenharn-Elliott
 * identity for 6j symbols, checked here term by term. Four dimensions has no
 * such luck: the analogous statement fails, the sum over two-complexes has to be
 * taken seriously, and nobody knows how to organise it.
 */
export function PachnerMoves({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef(0.6);
  const frameRef = useRef(0);
  const [mode, setMode] = useState<Mode>('move23');
  const [morph, setMorph] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [spins, setSpins] = useState<number[]>([2, 1, 1, 2, 1, 2, 1, 2, 2]);
  const [branch, setBranch] = useState<0 | 1>(1);
  const [cutoff, setCutoff] = useState(3);

  const identity = useMemo(() => biedenharnElliott(spins), [spins]);
  const counts = useMemo(
    () =>
      [1, 2, 3, 4, 5, 6].map((c) => ({
        cutoff: c,
        count: labellingCount(TETRA_BOUNDARY, c),
      })),
    []
  );
  const currentCount = counts.find((c) => c.cutoff === cutoff)?.count ?? 0;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const u = morph;
    const az = rotationRef.current;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.lineJoin = 'round';

    const stroke = (
      a: { x: number; y: number },
      b: { x: number; y: number },
      colour: string,
      width = 1.5,
      dash: number[] = []
    ) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const fillPoly = (pts: { x: number; y: number }[], colour: string) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fill();
    };

    const dot = (p: { x: number; y: number }, colour: string, r = 3.4) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.font = '11px ui-sans-serif, system-ui';
    ctx.textAlign = 'center';

    if (mode === 'move23') {
      const T = TRIANGLE.map((v) => project(v, az, 44, LEFT_CX, LEFT_CY));
      const A = project(APEX_UP, az, 44, LEFT_CX, LEFT_CY);
      const B = project(APEX_DOWN, az, 44, LEFT_CX, LEFT_CY);

      // The face that is about to disappear.
      fillPoly(T, `rgba(52,211,153,${0.3 * (1 - u)})`);
      // The three faces that replace it, each containing the new edge.
      for (let i = 0; i < 3; i++) {
        fillPoly([A, B, T[i]], `rgba(251,191,36,${0.16 * u})`);
      }
      for (let i = 0; i < 3; i++) {
        stroke(T[i], T[(i + 1) % 3], 'rgba(148,163,184,0.9)');
        stroke(T[i], A, 'rgba(148,163,184,0.9)');
        stroke(T[i], B, 'rgba(148,163,184,0.9)');
      }
      stroke(T[0], T[1], `rgba(52,211,153,${1 - u})`, 2);
      stroke(T[1], T[2], `rgba(52,211,153,${1 - u})`, 2);
      stroke(T[2], T[0], `rgba(52,211,153,${1 - u})`, 2);
      stroke(A, B, `rgba(251,191,36,${u})`, 2.6, [6, 4]);
      [...T, A, B].forEach((p) => dot(p, '#f8fafc'));

      ctx.fillStyle = '#94a3b8';
      ctx.fillText(
        u < 0.5
          ? 'two tetrahedra glued on the shaded face'
          : 'three tetrahedra around the new dashed edge',
        LEFT_CX,
        CANVAS_H - 14
      );

      // Dual graph: nodes are tetrahedra, links are shared faces.
      const beforeNodes = [
        { x: RIGHT_CX, y: RIGHT_CY - 46 },
        { x: RIGHT_CX, y: RIGHT_CY + 46 },
      ];
      ctx.globalAlpha = 1 - u;
      stroke(beforeNodes[0], beforeNodes[1], '#34d399', 2);
      for (const n of beforeNodes) {
        for (let i = 0; i < 3; i++) {
          const a = (i * 2 * Math.PI) / 3 + (n.y < RIGHT_CY ? -Math.PI / 2 : Math.PI / 2);
          stroke(
            n,
            { x: n.x + 34 * Math.cos(a), y: n.y + 34 * Math.sin(a) },
            'rgba(148,163,184,0.7)',
            1.2
          );
        }
        dot(n, '#34d399', 5);
      }
      ctx.globalAlpha = u;
      const afterNodes = [0, 1, 2].map((i) => {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        return { x: RIGHT_CX + 44 * Math.cos(a), y: RIGHT_CY + 44 * Math.sin(a) };
      });
      for (let i = 0; i < 3; i++) {
        stroke(afterNodes[i], afterNodes[(i + 1) % 3], '#fbbf24', 2);
      }
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        for (const d of [-0.5, 0.5]) {
          stroke(
            afterNodes[i],
            {
              x: afterNodes[i].x + 32 * Math.cos(a + d),
              y: afterNodes[i].y + 32 * Math.sin(a + d),
            },
            'rgba(148,163,184,0.7)',
            1.2
          );
        }
        dot(afterNodes[i], '#fbbf24', 5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#64748b';
      ctx.fillText('the dual graph: one node per tetrahedron', RIGHT_CX, CANVAS_H - 14);
    } else if (mode === 'move14') {
      const V = TET.map((v) => project(v, az, 40, LEFT_CX, LEFT_CY));
      const Q = project(INTERIOR, az, 40, LEFT_CX, LEFT_CY);
      for (const [i, j] of TET_EDGES) {
        stroke(V[i], V[j], 'rgba(148,163,184,0.9)', 1.5);
      }
      for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) {
          fillPoly([Q, V[i], V[j]], `rgba(251,191,36,${0.09 * u})`);
        }
      }
      for (let i = 0; i < 4; i++) {
        const grown = project(
          lerp3(INTERIOR, TET[i], Math.min(1, u * 1.4)),
          az,
          40,
          LEFT_CX,
          LEFT_CY
        );
        stroke(Q, grown, `rgba(251,191,36,${u})`, 2.2);
      }
      V.forEach((p) => dot(p, '#f8fafc'));
      if (u > 0.02) dot(Q, '#fbbf24', 4.2 * Math.min(1, u * 2));
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(
        u < 0.5 ? 'one tetrahedron' : 'four tetrahedra around an interior point',
        LEFT_CX,
        CANVAS_H - 14
      );

      ctx.globalAlpha = 1 - u;
      const single = { x: RIGHT_CX, y: RIGHT_CY };
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        stroke(
          single,
          { x: single.x + 44 * Math.cos(a), y: single.y + 44 * Math.sin(a) },
          'rgba(148,163,184,0.7)',
          1.2
        );
      }
      dot(single, '#34d399', 5);
      ctx.globalAlpha = u;
      const quad = [0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        return { x: RIGHT_CX + 40 * Math.cos(a), y: RIGHT_CY + 40 * Math.sin(a) };
      });
      for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) stroke(quad[i], quad[j], '#fbbf24', 1.8);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        stroke(
          quad[i],
          { x: quad[i].x + 30 * Math.cos(a), y: quad[i].y + 30 * Math.sin(a) },
          'rgba(148,163,184,0.7)',
          1.2
        );
        dot(quad[i], '#fbbf24', 5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#64748b';
      ctx.fillText('one node becomes four, joined pairwise', RIGHT_CX, CANVAS_H - 14);
    } else {
      // Two histories with the same boundary, drawn as a lens.
      const start = { x: 70, y: CANVAS_H / 2 };
      const end = { x: CANVAS_W - 70, y: CANVAS_H / 2 };
      const upper = { x: CANVAS_W / 2, y: 76 };
      const lowerA = { x: CANVAS_W / 2 - 78, y: 244 };
      const lowerB = { x: CANVAS_W / 2 + 78, y: 244 };

      const upperColour = branch === 0 ? '#34d399' : 'rgba(148,163,184,0.45)';
      const lowerColour = branch === 1 ? '#fbbf24' : 'rgba(148,163,184,0.45)';
      stroke(start, upper, upperColour, branch === 0 ? 2.6 : 1.4);
      stroke(upper, end, upperColour, branch === 0 ? 2.6 : 1.4);
      stroke(start, lowerA, lowerColour, branch === 1 ? 2.6 : 1.4);
      stroke(lowerA, lowerB, lowerColour, branch === 1 ? 2.6 : 1.4);
      stroke(lowerB, end, lowerColour, branch === 1 ? 2.6 : 1.4);

      dot(upper, upperColour, 7);
      dot(lowerA, lowerColour, 7);
      dot(lowerB, lowerColour, 7);
      dot(start, '#f8fafc', 8);
      dot(end, '#f8fafc', 8);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('same initial', start.x, start.y - 20);
      ctx.fillText('boundary', start.x, start.y + 28);
      ctx.fillText('same final', end.x, end.y - 20);
      ctx.fillText('boundary', end.x, end.y + 28);
      ctx.fillStyle = branch === 0 ? '#a7f3d0' : '#64748b';
      ctx.fillText('history A: two tetrahedra, no sum', upper.x, upper.y - 18);
      ctx.fillStyle = branch === 1 ? '#fde68a' : '#64748b';
      ctx.fillText(
        'history B: 2-3 move, three tetrahedra, one internal edge summed',
        CANVAS_W / 2,
        lowerA.y + 32
      );
      ctx.fillStyle = '#64748b';
      ctx.fillText('click a branch', CANVAS_W / 2, CANVAS_H / 2 + 4);
    }

    ctx.textAlign = 'left';
  }, [mode, morph, branch]);

  useEffect(() => {
    const loop = () => {
      if (mode !== 'histories') rotationRef.current += 0.0035;
      draw();
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw, mode]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let direction = morph < 0.5 ? 1 : -1;
    const step = () => {
      setMorph((m) => {
        const next = m + direction * 0.012;
        if (next >= 1) {
          direction = -1;
          return 1;
        }
        if (next <= 0) {
          direction = 1;
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // The direction flips inside the loop; restarting on every morph change
    // would freeze it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const setSpin = (index: number, delta: number) => {
    setSpins((prev) => {
      const next = [...prev];
      next[index] = Math.min(5, Math.max(0, next[index] + delta));
      return next;
    });
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'histories') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const y = ((event.clientY - rect.top) * CANVAS_H) / rect.height;
    setBranch(y < CANVAS_H / 2 ? 0 : 1);
  };

  const maxTerm = Math.max(...identity.terms.map((t) => Math.abs(t.value)), 1e-12);
  const branchValue = branch === 0 ? identity.product : identity.sum;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {(
          [
            ['move23', 'the 2-3 move'],
            ['move14', 'the 1-4 move'],
            ['histories', 'does the history matter?'],
          ] as [Mode, string][]
        ).map(([id, label]) => (
          <ToggleButton pressed={mode === id} onPressedChange={() => setMode(id)} key={id}>
            {label}
          </ToggleButton>
        ))}
        {mode !== 'histories' && (
          <ActionButton onClick={() => setPlaying((p) => !p)} className="ml-auto">
            {playing ? 'pause' : 'run the move'}
          </ActionButton>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onClick={handleCanvasClick}
        className={`w-full rounded-md select-none ${mode === 'histories' ? 'cursor-pointer' : ''}`}
      />

      {mode !== 'histories' && (
        <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-20">before / after</span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={morph}
            onChange={(e) => {
              setPlaying(false);
              setMorph(parseFloat(e.target.value));
            }}
            className="flex-1"
          />
          <span className="font-mono w-28 text-right text-emerald-300">
            {mode === 'move23'
              ? morph < 0.5
                ? '2 tetrahedra'
                : '3 tetrahedra'
              : morph < 0.5
                ? '1 tetrahedron'
                : '4 tetrahedra'}
          </span>
        </label>
      )}

      {mode === 'move23' && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">tetrahedra</div>
            <div className="text-emerald-300">{morph < 0.5 ? '2' : '3'}</div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              internal faces
            </div>
            <div className="text-emerald-300">{morph < 0.5 ? '1' : '3'}</div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              internal edges
            </div>
            <div className="text-amber-300">{morph < 0.5 ? '0' : '1'}</div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              boundary, unchanged
            </div>
            <div className="text-gray-300">5 vertices, 9 edges</div>
          </div>
        </div>
      )}

      {mode === 'move14' && (
        <>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">tetrahedra</div>
              <div className="text-emerald-300">{morph < 0.5 ? '1' : '4'}</div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">
                new internal edges
              </div>
              <div className="text-amber-300">{morph < 0.5 ? '0' : '4'}</div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">
                new internal faces
              </div>
              <div className="text-amber-300">{morph < 0.5 ? '0' : '6'}</div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">
                labellings below the cutoff
              </div>
              <div className="text-red-300">{currentCount.toLocaleString()}</div>
            </div>
          </div>
          <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
            <span className="font-mono whitespace-nowrap w-20">spin cutoff</span>
            <RangeInput
              min={1}
              max={6}
              step={1}
              value={cutoff}
              onChange={(e) => setCutoff(parseInt(e.target.value, 10))}
              className="flex-1"
            />
            <span className="font-mono w-28 text-right text-red-300">j ≤ {cutoff}</span>
          </label>
          <div className="mt-2 flex items-end gap-1 h-16">
            {counts.map((c) => (
              <div key={c.cutoff} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={`w-full rounded-t ${c.cutoff === cutoff ? 'bg-red-400' : 'bg-red-400/35'}`}
                  style={{
                    height: `${Math.max(2, (c.count / counts[counts.length - 1].count) * 52)}px`,
                  }}
                />
                <span className="text-[9px] font-mono text-gray-500">{c.cutoff}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'histories' && (
        <>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">
                history A, two tetrahedra
              </div>
              <div className={branch === 0 ? 'text-emerald-300' : 'text-gray-400'}>
                {identity.product.toExponential(8)}
              </div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">
                history B, three tetrahedra summed
              </div>
              <div className={branch === 1 ? 'text-amber-300' : 'text-gray-400'}>
                {identity.sum.toExponential(8)}
              </div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide">
                difference
              </div>
              <div className="text-emerald-300">
                {identity.difference === 0 ? '0' : identity.difference.toExponential(2)}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-md bg-gray-800/60 px-3 py-2 text-[11px] font-mono">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-1">
              {branch === 1
                ? `terms of the sum over the new internal edge (${identity.terms.length})`
                : 'history A has no internal edge, so there is nothing to sum'}
            </div>
            {branch === 1 && identity.terms.length === 0 && (
              <div className="text-gray-500">
                No admissible labelling of the internal edge. Both sides are zero.
              </div>
            )}
            {branch === 1 &&
              identity.terms.map((t) => (
                <div key={t.x} className="flex items-center gap-2 text-gray-400">
                  <span className="w-16">x = {t.x}</span>
                  <span className="w-20 text-right">{t.weight > 0 ? '+' : ''}{t.weight}</span>
                  <span className="w-28 text-right text-gray-300">
                    {t.value.toExponential(3)}
                  </span>
                  <span className="flex-1 h-2 bg-gray-900 rounded overflow-hidden">
                    <span
                      className={`block h-full ${t.value >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                      style={{ width: `${(Math.abs(t.value) / maxTerm) * 100}%` }}
                    />
                  </span>
                </div>
              ))}
            {branch === 0 && (
              <div className="text-gray-400">
                amplitude = {identity.product.toExponential(8)}, a product of two 6j symbols
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {IDENTITY_PRESETS.map((p) => (
              <ToggleButton
                pressed={spins.join() === p.spins.join()}
                onPressedChange={() => setSpins(p.spins)}
                key={p.label}
              >
                {p.label}
              </ToggleButton>
            ))}
            <span className="ml-auto text-[11px] font-mono text-gray-500">
              selected: history {branch === 0 ? 'A' : 'B'} = {branchValue.toExponential(6)}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-3 sm:grid-cols-9 gap-1.5">
            {spins.map((j, i) => (
              <div key={SPIN_NAMES[i]} className="bg-gray-800/60 rounded-md px-1 py-1 text-center">
                <div className="text-gray-500 text-[10px] font-mono">{SPIN_NAMES[i]}</div>
                <div className="flex items-center justify-between gap-0.5">
                  <button
                    onClick={() => setSpin(i, -1)}
                    className="w-4 h-4 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 text-[10px] leading-none"
                    aria-label={`decrease ${SPIN_NAMES[i]}`}
                  >
                    −
                  </button>
                  <span className="font-mono text-[11px] text-emerald-300">{j}</span>
                  <button
                    onClick={() => setSpin(i, 1)}
                    className="w-4 h-4 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 text-[10px] leading-none"
                    aria-label={`increase ${SPIN_NAMES[i]}`}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        {mode === 'move23' &&
          'The five vertices and nine edges of the bipyramid never move: the move is entirely internal. What changes is that the shaded face joining the two tetrahedra is replaced by the dashed edge joining the two apexes, and two tetrahedra become three. On the right, the dual graph does the same thing in the language of spin networks, one node per tetrahedron and one link per shared face. That change of graph is what a spin foam vertex is.'}
        {mode === 'move14' &&
          'Drop a point inside a tetrahedron, join it to the four corners, and one tetrahedron becomes four. Four new edges appear, and in the state sum every one of them has to be summed over all its spins. The bar chart counts admissible labellings of those four edges below a cutoff, holding the six original spins at one: the count keeps climbing, and the sum over them does not converge. Ponzano and Regge already knew about this divergence in 1968. The Turaev-Viro model of 1992 cures it by replacing SU(2) with a quantum group at a root of unity, which caps the spins and makes every sum finite.'}
        {mode === 'histories' &&
          'Two histories, the same boundary. History A glues two tetrahedra; history B does a 2-3 move first and sums the new internal edge over its spins with the weight 2x+1. Click either branch. The two numbers agree to the last digit, for any admissible labelling you set below, because of the Biedenharn-Elliott identity for 6j symbols. That is why three-dimensional gravity is exactly solvable: the amplitude depends on the boundary and the topology, not on the triangulation, so the sum over two-complexes collapses. In four dimensions there is no such identity, which is exactly why the sum over two-complexes is an open problem rather than a formality.'}
      </p>
    </div>
  );
}
