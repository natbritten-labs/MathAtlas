'use client';

import React, { useMemo, useRef, useState } from 'react';
import { dissect, isSimple, partWay } from '@/lib/measure-theory/dissect';
import { shoelace, type Point } from '@/lib/measure-theory/regions';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, HUES, INK, LabeledSlider, OptionGroup, fmt, label, useSimLoop, useStill } from '../shared/kit';
import { useNarrow } from '../shared/useNarrow';

const star: Point[] = Array.from({ length: 10 }, (_, i) => {
  const [r, t] = [i % 2 ? 0.2 : 0.46, Math.PI / 2 + (i * Math.PI) / 5];
  return [0.5 + r * Math.cos(t), 0.48 + r * Math.sin(t)];
});
const SHAPES: Record<string, { name: string; points: Point[] }> = {
  arrow: { name: 'Arrow', points: [[0.05, 0.36], [0.5, 0.36], [0.5, 0.1], [0.95, 0.5], [0.5, 0.9], [0.5, 0.64], [0.05, 0.64]] },
  star: { name: 'Star', points: star },
  sliver: { name: 'Sliver', points: [[0.03, 0.08], [0.97, 0.5], [0.9, 0.72]] },
  house: { name: 'House', points: [[0.15, 0.08], [0.85, 0.08], [0.85, 0.55], [0.5, 0.95], [0.15, 0.55]] },
};

export function CutAndRebuild() {
  const narrow = useNarrow();
  const still = useStill();
  const [kind, setKind] = useState('arrow');
  const [points, setPoints] = useState(SHAPES.arrow.points);
  const [t, setT] = useState(0.42);
  const [going, setGoing] = useState<0 | 1 | -1>(0);
  const box = useRef<HTMLDivElement>(null);
  const good = useMemo(() => isSimple(points), [points]);
  const last = useRef(points);
  if (good) last.current = points;
  const shape = last.current;
  const { pieces, side } = useMemo(() => dissect(shape), [shape]);
  useSimLoop((dt) => setT((v) => {
    const next = Math.max(0, Math.min(1, v + going * dt * 0.32));
    if (next === 0 || next === 1) setGoing(0);
    return next;
  }), going !== 0, box);

  const offset: Point = narrow ? [(1 - side) / 2, -1.02] : [1.2, (1 - side) / 2];
  const ease = t * t * (3 - 2 * t);
  const draw = ({ ctx, x, y }: Pen) => {
    const path = (pts: readonly Point[]) => {
      ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(x(a), y(b)) : ctx.moveTo(x(a), y(b))));
      ctx.closePath();
    };
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = INK.exact;
    ctx.lineWidth = 1.5;
    path([[offset[0], offset[1]], [offset[0] + side, offset[1]], [offset[0] + side, offset[1] + side], [offset[0], offset[1] + side]]);
    ctx.stroke();
    path(shape);
    ctx.stroke();
    ctx.setLineDash([]);
    pieces.forEach((p, i) => {
      path(partWay(p, ease, offset));
      ctx.globalAlpha = 0.62 + 0.3 * ((i * 0.618) % 1);
      ctx.fillStyle = HUES[p.triangle % HUES.length];
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    if (!good) {
      path(points);
      ctx.strokeStyle = INK.set;
      ctx.lineWidth = 2;
      ctx.stroke();
      label(ctx, 'the outline crosses itself', x(0.5), y(0.99), INK.set, 'center');
    }
  };
  const area = Math.abs(shoelace(shape));
  return (
    <DemoFrame>
      <div ref={box}>
        <Board
          view={narrow ? [-0.05, 1.05, -1.07, 1.04] : [-0.05, 2.25, -0.04, 1.04]}
          aspect={narrow ? 0.56 : 2.05}
          even
          draw={draw}
          label="A polygon cut into pieces that move into a square"
          handles={t < 0.02 ? points.map(([x, y], i) => ({ id: `corner${i}`, label: `corner ${i + 1}`, x, y, colour: INK.inner, step: 0.02, onMove: (a: number, b: number) => setPoints((old) => old.map((p, k) => (k === i ? [Math.max(0, Math.min(1, a)), Math.max(0, Math.min(1, b))] : p))) })) : []}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (still ? setT(t < 0.5 ? 1 : 0) : setGoing(t < 1 ? 1 : -1))}>{t < 1 ? 'Rebuild as a square' : 'Put it back'}</ActionButton>
          <ActionButton onClick={() => (setGoing(0), setT(0))}>Change the shape</ActionButton>
        </div>
        <LabeledSlider label="From shape to square" displayValue={`${Math.round(100 * t)}%`} value={t} min={0} max={1} step={0.01} onValueChange={(v) => (setGoing(0), setT(v))} />
        <OptionGroup aria-label="Starting shape" value={kind} onValueChange={(k) => (setKind(k), setPoints(SHAPES[k].points))} options={Object.entries(SHAPES).map(([value, s]) => ({ value, label: s.name }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pieces.length} label="pieces" />
          <DemoStat value={fmt(area, 4)} label="area of the shape" />
          <DemoStat value={fmt(pieces.reduce((s, p) => s + Math.abs(shoelace(p.to)), 0), 4)} label="area of the moved pieces" />
        </div>
        <DemoCallout>
          {!good
            ? 'An outline that crosses itself has no single inside. The pieces below still belong to the last good shape. Pull the corner back.'
            : t < 0.02
              ? 'Drag any corner. The cuts are worked out afresh for whatever polygon you make.'
              : t > 0.98
                ? `All ${pieces.length} pieces fit, with no gap and no overlap, in a square of side ${fmt(side, 3)}. They were only turned and slid, so the two shapes must have the same area.`
                : 'No piece is stretched or flipped on the way. Area survives because every piece keeps its own.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
