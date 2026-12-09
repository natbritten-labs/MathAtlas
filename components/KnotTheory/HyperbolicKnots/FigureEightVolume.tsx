'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type Angles, ascend, edgeSums, s1Range, structureFrom, tetVolume, volume } from '@/lib/knots/angleStructure';
import { diagramCurves } from '@/lib/knots/curves';
import { diagramOf, findKnot } from '@/lib/knots/table';
import { FIGURE_EIGHT_VOLUME, solve } from '@/lib/poincare/ideal';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK, STRAND } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * The figure-eight knot's complement is two ideal tetrahedra. Choose their angles (each tetrahedron
 * is a point in a triangle of angle triples; the second is held to the line the edge equation allows)
 * and watch the volume, a sum of Lobachevsky functions. Its maximum is the complete hyperbolic
 * structure, and equals the volume KnotInfo lists for 4₁.
 */

const PI = Math.PI;
const SIDE = 150;
const H = (SIDE * Math.sqrt(3)) / 2;
const MARGIN = 0.03;

const deg = (r: number) => `${((r * 180) / PI).toFixed(1)}°`;

/** Screen position of the angle triple (α, β, γ) in a triangle whose α-corner is at the top. */
function toXY(t: Angles, ox: number, oy: number): [number, number] {
  const A: [number, number] = [ox, oy];
  const B: [number, number] = [ox - SIDE / 2, oy + H];
  const C: [number, number] = [ox + SIDE / 2, oy + H];
  return [(t[0] * A[0] + t[1] * B[0] + t[2] * C[0]) / PI, (t[0] * A[1] + t[1] * B[1] + t[2] * C[1]) / PI];
}

/** The angle triple at a screen point (barycentric coordinates times π). */
function fromXY(x: number, y: number, ox: number, oy: number): Angles {
  const a = (y - oy) / H; // 0 at the top corner, 1 at the base
  const alpha = 1 - a;
  // x = ox + (γ − β)·SIDE/2 and β + γ = 1 − α, all in units of π.
  const diff = (x - ox) / (SIDE / 2); // γ − β
  const b = (a - diff) / 2;
  const c = (a + diff) / 2;
  return [alpha * PI, b * PI, c * PI];
}

const heat = (v: number) => {
  // 0 … max tetrahedron volume 1.0149: dark violet to bright cyan.
  const t = Math.max(0, Math.min(1, v / 1.0149));
  const r = Math.round(20 + 14 * t), g = Math.round(16 + 195 * t * t), b = Math.round(48 + 190 * t);
  return `rgb(${r},${g},${b})`;
};

function Simplex({ ox, oy, label }: { ox: number; oy: number; label: string }) {
  const cells = useMemo(() => {
    const N = 16;
    const out: { pts: string; v: number }[] = [];
    const P = (i: number, j: number): Angles => {
      // Row i from the top (0…N), position j (0…i).
      const alpha = (1 - i / N) * PI;
      const rest = PI - alpha;
      const beta = i === 0 ? 0 : rest * (1 - j / i);
      return [alpha, beta, rest - beta];
    };
    for (let i = 0; i < N; i++) {
      for (let j = 0; j <= i; j++) {
        const tri = [P(i, j), P(i + 1, j), P(i + 1, j + 1)];
        const c: Angles = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3, (tri[0][2] + tri[1][2] + tri[2][2]) / 3];
        out.push({ pts: tri.map((t) => toXY(t, ox, oy).map((v) => v.toFixed(1)).join(',')).join(' '), v: tetVolume(c) });
        if (j < i) {
          const tri2 = [P(i, j), P(i + 1, j + 1), P(i, j + 1)];
          const c2: Angles = [(tri2[0][0] + tri2[1][0] + tri2[2][0]) / 3, (tri2[0][1] + tri2[1][1] + tri2[2][1]) / 3, (tri2[0][2] + tri2[1][2] + tri2[2][2]) / 3];
          out.push({ pts: tri2.map((t) => toXY(t, ox, oy).map((v) => v.toFixed(1)).join(',')).join(' '), v: tetVolume(c2) });
        }
      }
    }
    return out;
  }, [ox, oy]);
  return (
    <g>
      {cells.map((c, k) => (
        <polygon key={k} points={c.pts} fill={heat(c.v)} stroke={heat(c.v)} strokeWidth={0.4} />
      ))}
      <text x={ox} y={oy - 6} fontSize={10} fill={INK.dim} textAnchor="middle">
        α = 180°
      </text>
      <text x={ox - SIDE / 2 - 2} y={oy + H + 13} fontSize={10} fill={INK.dim} textAnchor="start">
        β = 180°
      </text>
      <text x={ox + SIDE / 2 + 2} y={oy + H + 13} fontSize={10} fill={INK.dim} textAnchor="end">
        γ = 180°
      </text>
      <text x={ox} y={oy + H + 28} fontSize={11} fill={INK.text} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

const W = 380;
const O0: [number, number] = [W / 4 + 2, 22];
const O1: [number, number] = [(3 * W) / 4 - 2, 22];
const START: [number, number, number] = [0.5, 1.6, 1.0];

export function FigureEightVolume() {
  const [st, setSt] = useState<[number, number, number]>(START);
  const [climbing, setClimbing] = useState(false);
  const [moved, setMoved] = useState(false);
  const drag = useRef<0 | 1 | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const curves = useMemo(() => diagramCurves(diagramOf(findKnot('4_1')!)), []);
  const [a0, b0, s1] = st;
  const s = structureFrom(a0, b0, s1);
  const v = volume(s);
  const sums = edgeSums(s);
  const newton = useMemo(() => solve(null).volume ?? NaN, []);
  const table = findKnot('4_1')!.volume;
  const atMax = Math.abs(v - FIGURE_EIGHT_VOLUME) < 1e-10;

  useEffect(() => {
    if (!climbing) return;
    if (atMax) {
      setClimbing(false);
      return;
    }
    const t = window.setTimeout(() => setSt(([x, y, z]) => ascend(x, y, z, 0.3)), 40);
    return () => window.clearTimeout(t);
  }, [climbing, st, atMax]);

  const point = (ev: React.PointerEvent) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    return [p.x, p.y] as const;
  };
  const move = (ev: React.PointerEvent) => {
    if (drag.current === null) return;
    const p = point(ev);
    if (!p) return;
    setMoved(true);
    setClimbing(false);
    if (drag.current === 0) {
      let [a, b, c] = fromXY(p[0], p[1], ...O0);
      a = Math.max(MARGIN, a);
      b = Math.max(MARGIN, b);
      c = Math.max(MARGIN, c);
      const k = PI / (a + b + c);
      a *= k;
      b *= k;
      setSt(([, , z]) => {
        const [lo, hi] = s1Range(a, b);
        return [a, b, Math.max(lo + 2 * MARGIN, Math.min(hi - MARGIN, z))];
      });
    } else {
      const [a, b] = fromXY(p[0], p[1], ...O1);
      setSt(([x, y]) => {
        const [lo, hi] = s1Range(x, y);
        return [x, y, Math.max(lo + 2 * MARGIN, Math.min(hi - MARGIN, a + b))];
      });
    }
  };

  // The line of allowed angle triples for tetrahedron 1: α₁ − β₁ fixed by tetrahedron 0.
  const k = a0 - b0;
  const [lo, hi] = s1Range(a0, b0);
  const lineEnds = [lo, hi].map((sv) => toXY([(sv - k) / 2, (sv + k) / 2, PI - sv], ...O1));
  const h0 = toXY(s.tet[0], ...O0);
  const h1 = toXY(s.tet[1], ...O1);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[2fr_3fr]">
        <KnotViewer3D curves={curves} relax draggable height={300} ariaLabel="The figure-eight knot, whose complement the tetrahedra build" />
        <div className="p-2">
          <svg
            ref={svg}
            viewBox={`0 0 ${W} ${H + 64}`}
            className="w-full touch-none select-none"
            role="img"
            aria-label="Two triangles of angle triples, one per tetrahedron, shaded by volume, with a draggable point in each"
            onPointerMove={move}
            onPointerUp={() => (drag.current = null)}
            onPointerLeave={() => (drag.current = null)}
          >
            <Simplex ox={O0[0]} oy={O0[1]} label="Tetrahedron 1: drag anywhere" />
            <Simplex ox={O1[0]} oy={O1[1]} label="Tetrahedron 2: along the line" />
            <line x1={lineEnds[0][0]} y1={lineEnds[0][1]} x2={lineEnds[1][0]} y2={lineEnds[1][1]} stroke={INK.highlight} strokeWidth={1.5} strokeDasharray="4 3" />
            <circle cx={toXY([PI / 3, PI / 3, PI / 3], ...O0)[0]} cy={toXY([PI / 3, PI / 3, PI / 3], ...O0)[1]} r={2.5} fill={INK.text} />
            <circle cx={toXY([PI / 3, PI / 3, PI / 3], ...O1)[0]} cy={toXY([PI / 3, PI / 3, PI / 3], ...O1)[1]} r={2.5} fill={INK.text} />
            {[h0, h1].map((h, i) => (
              <circle
                key={i}
                cx={h[0]}
                cy={h[1]}
                r={9}
                fill={STRAND[i ? 1 : 0]}
                stroke="#0a0a1a"
                strokeWidth={2}
                style={{ cursor: 'grab' }}
                onPointerDown={(ev) => {
                  drag.current = i as 0 | 1;
                  (ev.target as Element).setPointerCapture?.(ev.pointerId);
                }}
              />
            ))}
          </svg>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={`${deg(s.tet[0][0])}, ${deg(s.tet[0][1])}, ${deg(s.tet[0][2])}`} label="Angles of tetrahedron 1" tone="cyan" />
        <DemoStat value={`${deg(s.tet[1][0])}, ${deg(s.tet[1][1])}, ${deg(s.tet[1][2])}`} label="Angles of tetrahedron 2" tone="amber" />
        <DemoStat value={`${deg(sums[0])}, ${deg(sums[1])}`} label="Angles round the two edges" />
        <DemoStat value={v.toFixed(6)} label="Total volume" tone={atMax ? 'emerald' : undefined} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setClimbing((c) => !c)} disabled={atMax}>
            {climbing ? 'Pause' : 'Climb to the most volume'}
          </ActionButton>
          <ActionButton onClick={() => (setSt(START), setClimbing(false), setMoved(false))}>Reset</ActionButton>
        </div>
        <DemoCallout>
          {atMax ? (
            <>
              Both tetrahedra are regular, every angle 60°, and the volume is {v.toFixed(7)}. That is the most any choice of angles gives, and by Casson and
              Rivin’s theorem it is the volume of the figure-eight knot’s complement: solving the gluing equations directly gives {newton.toFixed(7)}, and KnotInfo
              lists {table.toFixed(7)} for <Knot name="4_1" />. Each regular ideal tetrahedron contributes {(v / 2).toFixed(7)}.
            </>
          ) : !moved && !climbing ? (
            <>
              Each point is a tetrahedron’s three angles: near a corner one angle is almost 180° and the tetrahedron is nearly flat, with almost no volume; the
              brighter the shading, the more volume. Drag the cyan point. The amber one must stay on the dashed line, because the angles round each edge of the
              glued space have to add to 360°.
            </>
          ) : (
            <>
              Volume {v.toFixed(6)}, short of the maximum by {(FIGURE_EIGHT_VOLUME - v).toFixed(6)}. The angles round both edges still add to 360°, so the two
              tetrahedra fit together, but this is not the shape the knot’s complement really has. {climbing ? 'Climbing…' : 'Drag towards the bright centre, or climb.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The volume of a tetrahedron with angles α, β, γ is Λ(α) + Λ(β) + Λ(γ), Λ the Lobachevsky function; the gluing and Λ come from the Poincaré Conjecture
          module’s library. Volume of <Knot name="4_1" />: KnotInfo (Livingston and Moore).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
