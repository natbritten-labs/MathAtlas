'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { makeBoard, useBoard, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { torusMesh } from '@/lib/hodge/mesh';
import {
  IRRATIONAL_SLOPES,
  closedLine,
  convergents,
  linePieces,
  nearestReturn,
  torusPoint,
  type TorusPiece,
} from '@/lib/hodge/torus-lines';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK, SERIES, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt, sci } from './format';

/**
 * Straight lines on the flat square torus. In the unrolled plane the reader drags the tip of an arrow
 * from the start point to a copy of it, which fixes an integer direction (p, q); folded into the square
 * the line closes after √(p² + q²)/gcd and is a loop in the class (p, q)/gcd. An irrational slope gives
 * a line that never closes and fills the square; the nearest it comes to closing is found by trying
 * every step across and, independently, from the continued fraction of the slope.
 */

type Mode = 'rational' | 'irrational';
type SlopeKey = keyof typeof IRRATIONAL_SLOPES;

const MODES: { value: Mode; label: string }[] = [
  { value: 'rational', label: 'Whole-number direction (p, q)' },
  { value: 'irrational', label: 'Irrational slope' },
];

const SLOPES: { value: SlopeKey; label: string; name: string }[] = [
  { value: 'sqrt2', label: 'slope √2', name: '√2' },
  { value: 'golden', label: 'slope φ (golden ratio)', name: 'φ' },
  { value: 'piMinus3', label: 'slope π − 3', name: 'π − 3' },
];

/** The fixed starting point of every line, inside the square. */
const START: [number, number] = [0.3, 0.2];
const P_RANGE = { min: -3, max: 4 };
const Q_RANGE = { min: -2, max: 4 };
const MAX_LENGTH = 300;
/** The 3D view follows the line for at most this long, so the tube stays light enough to rebuild. */
const MAX_3D_LENGTH = 40;

const R = 1.6;
const r = 0.6;
const TORUS = torusMesh(64, 32, R, r);

/** The two glued sides: x = 0 ~ 1 (vertical) and y = 0 ~ 1 (horizontal). */
const VERTICAL_SIDE = SERIES[3];
const HORIZONTAL_SIDE = SERIES[2];
const LINE = INK.loopA;

const UNROLLED: View = {
  xMin: START[0] + P_RANGE.min - 0.7,
  xMax: START[0] + P_RANGE.max + 0.7,
  yMin: START[1] + Q_RANGE.min - 0.5,
  yMax: START[1] + Q_RANGE.max + 0.6,
};

const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

/** Points of the line on the doughnut, for the first `length` units, a little above the surface. */
function doughnutPoints(dx: number, dy: number, length: number, step: number): [number, number, number][] {
  const norm = Math.hypot(dx, dy);
  const count = Math.max(2, Math.ceil(length / step));
  const out: [number, number, number][] = [];
  for (let k = 0; k <= count; k++) {
    const t = (length * k) / count;
    out.push(torusPoint(START[0] + (t * dx) / norm, START[1] + (t * dy) / norm, R, r, 1.04));
  }
  return out;
}

/** An open curve drawn as a closed tube: there and back again along the same points. */
function thereAndBack(points: [number, number, number][]): [number, number, number][] {
  return [...points, ...points.slice(1, -1).reverse()];
}

function sideLoops(): SurfaceLoop[] {
  const vertical: [number, number, number][] = [];
  const horizontal: [number, number, number][] = [];
  for (let k = 0; k < 96; k++) {
    vertical.push(torusPoint(0, k / 96, R, r, 1.02));
    horizontal.push(torusPoint(k / 96, 0, R, r, 1.02));
  }
  return [
    { points: vertical, colour: VERTICAL_SIDE, width: 0.004 },
    { points: horizontal, colour: HORIZONTAL_SIDE, width: 0.004 },
  ];
}
const SIDES = sideLoops();

export function ClosedLinesOnATorus() {
  const [mode, setMode] = useState<Mode>('rational');
  const [pq, setPq] = useState<[number, number]>([2, 3]);
  const [slope, setSlope] = useState<SlopeKey>('sqrt2');
  // How far along the line has been drawn. Rational lines start fully drawn; irrational ones partway.
  const [progress, setProgress] = useState<number>(Math.sqrt(13));
  const [running, setRunning] = useState(false);

  const [p, q] = pq;
  const closed = mode === 'rational' ? closedLine(p, q) : null;
  const s = IRRATIONAL_SLOPES[slope];
  const dx = mode === 'rational' ? p : 1;
  const dy = mode === 'rational' ? q : s;
  const target = mode === 'rational' ? (closed?.length ?? 0) : MAX_LENGTH;
  const length = Math.min(progress, target);

  const walk = useMemo(() => linePieces(START, dx, dy, length), [dx, dy, length]);
  const near = useMemo(() => (mode === 'irrational' ? nearestReturn(s, length) : null), [mode, s, length]);
  const convergent = useMemo(() => {
    if (mode !== 'irrational') return null;
    // The convergents of the slope whose step across has been travelled; the last of them explains the near-return.
    // The same test the search uses: at most `length` along the line, and the copy's foot within it.
    const scale = Math.hypot(1, s);
    const list = convergents(s, 20).filter(
      (c) => c.den >= 1 && c.den <= length / scale && (c.den + c.num * s) / scale <= length,
    );
    return list.length ? list[list.length - 1] : null;
  }, [mode, s, length]);
  const agree = near && convergent ? near.m === convergent.den && near.n === convergent.num : null;

  // Animation: draw the line growing; rational lines stop when they close.
  useAnimationLoop((dt) => {
    const speed = mode === 'rational' ? 0.9 : 3 + progress * 0.35;
    const next = progress + dt * speed;
    if (next >= target) {
      setProgress(target);
      setRunning(false);
    } else setProgress(next);
  }, running);

  const reset = () => {
    setRunning(false);
    setProgress(0);
  };
  const choosePq = (next: [number, number]) => {
    if (next[0] === 0 && next[1] === 0) return;
    setPq(next);
    setRunning(false);
    setProgress(closedLine(next[0], next[1])?.length ?? 0);
  };
  const chooseMode = (m: Mode) => {
    setMode(m);
    setRunning(false);
    setProgress(m === 'rational' ? (closedLine(p, q)?.length ?? 0) : 20);
  };

  const done = mode === 'rational' && closed !== null && length >= closed.length - 1e-9;

  // ——— The unrolled plane: drag the arrow's tip to a copy of the start point ———
  const tipOf = (a: number, b: number): Vec => vec(START[0] + a, START[1] + b);
  const { ref: planeRef, bind, points, setPoints } = useBoard<'T'>({
    view: UNROLLED,
    initial: { T: tipOf(2, 3) },
    draggable: () => mode === 'rational',
    constrain: (_id, w, all) => {
      // Snap to the nearest copy of the start point; the start itself is not a direction.
      const a = clampInt(w.x - START[0], P_RANGE.min, P_RANGE.max);
      const b = clampInt(w.y - START[1], Q_RANGE.min, Q_RANGE.max);
      return a === 0 && b === 0 ? all.T : vec(START[0] + a, START[1] + b);
    },
    deps: [mode, slope, length, near, p, q],
    draw: (b, pts) => {
      // The tiles: every unit square is a copy of the torus; the one in the middle is shaded.
      b.polygon([vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)], { colour: 'none', fill: 'rgba(34, 211, 238, 0.08)' });
      const v = b.visible;
      for (let x = Math.ceil(v.xMin); x <= v.xMax; x++) b.segment(vec(x, v.yMin), vec(x, v.yMax), { colour: VERTICAL_SIDE, width: 1, dash: [3, 4] });
      for (let y = Math.ceil(v.yMin); y <= v.yMax; y++) b.segment(vec(v.xMin, y), vec(v.xMax, y), { colour: HORIZONTAL_SIDE, width: 1, dash: [3, 4] });
      for (let x = Math.floor(v.xMin); x <= v.xMax; x++)
        for (let y = Math.floor(v.yMin); y <= v.yMax; y++) b.point(vec(START[0] + x, START[1] + y), INK.dim, 2.5);
      const S = vec(START[0], START[1]);
      if (mode === 'rational') {
        const T = pts.T;
        const full = closed ? tipOf(closed.p, closed.q) : T;
        const frac = closed && closed.length > 0 ? length / closed.length : 0;
        b.segment(S, T, { colour: INK.dim, width: 1.25, dash: [5, 5] });
        b.arrow(S, vec(S.x + (full.x - S.x) * frac, S.y + (full.y - S.y) * frac), LINE, 2.5);
        if (closed && closed.multiple > 1) b.point(full, LINE, 5);
        b.point(S, INK.text, 4);
        b.handle(T, `(${p}, ${q})`);
      } else {
        const norm = Math.hypot(1, s);
        const end = vec(S.x + length / norm, S.y + (length * s) / norm);
        b.segment(S, end, { colour: LINE, width: 2 });
        b.point(S, INK.text, 4);
        if (near) {
          const copy = vec(START[0] + near.m, START[1] + near.n);
          const foot = vec(S.x + near.at / norm, S.y + (near.at * s) / norm);
          if (copy.x <= v.xMax && copy.y <= v.yMax) {
            b.circle(copy, 0.12, { colour: INK.accent, width: 1.5 });
            b.segment(copy, foot, { colour: INK.accent, width: 1.5 });
            b.text(copy, `nearest copy (${near.m}, ${near.n})`, { colour: INK.accent, dx: 8, dy: 4 });
          }
        }
      }
      b.text(S, 'start', { colour: INK.text, dx: -8, dy: 14, align: 'right' });
    },
  });

  // The handle and the sliders both set (p, q): a drag moves the handle, which sets (p, q) …
  const dragged: [number, number] = [Math.round(points.T.x - START[0]), Math.round(points.T.y - START[1])];
  useEffect(() => {
    if (dragged[0] !== p || dragged[1] !== q) choosePq(dragged);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragged[0], dragged[1]]);
  // … and the sliders move the handle.
  useEffect(() => {
    if (dragged[0] !== p || dragged[1] !== q) setPoints({ T: tipOf(p, q) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, q]);

  // ——— The folded square, with faint copies round it ———
  const squareRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, { xMin: -0.45, xMax: 1.45, yMin: -0.45, yMax: 1.45 });
      const drawPieces = (pieces: TorusPiece[], ox: number, oy: number, colour: string, w: number) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const piece of pieces) {
          ctx.moveTo(...b.toScreen(vec(piece.from[0] + ox, piece.from[1] + oy)));
          ctx.lineTo(...b.toScreen(vec(piece.to[0] + ox, piece.to[1] + oy)));
        }
        ctx.stroke();
        ctx.restore();
      };
      // Long irrational lines get thinner so the filling-in shows.
      const w = walk.pieces.length > 400 ? 1 : walk.pieces.length > 120 ? 1.5 : 2.5;
      for (let ox = -1; ox <= 1; ox++)
        for (let oy = -1; oy <= 1; oy++) if (ox || oy) drawPieces(walk.pieces, ox, oy, 'rgba(251, 191, 36, 0.18)', w);
      b.polygon([vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)], { colour: 'none', fill: 'rgba(15, 23, 42, 0.6)' });
      drawPieces(walk.pieces, 0, 0, LINE, w);
      b.segment(vec(0, 0), vec(0, 1), { colour: VERTICAL_SIDE, width: 2.5 });
      b.segment(vec(1, 0), vec(1, 1), { colour: VERTICAL_SIDE, width: 2.5 });
      b.segment(vec(0, 0), vec(1, 0), { colour: HORIZONTAL_SIDE, width: 2.5 });
      b.segment(vec(0, 1), vec(1, 1), { colour: HORIZONTAL_SIDE, width: 2.5 });
      // Arrows on the sides show which way they are glued.
      b.arrow(vec(-0.02, 0.42), vec(-0.02, 0.58), VERTICAL_SIDE, 2);
      b.arrow(vec(1.02, 0.42), vec(1.02, 0.58), VERTICAL_SIDE, 2);
      b.arrow(vec(0.42, -0.02), vec(0.58, -0.02), HORIZONTAL_SIDE, 2);
      b.arrow(vec(0.42, 1.02), vec(0.58, 1.02), HORIZONTAL_SIDE, 2);
      if (walk.pieces.length <= 200)
        for (const piece of walk.pieces) {
          const [x, y] = piece.to;
          if (x <= 1e-9 || x >= 1 - 1e-9 || y <= 1e-9 || y >= 1 - 1e-9) b.point(vec(x, y), INK.text, 3);
        }
      b.point(vec(START[0], START[1]), INK.text, 4);
      if (done) b.text(vec(0.5, 1), 'closed', { colour: LINE, align: 'center', dy: -14 });
    },
    [walk, done],
  );

  // ——— The doughnut ———
  const length3d = mode === 'rational' ? length : Math.min(length, MAX_3D_LENGTH);
  const quantised = mode === 'rational' ? Math.round(length3d * 50) / 50 : Math.round(length3d);
  const loops = useMemo<SurfaceLoop[]>(() => {
    if (!(quantised > 0)) return SIDES;
    const step = mode === 'rational' ? 0.01 : 0.04;
    const pts = doughnutPoints(dx, dy, quantised, step);
    const isClosed = mode === 'rational' && done;
    return [...SIDES, { points: isClosed ? pts.slice(0, -1) : thereAndBack(pts), colour: LINE, width: 0.007 }];
  }, [quantised, mode, done, dx, dy]);

  const slopeName = SLOPES.find((o) => o.value === slope)!.name;
  let message: string;
  if (mode === 'rational') {
    if (!closed) message = 'Choose a direction other than (0, 0).';
    else if (done)
      message = `Closed. The line went ${Math.abs(closed.p)} time${Math.abs(closed.p) === 1 ? '' : 's'} round one way and ${Math.abs(closed.q)} time${Math.abs(closed.q) === 1 ? '' : 's'} round the other, and is a loop in the class (${closed.p}, ${closed.q}).${closed.multiple > 1 ? ` The direction (${p}, ${q}) is ${closed.multiple} × (${closed.p}, ${closed.q}): the line closes at the first copy of the start it meets, marked on the arrow.` : ''} Every class (p, q) has a straight closed line like this.`;
    else message = `Not closed yet: ${fmt(length, 2)} of ${fmt(closed.length, 3)} drawn.`;
  } else if (!near)
    message = `Slope ${slopeName} is irrational. Draw a longer line: it has not yet gone once across the square.`;
  else
    message = `Slope ${slopeName} is irrational, so the line never returns to its start: it only comes close. After length ${fmt(length, 0)} the nearest miss is ${sci(near.distance)}, at the copy (${near.m}, ${near.n}), which is the convergent ${convergent ? `${convergent.num}/${convergent.den}` : '—'} of ${slopeName}. Most directions are like this: no closed line at all.`;

  return (
    <DemoFrame>
      <div className="bg-card">
        <div className="px-3 pt-2 text-xs text-muted-foreground">
          The square unrolled: every tile is the same torus. {mode === 'rational' ? 'Drag the arrow’s tip to a copy of the start.' : 'The line runs on for ever.'}
        </div>
        <canvas
          ref={planeRef}
          {...bind}
          className={`h-[300px] w-full ${mode === 'rational' ? 'touch-none' : ''}`}
          aria-label={
            mode === 'rational'
              ? `The plane tiled by copies of the square. An arrow runs from the start point to its copy ${p} squares across and ${q} up. Drag its tip, or focus the picture and use the arrow keys.`
              : `The plane tiled by copies of the square, with a line of slope ${slopeName} from the start point, ${fmt(length, 0)} units long.`
          }
        />
      </div>
      <div className="grid gap-px border-t bg-border md:grid-cols-2">
        <div className="bg-card">
          <div className="px-3 pt-2 text-xs text-muted-foreground">Folded into the square, opposite sides glued</div>
          <canvas ref={squareRef} className="h-[320px] w-full" aria-label="The same line folded into the unit square with opposite sides glued, faint copies of the square around it." />
        </div>
        <div className="bg-card">
          <div className="px-3 pt-2 text-xs text-muted-foreground">
            Glued up: a doughnut (drag to turn){mode === 'irrational' && length > MAX_3D_LENGTH ? ` — first ${MAX_3D_LENGTH} units shown` : ''}
          </div>
          <SurfaceView mesh={TORUS} loops={loops} height={320} ariaLabel="The torus as a doughnut with the same line drawn on it, and the two glued sides as circles." />
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={MODES} value={mode} onValueChange={chooseMode} aria-label="Kind of direction" />
        {mode === 'rational' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="p (squares across)" value={p} min={P_RANGE.min} max={P_RANGE.max} step={1} onValueChange={(v) => choosePq([v, q])} />
            <LabeledSlider label="q (squares up)" value={q} min={Q_RANGE.min} max={Q_RANGE.max} step={1} onValueChange={(v) => choosePq([p, v])} />
          </div>
        ) : (
          <>
            <OptionGroup
              options={SLOPES}
              value={slope}
              onValueChange={(v) => {
                setSlope(v);
                setRunning(false);
              }}
              aria-label="Irrational slope"
            />
            <LabeledSlider
              label="length of line drawn"
              value={length}
              min={0}
              max={MAX_LENGTH}
              step={0.5}
              onValueChange={(v) => {
                setRunning(false);
                setProgress(v);
              }}
              displayValue={fmt(length, 1)}
            />
          </>
        )}
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && progress >= target) setProgress(0);
            setRunning(!running);
          }}
          onStep={() => setProgress((old) => Math.min(target, old + (mode === 'rational' ? 0.25 : 5)))}
          onReset={reset}
          resetLabel="Start again"
        />
        {mode === 'rational' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat label="class of the closed line" value={closed ? `(${closed.p}, ${closed.q})` : '—'} tone="amber" />
            <DemoStat label="closes at length √(p² + q²)/gcd" value={closed ? fmt(closed.length, 3) : '—'} />
            <DemoStat label="crossings of the vertical side, counted" value={String(walk.verticalCrossings)} tone="blue" />
            <DemoStat label="crossings of the horizontal side, counted" value={String(walk.horizontalCrossings)} tone="rose" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat label="closed?" value={length > 0 ? `not after length ${fmt(length, 0)}` : '—'} />
            <DemoStat label="nearest miss so far" value={near ? sci(near.distance) : '—'} tone="cyan" />
            <DemoStat label="found by trying every step: copy (m, n)" value={near ? `(${near.m}, ${near.n})` : '—'} />
            <DemoStat
              label={`continued-fraction convergent of ${slopeName}${agree === true ? ', agrees' : ''}`}
              value={convergent ? `${convergent.num}/${convergent.den}` : '—'}
              tone={agree === true ? 'emerald' : undefined}
            />
          </div>
        )}
        <DemoCallout tone={mode === 'rational' ? 'amber' : 'cyan'}>{message}</DemoCallout>
        <Legend>
          <Key colour={LINE}>the straight line</Key>
          <Key colour={VERTICAL_SIDE}>vertical sides, glued (a circle round the tube)</Key>
          <Key colour={HORIZONTAL_SIDE}>horizontal sides, glued (a circle round the hole)</Key>
          {mode === 'irrational' && <Key colour={INK.accent}>nearest copy of the start, and the miss</Key>}
        </Legend>
        <DemoNote>
          Crossings are counted from the pieces drawn, separately from the formula. The nearest miss is the distance, measured
          square to the line, from the line to the closest copy of its start point; it is found by trying every whole number of
          steps across and checked against the continued fraction. This torus is flat, not a shape cut out by equations: it is
          an analogy for classes with nice representatives, not a case of the Hodge conjecture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
