'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, makeView, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { beats, mckelveyPath, supporters, type Point } from '@/lib/economics/social-choice/spatial';
import { SMALL_FONT, useDragPoints } from '../shared/palette';

/**
 * McKelvey's chaos. Each voter prefers anything inside the circle through
 * the status quo centred on their ideal point. The glowing petals are the
 * win set: the policies a majority prefers to the status quo. Click inside
 * a petal to pass a new policy; click outside and it fails. Then set a
 * target anywhere and let an agenda setter march there by a chain of
 * majority votes, every step winning.
 */

const HEIGHT = 440;
const BOX = { xMin: -1.75, xMax: 1.75, yMin: -1.1, yMax: 1.1 };
const VOTERS: Point[] = [[-0.55, -0.25], [0.45, -0.35], [-0.05, 0.5], [0.4, 0.3], [-0.3, 0.15]];
const CELL = 4;
const STEP_SECONDS = 0.55;

export function WinSetChaos() {
  const [voters, setVoters] = useState<Point[]>(VOTERS);
  const [quo, setQuo] = useState<Point>([0.1, 0.0]);
  const [target, setTarget] = useState<Point>([1.4, -0.8]);
  const [history, setHistory] = useState<Point[]>([[0.1, 0.0]]);
  const [tour, setTour] = useState<Point[] | null>(null);
  const [tourStep, setTourStep] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const viewRef = useRef<PlotView | null>(null);
  const n = voters.length;

  const points = useMemo(() => [...voters, quo, target], [voters, quo, target]);
  const drag = useDragPoints({
    points,
    toScreen: (x, y) => (viewRef.current ? [viewRef.current.sx(x), viewRef.current.sy(y)] : null),
    toWorld: (px, py) => (viewRef.current ? [viewRef.current.wx(px), viewRef.current.wy(py)] : null),
    onMove: (i, x, y) => {
      const p: Point = [clamp(x, -1.55, 1.55), clamp(y, -0.95, 0.95)];
      setTour(null);
      if (i < n) setVoters((vs) => vs.map((v, k) => (k === i ? p : v)));
      else if (i === n) {
        setQuo(p);
        setHistory([p]);
      } else setTarget(p);
    },
    hit: 20,
  });

  useEffect(() => {
    if (!tour) return;
    if (tourStep >= tour.length - 1) return;
    const id = setTimeout(() => {
      const next = tour[tourStep + 1];
      setQuo(next);
      setHistory((h) => [...h, next]);
      setTourStep((s) => s + 1);
    }, STEP_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [tour, tourStep]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const view = makeView(BOX, width, height, { equal: true });
      viewRef.current = view;
      // the win set, cell by cell, brighter where more voters agree
      const cols = Math.ceil(width / CELL);
      const rows = Math.ceil(height / CELL);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const p: Point = [view.wx((c + 0.5) * CELL), view.wy((r + 0.5) * CELL)];
          const s = supporters(voters, p, quo);
          if (s > n / 2) {
            ctx.fillStyle = `rgba(129, 140, 248, ${0.28 + (0.5 * (s - Math.floor(n / 2) - 1)) / Math.max(1, n - Math.floor(n / 2) - 1)})`;
            ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
          }
        }
      // each voter's indifference circle through the status quo
      const sx = view.sx(quo[0]);
      const sy = view.sy(quo[1]);
      ctx.lineWidth = 1;
      voters.forEach(([vx, vy]) => {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
        ctx.beginPath();
        ctx.arc(view.sx(vx), view.sy(vy), Math.hypot(vx - quo[0], vy - quo[1]) * view.scaleX, 0, 2 * Math.PI);
        ctx.stroke();
      });
      // the path of passed policies
      if (history.length > 1) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        history.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.stroke();
        history.forEach(([x, y]) => {
          ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
          ctx.beginPath();
          ctx.arc(view.sx(x), view.sy(y), 2.5, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
      // voters
      voters.forEach(([vx, vy], i) => {
        ctx.save();
        ctx.shadowColor = '#f8fafc';
        ctx.shadowBlur = 8;
        ctx.fillStyle = drag.selected === i ? '#ffffff' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(view.sx(vx), view.sy(vy), 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      });
      // target star
      const tx = view.sx(target[0]);
      const ty = view.sy(target[1]);
      ctx.save();
      ctx.shadowColor = ECON.equilibrium;
      ctx.shadowBlur = 14;
      ctx.fillStyle = ECON.equilibrium;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const rr = k % 2 ? 4.5 : 11;
        ctx.lineTo(tx + rr * Math.cos(a), ty + rr * Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, 'target', tx, ty + 14, { color: ECON.equilibrium, align: 'center', font: SMALL_FONT });
      // status quo diamond
      ctx.save();
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 10);
      ctx.lineTo(sx + 10, sy);
      ctx.lineTo(sx, sy + 10);
      ctx.lineTo(sx - 10, sy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, 'status quo', sx, sy + 13, { color: '#f9a8d4', align: 'center', font: SMALL_FONT });
      drawScreenText(ctx, 'blue petals: policies a majority prefers to the status quo', 10, 10, { color: '#a5b4fc', font: SMALL_FONT });
      drawScreenText(ctx, 'click to propose · drag voters, the status quo or the target', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [voters, quo, target, history, drag.selected]
  );

  const propose = (p: Point) => {
    setTour(null);
    const s = supporters(voters, p, quo);
    if (s > n / 2) {
      setQuo(p);
      setHistory((h) => [...h, p]);
      setMessage(`Passed ${s}–${n - s}.`);
    } else setMessage(`Rejected: only ${s} of ${n} voters prefer it to the status quo.`);
  };

  const runTour = () => {
    const path = mckelveyPath(voters, quo, target);
    setHistory([quo]);
    setTour(path);
    setTourStep(0);
    setMessage(path[path.length - 1] === target ? `A chain of ${path.length - 1} majority votes reaches the target.` : 'No chain found within the step limit.');
  };

  const touring = tour !== null && tourStep < tour.length - 1;
  const quoBeaten = beats(voters, target, quo);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-crosshair touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Win set of the status quo among ${n} voters. ${message ?? ''} Number keys 1 to ${n} pick voters, ${n + 1} the status quo, ${n + 2} the target; arrow keys move.`}
        {...drag.handlers}
        onPointerDown={(e) => {
          const v = viewRef.current;
          if (!v) return;
          const [px, py] = pointerPos(e);
          const near = points.some(([x, y]) => Math.hypot(v.sx(x) - px, v.sy(y) - py) < 20);
          if (near) drag.handlers.onPointerDown(e);
          else propose([v.wx(px), v.wy(py)]);
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={history.length - 1} label="policies passed in a row" tone="amber" />
          <DemoStat value={quoBeaten ? 'yes' : 'not yet'} label="does the target beat the status quo?" tone={quoBeaten ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>
          {message ? `${message} ` : ''}
          Unless the voters are perfectly symmetric, the petals are never empty wherever the status quo sits: some majority always prefers a
          change. So majority rule has no resting point, and a chain of winning votes can lead from any policy to any other. Whoever controls
          the order of votes controls the outcome.
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={runTour} disabled={touring}>
            Walk to the target by majority votes
          </ActionButton>
          <ActionButton onClick={() => { setTour(null); setQuo([0.1, 0]); setHistory([[0.1, 0]]); setVoters(VOTERS); setTarget([1.4, -0.8]); setMessage(null); }}>
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          The walk reflects the status quo across a median line at every step: the voters on the far side of that line or on it, a majority, all prefer
          the reflection. Each step can carry the policy at most one yolk diameter farther from the centre, so a target far from the voters takes
          many votes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
