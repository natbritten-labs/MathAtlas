'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, makeView, useAnimationFrame, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { seededRandom } from '@/lib/economics/social-choice/profiles';
import { medianLines, yolk, type Point } from '@/lib/economics/social-choice/spatial';
import { SMALL_FONT, useDragPoints } from '../shared/palette';

/**
 * The median in every direction. With voters spread over two issues,
 * every direction has a median line that splits them in half. Draw them
 * all and they wrap round a small disc, the yolk: the smallest circle
 * touching every median line. Only when all the lines pass through one
 * point (Plott's symmetry condition) does a policy exist that beats every
 * other. The bright line sweeps round, splitting the voters as it goes.
 */

const HEIGHT = 420;
const BOX = { xMin: -1.6, xMax: 1.6, yMin: -1, yMax: 1 };
const PRESETS: { name: string; voters: Point[] }[] = [
  { name: 'Five voters', voters: [[-0.8, -0.3], [0.7, -0.45], [-0.15, 0.6], [0.5, 0.35], [0.05, -0.65]] },
  { name: 'Plott symmetry', voters: [[0, 0], [-0.8, -0.25], [0.8, 0.25], [-0.3, 0.7], [0.3, -0.7]] },
  { name: 'Seven voters', voters: [[-1, 0.2], [-0.4, -0.6], [0.2, 0.7], [0.9, 0.4], [0.6, -0.5], [-0.2, 0.05], [1.2, -0.1]] },
];

export function MedianLines() {
  const [voters, setVoters] = useState<Point[]>(PRESETS[0].voters);
  const viewRef = useRef<PlotView | null>(null);
  const angle = useRef(0.3);
  const seed = useRef(3);
  const lines = useMemo(() => medianLines(voters, 180), [voters]);
  const y = useMemo(() => yolk(voters), [voters]);
  const plott = y.radius < 2e-3;

  const drag = useDragPoints({
    points: voters,
    toScreen: (x, yy) => (viewRef.current ? [viewRef.current.sx(x), viewRef.current.sy(yy)] : null),
    toWorld: (px, py) => (viewRef.current ? [viewRef.current.wx(px), viewRef.current.wy(py)] : null),
    onMove: (i, x, yy) => setVoters((vs) => vs.map((v, k) => (k === i ? [clamp(x, -1.5, 1.5), clamp(yy, -0.95, 0.95)] : v))),
    hit: 22,
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const view = makeView(BOX, width, height, { equal: true });
      viewRef.current = view;
      const L = 4;
      // every median line, faint
      ctx.lineWidth = 1;
      for (const { u, c } of lines) {
        const px = u[0] * c;
        const py = u[1] * c;
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.22)';
        ctx.beginPath();
        ctx.moveTo(view.sx(px - u[1] * L), view.sy(py + u[0] * L));
        ctx.lineTo(view.sx(px + u[1] * L), view.sy(py - u[0] * L));
        ctx.stroke();
      }
      // the yolk
      ctx.save();
      ctx.shadowColor = ECON.equilibrium;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = ECON.equilibrium;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(view.sx(y.center[0]), view.sy(y.center[1]), Math.max(3, y.radius * view.scaleX), 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      // the sweeping median line
      const t = angle.current;
      const u: Point = [Math.cos(t), Math.sin(t)];
      const proj = voters.map(([vx, vy]) => vx * u[0] + vy * u[1]).sort((a, b) => a - b);
      const c = proj[proj.length >> 1];
      const above = voters.filter(([vx, vy]) => vx * u[0] + vy * u[1] > c + 1e-9).length;
      const below = voters.filter(([vx, vy]) => vx * u[0] + vy * u[1] < c - 1e-9).length;
      const ox = u[0] * c;
      const oy = u[1] * c;
      ctx.save();
      ctx.shadowColor = '#a5b4fc';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#c7d2fe';
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ctx.moveTo(view.sx(ox - u[1] * L), view.sy(oy + u[0] * L));
      ctx.lineTo(view.sx(ox + u[1] * L), view.sy(oy - u[0] * L));
      ctx.stroke();
      ctx.restore();
      // tint each side of the sweeping line
      voters.forEach(([vx, vy], i) => {
        const side = vx * u[0] + vy * u[1] - c;
        const px = view.sx(vx);
        const py = view.sy(vy);
        ctx.save();
        ctx.shadowColor = '#f8fafc';
        ctx.shadowBlur = drag.selected === i ? 16 : 8;
        ctx.fillStyle = Math.abs(side) < 1e-9 ? '#fde68a' : side > 0 ? '#c7d2fe' : '#f0abfc';
        ctx.beginPath();
        ctx.arc(px, py, drag.selected === i ? 8 : 6.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      });
      drawScreenText(ctx, `sweeping line: ${above} on one side, ${below} on the other, ${voters.length - above - below} on it`, 10, 10, { color: '#c7d2fe', font: SMALL_FONT });
      drawScreenText(ctx, plott ? 'every median line meets at one point' : 'the gold circle is the yolk', 10, 26, { color: ECON.equilibrium, font: SMALL_FONT });
      drawScreenText(ctx, 'drag the voters', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [voters, lines, y, plott, drag.selected]
  );

  useAnimationFrame((dt) => {
    angle.current = (angle.current + dt * 0.35) % (2 * Math.PI);
    redraw();
  }, true);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-grab touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${voters.length} voters on a two-issue plane with all their median lines. Yolk radius ${y.radius.toFixed(3)}. Number keys pick a voter, arrow keys move it.`}
        {...drag.handlers}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={y.radius.toFixed(3)} label="yolk radius" tone="amber" />
          <DemoStat value={plott ? 'yes' : 'no'} label="a policy that beats all others?" tone={plott ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={plott ? 'emerald' : 'indigo'}>
          {plott
            ? 'Every median line passes through the voter in the middle, because the others come in opposite pairs. That voter’s ideal point beats every alternative by majority: a two-dimensional median voter. Nudge any voter and the symmetry, and the winner, are gone.'
            : 'The median lines do not meet at a single point, so no policy is a median in every direction. Any proposal can be beaten by moving it across some median line. The yolk shows where the lines crowd together: the smaller it is, the more central politics tends to be.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setVoters(p.voters)}>
              {p.name}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              const rand = seededRandom(seed.current++ * 104729);
              const n = [5, 7, 9][Math.floor(rand() * 3)];
              setVoters(Array.from({ length: n }, () => [(rand() * 2 - 1) * 1.3, (rand() * 2 - 1) * 0.8] as Point));
            }}
          >
            Random voters
          </ActionButton>
        </div>
        <DemoNote>
          With an odd number of voters every median line passes through at least one voter. The yolk is computed from 180 directions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
