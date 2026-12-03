'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Building numbers, tab three: gluing shapes. A segment [0, 1] whose two ends are declared equivalent
 * bends into a circle as the glue slider moves (drawn by bending the segment with constant curvature,
 * so its length never changes); a travelling point jumps from 1 back to 0 on the segment, and on the
 * circle that jump is no jump at all. A square with opposite edges glued (arrows mark which edges
 * match) is a torus: drag the point off one edge and it comes back on the opposite edge, while the
 * faint neighbouring copies show the path continuing smoothly. Play sends it along a straight line.
 */

const frac = (x: number) => x - Math.floor(x);

export function ShapesPanel() {
  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-2 md:p-4">
        <CircleFromSegment />
        <TorusFromSquare />
      </div>
      <DemoControls>
        <DemoCallout>
          Declaring two points equivalent glues them into one. Gluing 0 to 1 in a segment gives a circle, which is also the clock of the second demo: the real line
          glued by x ~ x + 1. Gluing both pairs of opposite edges of a square gives a torus, the surface of a ring doughnut, without ever leaving the flat page.
        </DemoCallout>
        <Legend>
          <Key colour={INK.a}>edges glued to each other (one arrow)</Key>
          <Key colour={INK.b}>edges glued to each other (two arrows)</Key>
          <Key colour={INK.handle}>the point</Key>
        </Legend>
        <DemoNote>
          Matching arrows must line up when the edges are glued. Drag the torus point (or focus it and use the arrow keys) past any edge; the eight faint squares are
          copies of the same square, so the point’s copies show where it really is.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------------------------

const SW = 300;
const SH = 230;
const LEN = 280;

function CircleFromSegment() {
  const [glue, setGlue] = useState(1);
  const [s, setS] = useState(0.8);
  const [running, setRunning] = useState(false);

  useAnimationLoop((dt) => setS((v) => frac(v + 0.18 * dt)), running);

  // Bend the segment into an arc of constant curvature κ = glue·2π/LEN, keeping its midpoint at the bottom.
  const kappa = (glue * 2 * Math.PI) / LEN;
  const base: [number, number] = [SW / 2, SH - 40];
  const at = (u: number): [number, number] => {
    const t = (u - 0.5) * LEN;
    if (kappa < 1e-6) return [base[0] + t, base[1]];
    return [base[0] + Math.sin(kappa * t) / kappa, base[1] - (1 - Math.cos(kappa * t)) / kappa];
  };
  const path = Array.from({ length: 121 }, (_, i) => at(i / 120))
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const [x0, y0] = at(0);
  const [x1, y1] = at(1);
  const [px, py] = at(s);
  const glued = glue > 0.995;

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${SW} ${SH}`} className="h-auto w-full rounded-lg" style={{ background: INK.background }} role="img" aria-label={glued ? 'The segment with its ends glued: a circle' : 'A segment bending so that its ends approach each other'}>
        <path d={path} fill="none" stroke={INK.a} strokeWidth={4} strokeLinecap="round" />
        {glued ? (
          <circle cx={x0} cy={y0} r={6} fill={INK.b} />
        ) : (
          <>
            <circle cx={x0} cy={y0} r={6} fill={INK.b} />
            <circle cx={x1} cy={y1} r={6} fill={INK.b} />
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK.b} strokeDasharray="3 4" opacity={0.6} />
          </>
        )}
        <text x={x0 + (glued ? 0 : -4)} y={y0 + (glued ? -12 : 22)} textAnchor={glued ? 'middle' : 'end'} fontSize={13} fontWeight={700} fill={INK.b}>
          {glued ? '0 ~ 1' : '0'}
        </text>
        {!glued && (
          <text x={x1 + 4} y={y1 + 22} fontSize={13} fontWeight={700} fill={INK.b}>
            1
          </text>
        )}
        <circle cx={px} cy={py} r={8} fill={INK.handle} stroke={INK.text} strokeWidth={2} />
        <text x={SW / 2} y={SH - 10} textAnchor="middle" fontSize={12} fill={INK.muted} fontFamily="ui-monospace, monospace">
          point at {s.toFixed(2)}
        </text>
      </svg>
      <LabeledSlider label="Glue the ends together" value={Math.round(glue * 100)} displayValue={`${Math.round(glue * 100)} %`} min={0} max={100} onValueChange={(v) => setGlue(v / 100)} />
      <LabeledSlider label="Where the point is" value={Math.round(s * 100)} displayValue={s.toFixed(2)} min={0} max={99} onValueChange={(v) => setS(v / 100)} disabled={running} />
      <ActionButton primary={!running} onClick={() => setRunning((r) => !r)}>
        {running ? 'Pause' : 'Play: send the point round'}
      </ActionButton>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

const TW = 300;
const SQ = 96;
const OX = (TW - SQ) / 2;
const SLOPES = { '1:1': [1, 1], '1:2': [1, 2], '2:3': [2, 3] } as const;
type Slope = keyof typeof SLOPES;

function TorusFromSquare() {
  const [pt, setPt] = useState<[number, number]>([0.3, 0.6]);
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [running, setRunning] = useState(false);
  const [slope, setSlope] = useState<Slope>('2:3');
  // The unwrapped position while dragging, so the point keeps following the pointer past an edge.
  const drag = useRef<{ start: [number, number]; origin: [number, number] } | null>(null);

  const moveTo = (u: number, v: number) => {
    const next: [number, number] = [frac(u), frac(v)];
    setPt(next);
    setTrail((t) => [...t.slice(-400), next]);
  };

  useAnimationLoop((dt) => {
    const [a, b] = SLOPES[slope];
    const len = Math.hypot(a, b);
    moveTo(pt[0] + (0.22 * dt * a) / len, pt[1] + (0.22 * dt * b) / len);
  }, running);

  const toUnit = (e: React.PointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * TW;
    const sy = ((e.clientY - r.top) / r.height) * TW;
    return [(sx - OX) / SQ, 1 - (sy - OX) / SQ];
  };

  const X = (u: number) => OX + u * SQ;
  const Y = (v: number) => OX + (1 - v) * SQ;

  // Split the trail where it wraps, so no segment crosses the square.
  const segments: string[] = [];
  let cur = '';
  trail.forEach(([u, v], i) => {
    const prev = trail[i - 1];
    const jump = prev && (Math.abs(prev[0] - u) > 0.5 || Math.abs(prev[1] - v) > 0.5);
    if (!prev || jump) {
      if (cur) segments.push(cur);
      cur = `M${X(u).toFixed(1)},${Y(v).toFixed(1)}`;
    } else cur += ` L${X(u).toFixed(1)},${Y(v).toFixed(1)}`;
  });
  if (cur) segments.push(cur);

  const copies: [number, number][] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) copies.push([i, j]);

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${TW} ${TW}`}
        className="h-auto w-full touch-none rounded-lg"
        style={{ background: INK.background }}
        onPointerDown={(e) => {
          setRunning(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { start: toUnit(e), origin: pt };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const [u, v] = toUnit(e);
          moveTo(drag.current.origin[0] + u - drag.current.start[0], drag.current.origin[1] + v - drag.current.start[1]);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        role="img"
        aria-label="A square with opposite edges glued, surrounded by faint copies of itself; the point wraps from one edge to the opposite one"
      >
        {/* the copies of the square, each with the point's copy */}
        {copies.map(([i, j]) => (
          <g key={`${i},${j}`} opacity={i === 0 && j === 0 ? 1 : 0.28}>
            <rect x={X(i)} y={Y(j + 1)} width={SQ} height={SQ} fill={i === 0 && j === 0 ? 'rgba(96, 165, 250, 0.08)' : 'none'} stroke={INK.grid} />
            {segments.map((d, k) => (
              <path key={k} d={d} transform={`translate(${i * SQ}, ${-j * SQ})`} fill="none" stroke={INK.result} strokeWidth={2} opacity={0.7} />
            ))}
            <circle cx={X(pt[0] + i)} cy={Y(pt[1] + j)} r={i === 0 && j === 0 ? 8 : 6} fill={INK.handle} stroke={i === 0 && j === 0 ? INK.text : 'none'} strokeWidth={2} />
          </g>
        ))}
        {/* glued edges of the real square: left and right with one arrow, bottom and top with two */}
        <EdgeArrow x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(1)} colour={INK.a} count={1} />
        <EdgeArrow x1={X(1)} y1={Y(0)} x2={X(1)} y2={Y(1)} colour={INK.a} count={1} />
        <EdgeArrow x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(0)} colour={INK.b} count={2} />
        <EdgeArrow x1={X(0)} y1={Y(1)} x2={X(1)} y2={Y(1)} colour={INK.b} count={2} />
        {/* keyboard handle */}
        <circle
          cx={X(pt[0])}
          cy={Y(pt[1])}
          r={14}
          fill="transparent"
          tabIndex={0}
          role="slider"
          aria-label="The point on the torus: arrow keys move it"
          aria-valuetext={`at (${pt[0].toFixed(2)}, ${pt[1].toFixed(2)})`}
          className="cursor-grab outline-none focus-visible:stroke-white"
          stroke="none"
          strokeWidth={2}
          onKeyDown={(e) => {
            const d = 0.03;
            const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
            const m = moves[e.key];
            if (!m) return;
            e.preventDefault();
            moveTo(pt[0] + m[0], pt[1] + m[1]);
          }}
        />
      </svg>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton primary={!running} onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Play: travel in a straight line'}
        </ActionButton>
        <ActionButton onClick={() => setTrail([])} disabled={trail.length === 0}>
          Clear the trail
        </ActionButton>
      </div>
      <OptionGroup
        aria-label="Direction of travel, across : up"
        options={(Object.keys(SLOPES) as Slope[]).map((k) => ({ value: k, label: `direction ${k}` }))}
        value={slope}
        onValueChange={setSlope}
      />
    </div>
  );
}

function EdgeArrow({ x1, y1, x2, y2, colour, count }: { x1: number; y1: number; x2: number; y2: number; colour: string; count: number }) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const heads = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 9);
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={3} />
      {heads.map((off, i) => {
        const tx = mx + ux * (off + 5);
        const ty = my + uy * (off + 5);
        const bx = tx - ux * 9;
        const by = ty - uy * 9;
        return <polygon key={i} points={`${tx},${ty} ${bx - uy * 6},${by + ux * 6} ${bx + uy * 6},${by - ux * 6}`} fill={colour} />;
      })}
    </g>
  );
}
