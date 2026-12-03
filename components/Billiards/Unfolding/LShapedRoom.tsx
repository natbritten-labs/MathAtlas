'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import { L_ROOM } from '@/lib/billiards/rational';
import { foldToL, plusFlow } from '@/lib/billiards/surfaces';
import { INK, dot, fitView, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * Billiards in an L-shaped room, and the surface it unfolds to: four copies
 * of the L glued into a plus sign, opposite edges identified. The surface has
 * two holes. Because it is built from unit squares, the same rule as the
 * square holds — rational slopes close, irrational slopes fill — a special
 * case of Veech's dichotomy.
 */

const HEIGHT = 380;
const START: Vec = { x: 0.23, y: 0.31 };
const MAX_LENGTH = 160;

const SLOPES: { value: string; label: string; dir: Vec }[] = [
  { value: '1/2', label: '1/2', dir: { x: 2, y: 1 } },
  { value: '2/3', label: '2/3', dir: { x: 3, y: 2 } },
  { value: '3/4', label: '3/4', dir: { x: 4, y: 3 } },
  { value: '5/7', label: '5/7', dir: { x: 7, y: 5 } },
  { value: 'sqrt2', label: '√2 − 1 (irrational)', dir: { x: 1, y: Math.SQRT2 - 1 } },
];

const PLUS: Vec[] = [
  { x: -1, y: -2 },
  { x: 1, y: -2 },
  { x: 1, y: -1 },
  { x: 2, y: -1 },
  { x: 2, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: 2 },
  { x: -1, y: 2 },
  { x: -1, y: 1 },
  { x: -2, y: 1 },
  { x: -2, y: -1 },
  { x: -1, y: -1 },
];

/** Edge pairs glued together, with a label for each pair. */
const GLUING: { label: string; edges: [Vec, Vec][] }[] = [
  { label: 'a', edges: [[{ x: -2, y: -1 }, { x: -2, y: 1 }], [{ x: 2, y: -1 }, { x: 2, y: 1 }]] },
  { label: 'b', edges: [[{ x: -1, y: 1 }, { x: -1, y: 2 }], [{ x: 1, y: 1 }, { x: 1, y: 2 }]] },
  { label: 'c', edges: [[{ x: -1, y: -2 }, { x: -1, y: -1 }], [{ x: 1, y: -2 }, { x: 1, y: -1 }]] },
  { label: 'd', edges: [[{ x: -1, y: -2 }, { x: 1, y: -2 }], [{ x: -1, y: 2 }, { x: 1, y: 2 }]] },
  { label: 'e', edges: [[{ x: 1, y: -1 }, { x: 2, y: -1 }], [{ x: 1, y: 1 }, { x: 2, y: 1 }]] },
  { label: 'f', edges: [[{ x: -2, y: -1 }, { x: -1, y: -1 }], [{ x: -2, y: 1 }, { x: -1, y: 1 }]] },
];

/** First time the flow passes back through its start, if it does within MAX_LENGTH. */
function returnLength(pieces: Vec[][], start: Vec): number {
  let travelled = 0;
  for (const piece of pieces)
    for (let i = 1; i < piece.length; i++) {
      const a = piece[i - 1];
      const b = piece[i];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > 1e-12 && travelled > 1e-6) {
        const t = ((start.x - a.x) * (b.x - a.x) + (start.y - a.y) * (b.y - a.y)) / (l * l);
        if (t > 0 && t <= 1) {
          const px = a.x + t * (b.x - a.x);
          const py = a.y + t * (b.y - a.y);
          if (Math.hypot(px - start.x, py - start.y) < 1e-7) return travelled + t * l;
        }
      }
      travelled += l;
    }
  return Infinity;
}

/** The flow pieces truncated at distance L. */
function truncate(pieces: Vec[][], L: number): Vec[][] {
  const out: Vec[][] = [];
  let left = L;
  for (const piece of pieces) {
    const cur: Vec[] = [piece[0]];
    for (let i = 1; i < piece.length; i++) {
      const a = piece[i - 1];
      const b = piece[i];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l >= left) {
        const t = l ? left / l : 0;
        cur.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
        out.push(cur);
        return out;
      }
      left -= l;
      cur.push(b);
    }
    out.push(cur);
  }
  return out;
}

export function LShapedRoom() {
  const [slope, setSlope] = useState('2/3');
  const [length, setLength] = useState(0);
  const [running, setRunning] = useState(true);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);

  const s = SLOPES.find((x) => x.value === slope)!;
  const pieces = useMemo(() => plusFlow(START, s.dir, MAX_LENGTH), [s.dir]);
  const closes = useMemo(() => returnLength(pieces, START), [pieces]);
  const total = Number.isFinite(closes) ? closes : MAX_LENGTH;

  useAnimationLoop((dt) => {
    setLength((l) => (l >= total ? l : Math.min(total, l + dt * (Number.isFinite(closes) ? 2.5 : 5))));
  }, running);

  useEffect(() => {
    const shown = truncate(pieces, Math.min(length, total));
    const last = shown[shown.length - 1];
    const end = last[last.length - 1];
    const l = leftRef.current && prepareCanvas(leftRef.current);
    if (l) {
      const { ctx, width, height } = l;
      const view = fitView({ xMin: 0, xMax: 2, yMin: 0, yMax: 2 }, width, height, 24);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      polyline(ctx, view, L_ROOM, true);
      ctx.fillStyle = INK.felt;
      ctx.fill();
      ctx.strokeStyle = INK.wall;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.lineWidth = 1.2;
      for (const piece of shown) {
        polyline(ctx, view, piece.map(foldToL));
        ctx.stroke();
      }
      dot(ctx, view, START, 4.5, INK.rose);
      dot(ctx, view, foldToL(end), 5.5, '#ecfdf5');
    }
    const r = rightRef.current && prepareCanvas(rightRef.current);
    if (r) {
      const { ctx, width, height } = r;
      const view = fitView({ xMin: -2.3, xMax: 2.3, yMin: -2.3, yMax: 2.3 }, width, height, 12);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // the four copies of the L, lightly tinted
      for (const [sx, sy, fill] of [
        [1, 1, 'rgba(16, 185, 129, 0.16)'],
        [-1, 1, 'rgba(56, 189, 248, 0.09)'],
        [1, -1, 'rgba(56, 189, 248, 0.09)'],
        [-1, -1, 'rgba(16, 185, 129, 0.09)'],
      ] as [number, number, string][]) {
        polyline(ctx, view, L_ROOM.map((p) => ({ x: sx * p.x, y: sy * p.y })), true);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      polyline(ctx, view, [{ x: 0, y: -2 }, { x: 0, y: 2 }]);
      ctx.stroke();
      polyline(ctx, view, [{ x: -2, y: 0 }, { x: 2, y: 0 }]);
      ctx.stroke();
      ctx.strokeStyle = INK.wall;
      ctx.lineWidth = 1.5;
      polyline(ctx, view, PLUS, true);
      ctx.stroke();
      ctx.fillStyle = INK.warm;
      ctx.font = 'bold 12px ui-sans-serif, system-ui';
      for (const g of GLUING)
        for (const [a, b] of g.edges) {
          const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          let n = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
          const inPlus = (p: Vec) => (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 2) || (Math.abs(p.x) <= 2 && Math.abs(p.y) <= 1);
          if (inPlus({ x: m.x + 0.05 * n.x, y: m.y + 0.05 * n.y })) n = { x: -n.x, y: -n.y };
          const [x, y] = view.toScreen({ x: m.x + n.x * 0.14, y: m.y + n.y * 0.14 });
          ctx.fillText(g.label, x - 3, y + 4);
        }
      ctx.strokeStyle = 'rgba(236, 253, 245, 0.8)';
      ctx.lineWidth = 1.2;
      for (const piece of shown) {
        polyline(ctx, view, piece);
        ctx.stroke();
      }
      dot(ctx, view, START, 4.5, INK.rose);
      dot(ctx, view, end, 5.5, '#ecfdf5');
      // the cone point: the four inner corners of the plus are one point of the surface
      for (const p of PLUS) if (Math.abs(p.x) === 1 && Math.abs(p.y) === 1) dot(ctx, view, p, 4, INK.violet);
    }
  }, [length, pieces, total]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <canvas ref={leftRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="A ball bouncing in an L-shaped room" />
        <canvas ref={rightRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="The plus-shaped surface the room unfolds to, with the same path as straight lines" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Number.isFinite(closes) ? closes.toFixed(2) : `> ${MAX_LENGTH}`} label="distance until it closes" />
          <DemoStat value="2" label="holes in the surface" />
          <DemoStat value="6π" label="total angle round the corner point" />
        </div>
        <OptionGroup
          aria-label="Slope"
          value={slope}
          onValueChange={(v) => {
            setSlope(v);
            setLength(0);
            setRunning(true);
          }}
          options={SLOPES.map((x) => ({ value: x.value, label: x.label }))}
        />
        <DemoCallout>
          {Number.isFinite(closes)
            ? 'A rational slope: the line on the surface comes back to its start, and the billiard path in the room closes.'
            : 'An irrational slope: the line never comes back. Leave it running and it covers the whole surface — and the whole room — evenly.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setLength(0)}>Restart</ActionButton>
        </div>
        <DemoNote>
          Edges with the same letter are glued, so a line leaving through one re-enters through its
          partner. Reflecting the room in its left and bottom walls gives the four copies; folding back
          with (x, y) ↦ (|x|, |y|) recovers the billiard path. The four violet inner corners are a single
          point of the surface, the image of the room’s one reflex corner. Its four 270° angles add up
          to 6π instead of 2π — the price of the second hole.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
