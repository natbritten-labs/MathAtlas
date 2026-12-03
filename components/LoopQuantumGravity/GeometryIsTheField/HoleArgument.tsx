'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 640;
const CANVAS_H = 420;

/** Half-width of the coordinate patch we are drawing, in coordinate units. */
const WORLD_HALF_W = 4.2;
const PX_PER_UNIT = CANVAS_W / (2 * WORLD_HALF_W);
const WORLD_HALF_H = CANVAS_H / 2 / PX_PER_UNIT;

/** The hole: a region of the manifold containing no matter. */
const HOLE = { x: 0.6, y: 0.1, r: 2.0 };

/** A fixed coordinate location, where we read the field off by its coordinates. */
const PROBE = { x: 2.0, y: 0.2 };

interface Marker {
  id: string;
  x: number;
  y: number;
  inside: boolean;
}

const MARKERS: Marker[] = [
  { id: 'A', x: 0.0, y: 0.5, inside: true },
  { id: 'B', x: 1.4, y: -0.6, inside: true },
  { id: 'C', x: -3.2, y: 1.4, inside: false },
];

/** Some solution of the field equations. Any smooth configuration will do. */
function field(x: number, y: number): number {
  return Math.sin(1.15 * x) * Math.cos(0.95 * y) + 0.45 * Math.sin(0.7 * x + 1.25 * y + 0.4);
}

/**
 * A bump supported strictly inside the hole. It is (1 - s^2)^3, so it and its
 * first two derivatives vanish on the boundary: the diffeomorphism built from it
 * is exactly the identity on and outside the boundary, not merely small there.
 */
function bump(r: number): number {
  if (r >= HOLE.r) return 0;
  const s = r / HOLE.r;
  const t = 1 - s * s;
  return t * t * t;
}

function displacement(x: number, y: number, amp: number, dir: number): [number, number] {
  const b = bump(Math.hypot(x - HOLE.x, y - HOLE.y));
  return [amp * b * Math.cos(dir), amp * b * Math.sin(dir)];
}

/**
 * The map psi(x) = x - u(x). The active diffeomorphism is its inverse, so a
 * scalar field drags to phi_new(x) = phi(psi(x)) and a point drags to psi^-1(m).
 * The amplitude is capped so that |grad u| < 1 and psi stays invertible.
 */
function pullback(x: number, y: number, amp: number, dir: number): [number, number] {
  const [ux, uy] = displacement(x, y, amp, dir);
  return [x - ux, y - uy];
}

function draggedField(x: number, y: number, amp: number, dir: number): number {
  const [px, py] = pullback(x, y, amp, dir);
  return field(px, py);
}

/** psi^-1, by fixed-point iteration y <- x + u(y). Converges because |grad u| < 1. */
function dragPoint(x: number, y: number, amp: number, dir: number): [number, number] {
  let px = x;
  let py = y;
  for (let i = 0; i < 30; i++) {
    const [ux, uy] = displacement(px, py, amp, dir);
    const nx = x + ux;
    const ny = y + uy;
    const step = Math.abs(nx - px) + Math.abs(ny - py);
    px = nx;
    py = ny;
    if (step < 1e-10) break;
  }
  return [px, py];
}

const toPxX = (x: number) => CANVAS_W / 2 + x * PX_PER_UNIT;
const toPxY = (y: number) => CANVAS_H / 2 - y * PX_PER_UNIT;

/** Field value to colour: cold slate for negative, emerald for positive. */
function fieldColour(v: number): string {
  const t = Math.max(0, Math.min(1, (v + 1.5) / 3));
  const hue = 212 - 52 * t;
  const sat = 38 + 34 * t;
  const light = 9 + 40 * t;
  return `hsl(${hue.toFixed(0)}, ${sat.toFixed(0)}%, ${light.toFixed(0)}%)`;
}

const MAX_AMP = 0.9;
const CELL = 8;

/**
 * Einstein's hole argument, 1913, and its resolution in 1915.
 *
 * Take a solution of the field equations, choose a region containing no matter,
 * and drag every field inside that region by a diffeomorphism that is the
 * identity on and outside its boundary. What you get is another solution. It
 * agrees with the first everywhere outside the hole, including on the whole
 * initial-data surface, and differs inside. Einstein read this as a failure of
 * determinism and gave up general covariance for three years.
 *
 * The resolution is that the two configurations are the same physical situation
 * described twice. A point of the bare manifold has no identity of its own; it
 * is individuated only by the fields sitting on it. So "the field value at the
 * coordinate x" is not a fact about the world, while "the field value where the
 * matter is" is. Every observable of general relativity has to be of the second
 * kind, and that is the requirement the quantum theory in the later lessons is
 * built to satisfy: it works with abstract graphs, which have no coordinates for
 * a diffeomorphism to shuffle.
 */
export function HoleArgument({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [amp, setAmp] = useState(0.45);
  const [dir, setDir] = useState(0.6);
  const [reading, setReading] = useState<'1913' | '1915'>('1913');
  const [showMaterialGrid, setShowMaterialGrid] = useState(true);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // The dragged field configuration, cell by cell.
    for (let px = 0; px < CANVAS_W; px += CELL) {
      for (let py = 0; py < CANVAS_H; py += CELL) {
        const x = (px + CELL / 2 - CANVAS_W / 2) / PX_PER_UNIT;
        const y = (CANVAS_H / 2 - (py + CELL / 2)) / PX_PER_UNIT;
        ctx.fillStyle = fieldColour(draggedField(x, y, amp, dir));
        ctx.fillRect(px, py, CELL, CELL);
      }
    }

    // The coordinate grid. Coordinates do not move: the fields move through them.
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    for (let x = -4; x <= 4; x += 1) {
      ctx.beginPath();
      ctx.moveTo(toPxX(x), 0);
      ctx.lineTo(toPxX(x), CANVAS_H);
      ctx.stroke();
    }
    for (let y = -2; y <= 2; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, toPxY(y));
      ctx.lineTo(CANVAS_W, toPxY(y));
      ctx.stroke();
    }

    // The material grid: a mesh painted on the fields, so it drags with them.
    if (showMaterialGrid) {
      ctx.strokeStyle = 'rgba(110,231,183,0.30)';
      ctx.lineWidth = 1;
      for (let x = -2; x <= 3.5; x += 0.5) {
        ctx.beginPath();
        let startedColumn = false;
        for (let y = -WORLD_HALF_H; y <= WORLD_HALF_H; y += 0.08) {
          const [dx, dy] = dragPoint(x, y, amp, dir);
          const sx = toPxX(dx);
          const sy = toPxY(dy);
          if (!startedColumn) {
            ctx.moveTo(sx, sy);
            startedColumn = true;
          } else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      for (let y = -2; y <= 2; y += 0.5) {
        ctx.beginPath();
        let started = false;
        for (let x = -2.5; x <= 4; x += 0.08) {
          const [dx, dy] = dragPoint(x, y, amp, dir);
          const sx = toPxX(dx);
          const sy = toPxY(dy);
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
    }

    // The hole.
    ctx.beginPath();
    ctx.arc(toPxX(HOLE.x), toPxY(HOLE.y), HOLE.r * PX_PER_UNIT, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(251,191,36,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(251,191,36,0.9)';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      'the hole: no matter in here',
      toPxX(HOLE.x) - 74,
      toPxY(HOLE.y) - HOLE.r * PX_PER_UNIT - 8
    );

    // The fixed coordinate probe.
    const probeX = toPxX(PROBE.x);
    const probeY = toPxY(PROBE.y);
    ctx.strokeStyle = reading === '1915' ? 'rgba(148,163,184,0.65)' : 'rgba(248,113,113,0.95)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(probeX - 9, probeY);
    ctx.lineTo(probeX + 9, probeY);
    ctx.moveTo(probeX, probeY - 9);
    ctx.lineTo(probeX, probeY + 9);
    ctx.stroke();
    ctx.fillStyle = reading === '1915' ? 'rgba(148,163,184,0.8)' : '#fca5a5';
    ctx.fillText('x = (2.0, 0.2)', probeX + 12, probeY - 6);

    // The matter markers, dragged along with everything else.
    for (const m of MARKERS) {
      const [mx, my] = dragPoint(m.x, m.y, amp, dir);
      const sx = toPxX(mx);
      const sy = toPxY(my);
      if (m.inside && amp > 0.001) {
        ctx.strokeStyle = 'rgba(226,232,240,0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(toPxX(m.x), toPxY(m.y));
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(m.id, sx + 9, sy + 4);
    }

    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(148,163,184,0.85)';
    ctx.fillText('coordinate grid: fixed. fields: dragged.', 12, 18);
  }, [amp, dir, reading, showMaterialGrid]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Readouts, all computed from the same dragged configuration.
  const probeNow = draggedField(PROBE.x, PROBE.y, amp, dir);
  const probeBefore = field(PROBE.x, PROBE.y);

  const relational = MARKERS.map((m) => {
    const [mx, my] = dragPoint(m.x, m.y, amp, dir);
    return {
      id: m.id,
      inside: m.inside,
      coordX: mx,
      coordY: my,
      value: draggedField(mx, my, amp, dir),
      moved: Math.hypot(mx - m.x, my - m.y),
    };
  });

  const coordSeparation = Math.hypot(
    relational[0].coordX - relational[1].coordX,
    relational[0].coordY - relational[1].coordY
  );
  const coordSeparationBefore = Math.hypot(
    MARKERS[0].x - MARKERS[1].x,
    MARKERS[0].y - MARKERS[1].y
  );

  // Proof that the two configurations agree everywhere outside the hole.
  let outsideDefect = 0;
  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2;
    const radius = HOLE.r + 0.02 + (i % 7) * 0.35;
    const x = HOLE.x + radius * Math.cos(angle);
    const y = HOLE.y + radius * Math.sin(angle);
    outsideDefect = Math.max(
      outsideDefect,
      Math.abs(draggedField(x, y, amp, dir) - field(x, y))
    );
  }

  const einstein1913 = reading === '1913';

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 space-y-2">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">drag amplitude</span>
          <RangeInput
            min={0}
            max={MAX_AMP}
            step={0.01}
            value={amp}
            onChange={(e) => setAmp(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">{amp.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">drag direction</span>
          <RangeInput
            min={0}
            max={Math.PI * 2}
            step={0.01}
            value={dir}
            onChange={(e) => setDir(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">
            {((dir * 180) / Math.PI).toFixed(0)}&deg;
          </span>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ToggleButton pressed={einstein1913} onPressedChange={() => setReading('1913')}>
          two different worlds (1913)
        </ToggleButton>
        <ToggleButton pressed={!einstein1913} onPressedChange={() => setReading('1915')}>
          one world, twice described (1915)
        </ToggleButton>
        <ToggleButton
          pressed={showMaterialGrid}
          onPressedChange={() => setShowMaterialGrid((s) => !s)}
        >
          material grid
        </ToggleButton>
        <ActionButton onClick={() => setAmp(0)} className="ml-auto">
          undo the drag
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className={`rounded-lg border p-3 ${
            einstein1913 ? 'border-red-900/70 bg-red-950/20' : 'border-gray-800 bg-gray-950/60'
          }`}
        >
          <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-2">
            coordinate readings
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">field at x = (2.0, 0.2)</span>
              <span className={einstein1913 ? 'text-red-300' : 'text-gray-500 line-through'}>
                {probeNow.toFixed(4)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">it was</span>
              <span className="text-gray-500">{probeBefore.toFixed(4)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">coordinates of A</span>
              <span className={einstein1913 ? 'text-red-300' : 'text-gray-500 line-through'}>
                ({relational[0].coordX.toFixed(2)}, {relational[0].coordY.toFixed(2)})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">coordinate distance A to B</span>
              <span className={einstein1913 ? 'text-red-300' : 'text-gray-500 line-through'}>
                {coordSeparation.toFixed(4)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">it was</span>
              <span className="text-gray-500">{coordSeparationBefore.toFixed(4)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-emerald-900/70 bg-emerald-950/20 p-3">
          <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-2">
            relational readings
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            {relational.map((r) => (
              <div key={r.id} className="flex justify-between gap-2">
                <span className="text-gray-500">field where {r.id} sits</span>
                <span className="text-emerald-300">{r.value.toFixed(4)}</span>
              </div>
            ))}
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">A moved by</span>
              <span className="text-gray-400">{relational[0].moved.toFixed(3)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-500">max change outside the hole</span>
              <span className="text-emerald-300">{outsideDefect.toExponential(1)}</span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        {einstein1913
          ? 'Read this way, the drag is a catastrophe. The two configurations are identical everywhere outside the hole, so they share the same initial data, and yet they differ inside: the field equations do not determine what happens. This is why Einstein abandoned general covariance between 1913 and 1915.'
          : 'Read this way, nothing happened at all. Every number in the right-hand panel is unchanged to the last digit, because dragging the fields dragged the matter with them. The coordinate readings on the left changed, which tells you they were never facts about the world. A point of the manifold has no identity apart from the fields on it, and localisation is relational all the way down.'}
      </p>
    </div>
  );
}
