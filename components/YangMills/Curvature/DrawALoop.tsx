'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { connectionAt, curvatureAt, fluxInside, loopIntegral, windingNumber, type Blob, type Point } from '@/lib/yang-mills/connection';
import { Stage } from '../shared/Chart';
import { C, diverging } from '../shared/palette';

const HALF = 2;
const CELLS = 34;
const START: Point[] = [{ x: -1.2, y: -0.9 }, { x: 1, y: -1.1 }, { x: 1.4, y: 0.9 }, { x: -0.5, y: 1.2 }];
const SMALL: Point[] = [{ x: 0.2, y: -0.2 }, { x: 0.8, y: -0.2 }, { x: 0.8, y: 0.4 }, { x: 0.2, y: 0.4 }];
const EIGHT: Point[] = [{ x: -1.5, y: -0.9 }, { x: 1.5, y: 0.9 }, { x: 1.5, y: -0.9 }, { x: -1.5, y: 0.9 }];

/** Drag a loop over a field of curvature and compare the phase round it with the flux inside. */
export function DrawALoop() {
  const [path, setPath] = useState<Point[]>(START);
  const [orange, setOrange] = useState(2.5);
  const [blue, setBlue] = useState(-1.5);
  const [twist, setTwist] = useState(0);
  const blobs = useMemo<Blob[]>(() => [{ x: 0.55, y: 0.1, flux: orange, s: 0.38 }, { x: -0.85, y: -0.35, flux: blue, s: 0.42 }], [orange, blue]);
  const round = useMemo(() => loopIntegral(blobs, path, twist), [blobs, path, twist]);
  const inside = useMemo(() => fluxInside(blobs, path, HALF + 0.1, 170), [blobs, path]);
  const winds = windingNumber(path, blobs[0]);
  const windsBlue = windingNumber(path, blobs[1]);

  const clamp = (v: number) => Math.max(-HALF + 0.05, Math.min(HALF - 0.05, v));
  const move = (i: number, p: Point) => setPath((old) => old.map((q, k) => (k === i ? { x: clamp(p.x), y: clamp(p.y) } : q)));
  const toPlane = (e: React.PointerEvent<SVGSVGElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    const s = Math.min(box.width, box.height) / (2 * HALF);
    return { x: (e.clientX - box.left - box.width / 2) / s, y: -(e.clientY - box.top - box.height / 2) / s };
  };
  const drag = useSinglePointerDrag<{ i: number; before: Point[] }, SVGSVGElement>({
    onStart: (e) => {
      const p = toPlane(e);
      const d = path.map((q) => Math.hypot(q.x - p.x, q.y - p.y));
      const i = d.indexOf(Math.min(...d));
      return d[i] < 0.45 ? { i, before: path } : null;
    },
    onMove: (e, { i }) => move(i, toPlane(e)),
    onCancel: ({ before }) => setPath(before),
  });

  const cells = useMemo(
    () =>
      Array.from({ length: CELLS * CELLS }, (_, k) => {
        const p = { x: -HALF + ((k % CELLS) + 0.5) * ((2 * HALF) / CELLS), y: HALF - (Math.floor(k / CELLS) + 0.5) * ((2 * HALF) / CELLS) };
        return diverging(curvatureAt(blobs, p) / 2.6);
      }),
    [blobs],
  );

  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(400, w)} label="A loop drawn over a field of curvature. Drag its corners, or focus one and use the arrow keys." style={{ touchAction: 'pinch-zoom' }} {...drag}>
        {(w, h) => {
          const s = Math.min(w, h) / (2 * HALF);
          const px = (p: Point) => [w / 2 + s * p.x, h / 2 - s * p.y] as const;
          const cell = (2 * HALF * s) / CELLS;
          return (
            <>
              {cells.map((c, k) => (
                <rect key={k} x={w / 2 - HALF * s + (k % CELLS) * cell} y={h / 2 - HALF * s + Math.floor(k / CELLS) * cell} width={cell + 0.6} height={cell + 0.6} fill={c} />
              ))}
              {Array.from({ length: 121 }, (_, k) => {
                const p = { x: -1.8 + (k % 11) * 0.36, y: -1.8 + Math.floor(k / 11) * 0.36 };
                const a = connectionAt(blobs, p, twist);
                const f = 0.16 / Math.max(0.6, Math.hypot(a.x, a.y));
                const [x1, y1] = px(p);
                const [x2, y2] = px({ x: p.x + a.x * f, y: p.y + a.y * f });
                return <line key={`a${k}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.text} strokeOpacity={0.4} strokeWidth={1.3} />;
              })}
              <polygon points={path.map((p) => px(p).join(',')).join(' ')} fill="none" stroke={C.data} strokeWidth={3} strokeLinejoin="round" />
              {path.map((p, i) => {
                const [x, y] = px(p);
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={10}
                    fill={C.data}
                    stroke={C.background}
                    strokeWidth={2}
                    role="button"
                    tabIndex={0}
                    data-keyboard-scope
                    aria-label={`Corner ${i + 1} at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}. Arrow keys move it.`}
                    style={{ cursor: 'grab' }}
                    onKeyDown={(e) => {
                      const d = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
                      if (!d) return;
                      e.preventDefault();
                      move(i, { x: p.x + d[0], y: p.y + d[1] });
                    }}
                  />
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPath(START)}>Wide loop</ActionButton>
          <ActionButton onClick={() => setPath(SMALL)}>Small loop</ActionButton>
          <ActionButton onClick={() => setPath(EIGHT)}>Figure of eight</ActionButton>
          <ActionButton onClick={() => setPath((p) => p.slice().reverse())}>Walk it backwards</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Orange flux" value={orange} displayValue={orange.toFixed(1)} min={-4} max={4} step={0.1} onValueChange={setOrange} />
          <LabeledSlider label="Blue flux" tone="blue" value={blue} displayValue={blue.toFixed(1)} min={-4} max={4} step={0.1} onValueChange={setBlue} />
          <LabeledSlider label="Change of gauge" value={twist} displayValue={twist.toFixed(1)} min={0} max={1} step={0.1} onValueChange={setTwist} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={round.toFixed(3)} label="angle collected along the loop, ∮A" tone="amber" />
          <DemoStat value={inside.toFixed(3)} label="curvature added up inside, ∬F" tone="emerald" />
        </div>
        <DemoCallout>
          {winds * windsBlue < 0 ? (
            <><strong>The two halves count with opposite signs.</strong> The loop goes round one blob anticlockwise and the other clockwise, so their fluxes subtract. Both calculations know this.</>
          ) : twist > 0 ? (
            <><strong>The arrows moved, the answer did not.</strong> A change of gauge alters A everywhere, but only by a gradient, and a gradient adds up to nothing round a closed loop.</>
          ) : winds === 0 && windsBlue === 0 ? (
            <><strong>Neither centre is inside.</strong> The angle is small, though not always zero, because the blobs have soft edges. Only curvature that the loop encloses counts.</>
          ) : (
            <><strong>Two computations, one number.</strong> The first walks the loop and never looks inside. The second adds up the inside and never looks at the arrows. Drag a corner, or change the gauge.</>
          )}
        </DemoCallout>
        <DemoNote>The short pale lines are the connection A. Colour is the curvature F, orange for anticlockwise and blue for clockwise. The two numbers differ slightly because the inside is added up on a grid.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
