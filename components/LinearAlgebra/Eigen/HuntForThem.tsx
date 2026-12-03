'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { BASIS, INK, drawAxes, drawCurve, makePlot, pointerPos, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput } from '@/components/LinearAlgebra/shared/MatrixView';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { eigen2, lineAngle, turnAngle, type Eigen2 } from '@/lib/linear-algebra/eigen-explore';
import { LIMIT, PRESETS, applyTo, columnsOf, describeValues, fmtVec, matrixFromColumns, snapEntry } from './common';

/**
 * Hunt for eigenvectors. The reader drags a unit vector v round the circle and watches Av: most of the
 * time Av is knocked off v's line, and the angle between the two lines is marked. When Av lands on v's
 * line (same way or opposite) the line lights up yellow, a gentle magnet holds v there, and λ is read
 * off as Av ÷ v. Beneath, the turn is plotted against the direction of v all the way round: it is zero
 * exactly at the eigen-directions, never zero for a rotation, and only touches zero for a shear.
 */

type Id = 'v' | 'a1' | 'a2';

const VIEW = { xMin: -3.4, xMax: 3.4, yMin: -3.1, yMax: 3.1 };
const TAU = 2 * Math.PI;
/** How close (radians) v must come to an eigen-direction before the magnet pulls it on. */
const MAGNET = (4 * Math.PI) / 180;
/** Below this turn (radians) Av counts as lying on v's line. */
const ALIGNED = 0.004;
const SAMPLES = 16;
const DEG = 180 / Math.PI;

const CIRCLE: P[] = Array.from({ length: 120 }, (_, i) => ({ x: Math.cos((TAU * i) / 120), y: Math.sin((TAU * i) / 120) }));

/** The angles in [0, 2π) at which v lies on an eigen-direction (each line twice). None for a complex pair or for A = λI. */
function eigenAngles(e: Eigen2): number[] {
  if (e.kind === 'complex' || e.kind === 'repeated-full') return [];
  return e.vectors.flatMap((v) => {
    const t = lineAngle(v);
    return [t, t + Math.PI];
  });
}

const circularGap = (a: number, b: number) => {
  const d = Math.abs(((a - b) % TAU) + TAU) % TAU;
  return Math.min(d, TAU - d);
};

/** Snap θ onto the nearest eigen-direction if it is within the magnet's reach. */
function magnet(theta: number, angles: number[]): number {
  let best = theta;
  let gap = MAGNET;
  for (const a of angles) {
    const g = circularGap(theta, a);
    if (g < gap) {
      gap = g;
      best = a;
    }
  }
  return best;
}

const unit = (theta: number): P => ({ x: Math.cos(theta), y: Math.sin(theta) });
const angleOf = (p: P) => {
  const t = Math.atan2(p.y, p.x);
  return t < 0 ? t + TAU : t;
};

/** Everything the board and the readouts need about the current v. */
function readings(A: Matrix, v: P) {
  const theta = angleOf(v);
  const Av = applyTo(A, v);
  const turn = turnAngle(A, theta);
  const aligned = turn === null || Math.abs(turn) < ALIGNED;
  // v is a unit vector, so the signed stretch along its line is v · Av.
  const lambda = turn === null ? 0 : v.x * Av.x + v.y * Av.y;
  return { theta, Av, turn, aligned, lambda };
}

function drawHunt(b: Board, pts: Record<Id, P>, showAll: boolean) {
  const A = matrixFromColumns(pts.a1, pts.a2);
  const e = eigen2(A);
  const o = { x: 0, y: 0 };
  b.grid(1, INK.gridBefore);
  b.axes(undefined, 'rgba(148, 163, 184, 0.35)');

  // The unit circle and its image, the ellipse where every unit vector lands.
  b.polygon(CIRCLE, { colour: 'rgba(148, 163, 184, 0.55)', width: 1, dash: [3, 4] });
  b.polygon(
    CIRCLE.map((p) => applyTo(A, p)),
    { colour: 'rgba(163, 230, 53, 0.45)', width: 1.25, dash: [6, 4] },
  );

  if (showAll) {
    const lines = e.kind === 'repeated-full' ? [] : e.vectors;
    for (const u of lines) b.line(o, { x: u[0], y: u[1] }, { colour: INK.eigenSoft, width: 7 });
    const angles = [...Array.from({ length: SAMPLES }, (_, k) => (TAU * k) / SAMPLES), ...eigenAngles(e)];
    for (const t of angles) {
      const u = unit(t);
      const turn = turnAngle(A, t);
      const still = turn === null || Math.abs(turn) < ALIGNED || e.kind === 'repeated-full';
      b.segment(o, u, { colour: still ? INK.eigen : 'rgba(226, 232, 240, 0.45)', width: 1.25 });
      if (turn !== null) b.arrow(o, applyTo(A, u), still ? INK.eigen : 'rgba(163, 230, 53, 0.6)', 1.25);
    }
  }

  // The columns of A, draggable.
  b.arrow(o, pts.a1, INK.e1, 1.75);
  b.arrow(o, pts.a2, INK.e2, 1.75);
  b.text(pts.a1, 'Ae_1', { colour: INK.e1, dx: 9, dy: 14 });
  b.text(pts.a2, 'Ae_2', { colour: INK.e2, dx: 9, dy: -12 });

  const r = readings(A, pts.v);
  if (r.aligned) {
    b.line(o, pts.v, { colour: INK.eigen, width: 2.5 });
  } else if (r.turn !== null) {
    b.angle(o, pts.v, r.Av, { colour: INK.accent, radiusPx: 30, right: false });
  }
  b.arrow(o, pts.v, INK.vector, 3);
  if (r.turn !== null) b.arrow(o, r.Av, r.aligned ? INK.eigen : INK.image, 3);
  b.text(pts.v, 'v', { colour: INK.vector, dx: 10, dy: -10 });
  if (r.turn !== null) {
    const tag = r.aligned ? `Av = ${fmt(r.lambda, 3)}v` : 'Av';
    b.text(r.Av, tag, { colour: r.aligned ? INK.eigen : INK.image, dx: 10, dy: 14 });
  } else {
    b.text(o, 'Av = 0', { colour: INK.eigen, dx: 10, dy: 16 });
  }
  b.handle(pts.a1, undefined, INK.e1);
  b.handle(pts.a2, undefined, INK.e2);
  b.handle(pts.v, undefined, INK.vector);
  b.point(o, INK.text, 3);
}

/** The sweep plot: how far A turns the line through v, for every direction of v. */
function TurnPlot({ A, e, theta, onTheta }: { A: Matrix; e: Eigen2; theta: number; onTheta: (t: number) => void }) {
  const plotRef = useRef<ReturnType<typeof makePlot> | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 360], [-90, 90], { left: 50, right: 14, top: 12, bottom: 42 });
      plotRef.current = plot;
      const deg = (x: number) => (x < 0 ? `−${-x}°` : `${x}°`);
      drawAxes(ctx, plot, [0, 90, 180, 270, 360], [-90, -45, 0, 45, 90], {
        xLabel: 'direction of v',
        yLabel: 'turn',
        fmtX: deg,
        fmtY: deg,
      });
      // The zero line, where eigenvectors live.
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();

      // The curve, broken where it is undefined (Av = 0) or wraps from +90° to −90°.
      const segments: [number, number][][] = [[]];
      let prev: number | null = null;
      const n = 720;
      for (let i = 0; i <= n; i++) {
        const t = (TAU * i) / n;
        const turn = turnAngle(A, t);
        const y = turn === null ? null : turn * DEG;
        if (y === null || (prev !== null && Math.abs(y - prev) > 60)) segments.push([]);
        if (y !== null) segments[segments.length - 1].push([t * DEG, y]);
        prev = y;
      }
      for (const s of segments) if (s.length > 1) drawCurve(ctx, plot, s, '#a5b4fc', 2);

      // The eigen-directions: zeros of the curve (a ring where Av = 0).
      for (const t of eigenAngles(e)) {
        const x = plot.x(t * DEG);
        const y = plot.y(0);
        const zero = turnAngle(A, t) === null;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, TAU);
        if (zero) {
          ctx.strokeStyle = INK.eigen;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = INK.eigen;
          ctx.fill();
        }
      }

      // Where v is now.
      const x = plot.x(theta * DEG);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      const turn = turnAngle(A, theta);
      if (turn !== null) {
        ctx.fillStyle = INK.vector;
        ctx.beginPath();
        ctx.arc(x, plot.y(turn * DEG), 4, 0, TAU);
        ctx.fill();
      }
    },
    [A, e, theta],
  );

  const pick = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotRef.current;
    if (!plot) return;
    const [px] = pointerPos(ev);
    const deg = Math.max(0, Math.min(360, plot.xInv(px)));
    onTheta((deg / DEG) % TAU);
  };

  return (
    <canvas
      ref={ref}
      className="h-[180px] w-full touch-none bg-[#0a0a1a]"
      aria-label="How far A turns the line through v, plotted against the direction of v from 0 to 360 degrees. Eigen-directions are where the curve is zero. Press or drag on the plot to move v."
      onPointerDown={(ev) => {
        ev.currentTarget.setPointerCapture(ev.pointerId);
        pick(ev);
      }}
      onPointerMove={(ev) => {
        if (ev.buttons) pick(ev);
      }}
    />
  );
}

export function HuntForThem() {
  const [preset, setPreset] = useState('stretch');
  const [showAll, setShowAll] = useState(false);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { v: unit(1.2), ...columnsOf(PRESETS[0].matrix) },
    constrain: (id, p, all) => {
      if (id === 'v') {
        if (Math.hypot(p.x, p.y) < 1e-6) return all.v;
        const A = matrixFromColumns(all.a1, all.a2);
        return unit(magnet(angleOf(p), eigenAngles(eigen2(A))));
      }
      setPreset('');
      return { x: snapEntry(p.x), y: snapEntry(p.y) };
    },
    deps: [showAll],
    draw: (b, pts) => drawHunt(b, pts, showAll),
  });

  const A = useMemo(() => matrixFromColumns(points.a1, points.a2), [points.a1, points.a2]);
  const e = useMemo(() => eigen2(A), [A]);
  const r = readings(A, points.v);

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setPoints((old) => ({ ...old, ...columnsOf(p.matrix) }));
  };

  const onMatrix = (next: number[][]) => {
    setPreset('');
    setPoints((old) => ({ ...old, ...columnsOf(next) }));
  };

  const setTheta = (t: number) => setPoints((old) => ({ ...old, v: unit(magnet(t, eigenAngles(e))) }));

  const note = useMemo(() => {
    if (e.kind === 'repeated-full') {
      return {
        tone: 'amber' as const,
        text: `A is ${fmt(e.values[0].re, 2)} times the identity: it stretches every direction by the same factor, so every vector is an eigenvector, with λ = ${fmt(e.values[0].re, 2)}.`,
      };
    }
    if (r.turn === null) {
      return {
        tone: 'amber' as const,
        text: 'Av = 0: this v is squashed onto the origin. It still lies on its own line (trivially), so it is an eigenvector with λ = 0, and A has no inverse.',
      };
    }
    if (r.aligned) {
      const l = r.lambda;
      const how =
        l < 0
          ? 'Av points the opposite way, so λ is negative: the line is kept but flipped.'
          : Math.abs(l - 1) < 0.005
            ? 'Av = v exactly: this direction is left alone.'
            : l > 1
              ? 'Along this line A only stretches.'
              : 'Along this line A only shrinks.';
      return { tone: 'amber' as const, text: `v is an eigenvector: Av = ${fmt(l, 3)}v. ${how}` };
    }
    if (e.kind === 'complex') {
      return {
        tone: 'rose' as const,
        text: `No direction stays on its line: A turns every vector, and the curve below never reaches zero. There is no real eigenvector; the eigenvalues are the complex pair ${describeValues(e)}.`,
      };
    }
    if (e.kind === 'repeated-defective') {
      return {
        tone: undefined,
        text: `Only one eigen-direction: λ = ${fmt(e.values[0].re, 3)} is repeated, yet the curve only touches zero once in each half-turn instead of crossing it twice.`,
      };
    }
    return null;
  }, [e, r.turn, r.aligned, r.lambda]);

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[400px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="The plane: drag the white handle v round the unit circle and watch Av. The sky and amber handles are the columns of A and can be dragged too."
      />
      <TurnPlot A={A} e={e} theta={r.theta} onTheta={setTheta} />
      <DemoControls>
        <OptionGroup aria-label="Choose a matrix" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={A}
            onChange={onMatrix}
            columnColours={BASIS}
            min={-LIMIT}
            max={LIMIT}
            step={0.1}
            ariaLabel="The matrix A: its columns are where e one and e two land"
          />
          <ToggleButton pressed={showAll} onPressedChange={setShowAll}>
            Show many vectors
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="v (a unit vector)" value={fmtVec(points.v.x, points.v.y)} />
          <DemoStat label="Av" value={fmtVec(r.Av.x, r.Av.y)} />
          <DemoStat label="Turn of Av off v’s line" value={r.turn === null ? '—' : `${fmt(r.turn * DEG, 1)}°`} />
          <DemoStat label="λ = Av ÷ v (on an eigenvector)" value={r.aligned && e.kind !== 'complex' ? fmt(r.lambda, 3) : '—'} />
        </div>
        {note && <DemoCallout tone={note.tone}>{note.text}</DemoCallout>}
        <Legend>
          <Key colour={INK.vector}>v</Key>
          <Key colour={INK.image}>Av</Key>
          <Key colour={INK.eigen}>an eigen-direction</Key>
          <Key colour="rgba(163, 230, 53, 0.6)" dashed>
            where the unit circle lands
          </Key>
          <Key colour={INK.e1}>
            Ae<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            Ae<sub>2</sub>
          </Key>
        </Legend>
        <DemoNote>
          The indigo arc marks how far A turns v’s line; Av pointing straight backwards counts as no turn, since it stays on the line. Within 4° of an
          eigen-direction a magnet pulls v onto it. The plot runs v once round the circle, so each eigen-direction appears twice (v and −v); a ring marks a
          direction where Av = 0. Column entries snap to tenths.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
