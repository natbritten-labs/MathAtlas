'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  INK,
  clear,
  drawArrow,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { formatNumber } from '@/lib/calculus/expr';
import { astroidPoints, ladderState } from '@/lib/calculus/relatedRates';
import { drawGaps, inPanel, stackPanels } from '@/components/Calculus/Differential/Derivative/panels';

/**
 * A ladder of length L leans on a wall; its foot is pulled away at a steady
 * dx/dt. Because x² + y² = L² at every instant, differentiating in time ties
 * the two speeds together: 2x·dx/dt + 2y·dy/dt = 0, so dy/dt = −(x/y)·dx/dt.
 * As the top nears the floor, y → 0 and its speed blows up. The family of
 * ladder positions also sweeps out an astroid, drawn on request.
 */

/** stop just short of the floor: x/y is then about 30 */
const END_FRACTION = 0.9995;
/** the dy/dt panel shows down to this many multiples of dx/dt */
const RATE_FLOOR = 6;

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : v > 0 ? '∞' : '−∞');

export function SlidingLadder() {
  const [L, setL] = useState(5);
  const [v, setV] = useState(0.5);
  const [x, setX] = useState(1.4);
  const [playing, setPlaying] = useState(false);
  const [envelope, setEnvelope] = useState(false);
  const xRef = useRef(x);
  xRef.current = x;

  const s = ladderState(L, x, v);
  const t = x / v; // time since the ladder stood flat against the wall
  const T = (L * END_FRACTION) / v;
  const astroid = useMemo(() => astroidPoints(L, 160), [L]);

  useAnimationFrame((dt) => {
    const next = xRef.current + v * dt;
    if (next >= L * END_FRACTION) {
      setX(L * END_FRACTION);
      setPlaying(false);
    } else setX(next);
  }, playing);

  // ------------------------------------------------------------ the scene
  const { canvasRef: sceneRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -0.9, xMax: L + 0.6, yMin: -0.5, yMax: L + 0.5 }, width, height, { equal: true, pad: 10 });
      clear(ctx, { width, height });
      const X = view.sx;
      const Y = view.sy;

      // wall and floor
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(X(-0.9), 0, X(0) - X(-0.9), Y(0));
      ctx.fillRect(0, Y(0), width, height - Y(0));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = -40; k < 80; k++) {
        // hatching on the wall and floor
        const a = k * 14;
        ctx.moveTo(X(0), a);
        ctx.lineTo(X(0) - 14, a + 14);
        ctx.moveTo(a, Y(0));
        ctx.lineTo(a - 14, Y(0) + 14);
      }
      ctx.stroke();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(0), 0);
      ctx.lineTo(X(0), Y(0));
      ctx.lineTo(width, Y(0));
      ctx.stroke();

      // the envelope: earlier ladders and the astroid they wrap
      if (envelope) {
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < 30; i++) {
          const a = (Math.PI / 2) * (i / 30);
          ctx.moveTo(X(L * Math.cos(a)), Y(0));
          ctx.lineTo(X(0), Y(L * Math.sin(a)));
        }
        ctx.stroke();
        ctx.save();
        ctx.shadowColor = INK.violet;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = INK.violet;
        ctx.lineWidth = 2;
        ctx.beginPath();
        astroid.forEach(([ax, ay], i) => (i ? ctx.lineTo(X(ax), Y(ay)) : ctx.moveTo(X(ax), Y(ay))));
        ctx.stroke();
        ctx.restore();
        drawLabel(ctx, view, 'astroid: x^(2/3) + y^(2/3) = L^(2/3)', L * 0.35, L * 0.35, { color: INK.violet, dx: 8, dy: -4 });
      }

      // the ladder: two rails and rungs
      const ux = s.x / L;
      const uy = -s.y / L; // direction from top (0, y) to foot (x, 0)
      const nx = -uy;
      const ny = ux;
      const w = 0.08;
      ctx.strokeStyle = '#d6b37a';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(X(side * nx * w), Y(s.y + side * ny * w));
        ctx.lineTo(X(s.x + side * nx * w), Y(side * ny * w));
      }
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      const rungs = Math.round(L / 0.3);
      for (let i = 1; i < rungs; i++) {
        const px = ux * L * (i / rungs);
        const py = s.y + uy * L * (i / rungs);
        ctx.moveTo(X(px - nx * w), Y(py - ny * w));
        ctx.lineTo(X(px + nx * w), Y(py + ny * w));
      }
      ctx.stroke();

      // velocity arrows, one pixel scale for both so their lengths compare honestly
      const pxPerUnit = 70 / Math.max(v, 1e-9) / 2;
      const footLen = v * pxPerUnit;
      const topSpeed = Math.abs(s.dydt);
      const topLen = Math.min(topSpeed * pxPerUnit, view.sy(0) - view.sy(s.y) + 60, 180);
      drawArrow(ctx, view, s.x, 0.25, s.x + footLen / view.scaleX, 0.25, { color: INK.f, width: 2.5 });
      drawLabel(ctx, view, `dx/dt = ${fmt(v, 2)} m/s`, s.x, 0.25, { color: INK.f, dy: -8 });
      if (s.y > 0) {
        drawArrow(ctx, view, -0.35, s.y, -0.35, s.y - topLen / view.scaleY, { color: INK.df, width: 2.5 });
        drawLabel(ctx, view, `dy/dt = ${fmt(s.dydt, 3)} m/s`, -0.35, s.y, { color: INK.df, dx: 10, dy: -6 });
      }
      drawPoint(ctx, view, s.x, 0, { color: INK.f, r: 5 });
      drawPoint(ctx, view, 0, s.y, { color: INK.df, r: 5 });

      // the right triangle’s legs
      drawSegment(ctx, view, 0, 0.0, s.x, 0.0, { color: 'rgba(56, 189, 248, 0.5)', width: 1, dash: [4, 4] });
      drawLabel(ctx, view, `x = ${fmt(s.x, 2)}`, s.x / 2, 0, { align: 'center', baseline: 'top', dy: 8, color: INK.f });
      drawLabel(ctx, view, `y = ${fmt(s.y, 2)}`, 0, s.y / 2, { dx: 8, color: INK.df });
      drawScreenText(ctx, `L = ${fmt(L, 2)} m`, width - 10, 8, { align: 'right', color: INK.text });
    },
    [L, v, s.x, s.y, s.dydt, envelope, astroid]
  );

  // ------------------------------------------------------------ the graphs
  const { canvasRef: plotRef } = useCanvas(
    (ctx, width, height) => {
      const top = { xMin: 0, xMax: T * 1.02, yMin: -0.05 * L, yMax: L * 1.08 };
      const bottom = { xMin: 0, xMax: T * 1.02, yMin: -RATE_FLOOR * v, yMax: 0.6 * v };
      const panels = stackPanels([top, bottom], [1, 1], width, height, 10);
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);
      const y = (tt: number) => Math.sqrt(Math.max(0, L * L - (v * tt) ** 2));
      const dy = (tt: number) => {
        const yy = y(tt);
        return yy > 0 ? (-(v * tt) / yy) * v : NaN;
      };

      inPanel(ctx, panels[0], () => {
        const pv = panels[0].view;
        clear(ctx, pv);
        drawAxes(ctx, pv, { xLabel: 't (s)', yLabel: 'height y (m)' });
        drawFunction(ctx, pv, y, { color: 'rgba(56, 189, 248, 0.3)', width: 1.5, to: T });
        drawFunction(ctx, pv, y, { color: INK.f, width: 2.5, to: t });
        drawPoint(ctx, pv, t, s.y, { color: INK.f, r: 5 });
        drawScreenText(ctx, 'y(t) = √(L² − x(t)²)', 10, 8, { color: INK.f });
      });

      inPanel(ctx, panels[1], () => {
        const pv = panels[1].view;
        clear(ctx, pv);
        drawAxes(ctx, pv, { xLabel: 't (s)', yLabel: 'dy/dt (m/s)' });
        drawFunction(ctx, pv, dy, { color: 'rgba(244, 114, 182, 0.3)', width: 1.5, to: T });
        drawFunction(ctx, pv, dy, { color: INK.df, width: 2.5, to: t });
        drawSegment(ctx, pv, 0, -v, pv.xMax, -v, { color: 'rgba(56, 189, 248, 0.45)', width: 1, dash: [4, 4] });
        drawLabel(ctx, pv, 'speed of the foot', 0, -v, { color: INK.f, dx: 6, dy: -4, font: '11px ui-sans-serif, system-ui, sans-serif' });
        if (s.dydt >= pv.yMin) drawPoint(ctx, pv, t, s.dydt, { color: INK.df, r: 5 });
        else {
          // off the bottom of the panel: point down to it
          drawArrow(ctx, pv, t, pv.yMin + 0.9 * v, t, pv.yMin, { color: INK.df, width: 2 });
          drawLabel(ctx, pv, `${fmt(s.dydt, 3)} ↓`, t, pv.yMin + v, { color: INK.df, align: 'right', dx: -6 });
        }
        drawScreenText(ctx, 'dy/dt = −(x/y)·dx/dt', 10, 8, { color: INK.df });
      });
    },
    [L, v, T, t, s.y, s.dydt]
  );

  const ratio = s.y > 0 ? s.x / s.y : Infinity;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={sceneRef}
          className="block h-[360px] w-full md:h-[420px]"
          role="img"
          aria-label={`A ladder of length ${fmt(L, 2)} m with its foot ${fmt(s.x, 2)} m from the wall and its top ${fmt(s.y, 2)} m up, sliding down at ${fmt(-s.dydt, 3)} m/s`}
        />
        <canvas
          ref={plotRef}
          className="block h-[360px] w-full border-t border-white/10 md:h-[420px] md:border-l md:border-t-0"
          role="img"
          aria-label="Graphs of the height of the ladder’s top and its vertical velocity against time"
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider
            label="foot distance x (m)"
            value={x}
            min={0}
            max={L * END_FRACTION}
            step={L / 2000}
            onValueChange={(val) => {
              setPlaying(false);
              setX(val);
            }}
            displayValue={fmt(x, 3)}
          />
          <LabeledSlider
            label="ladder length L (m)"
            value={L}
            min={2}
            max={8}
            step={0.1}
            onValueChange={(val) => {
              setX(Math.min((x / L) * val, val * END_FRACTION));
              setL(val);
            }}
            displayValue={fmt(L, 2)}
          />
          <LabeledSlider
            label="pull speed dx/dt (m/s)"
            value={v}
            min={0.1}
            max={1.5}
            step={0.05}
            onValueChange={setV}
            displayValue={fmt(v, 2)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(s.y, 3)} m`} label="height of the top, y" tone="cyan" />
          <DemoStat value={fmt(ratio, 3)} label="x / y" />
          <DemoStat value={`${fmt(s.dydt, 3)} m/s`} label="dy/dt" tone="rose" alarming={ratio > 10} />
          <DemoStat value={`${fmt(s.d2ydt2, 3)} m/s²`} label="d²y/dt²" tone="amber" />
        </div>
        <DemoCallout>
          <p>
            x² + y² = L² at every instant, so 2x·dx/dt + 2y·dy/dt = 0 and{' '}
            <span className="font-mono">
              dy/dt = −(x/y)·dx/dt = −({fmt(s.x, 3)}/{fmt(s.y, 3)})·{fmt(v, 2)} = <strong>{fmt(s.dydt, 4)} m/s</strong>
            </span>
            .{' '}
            {ratio < 1
              ? 'The top is moving more slowly than the foot.'
              : ratio < 5
                ? 'Now the top is moving faster than the foot, and the gap is widening.'
                : 'As y shrinks towards 0 the ratio x/y has no bound: the top’s speed blows up.'}
          </p>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (x >= L * END_FRACTION * 0.999) setX(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Pull the foot'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setX(0);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={envelope} onPressedChange={setEnvelope} tone="violet">
            Show the envelope
          </ToggleButton>
        </div>
        <DemoNote>
          This is the textbook model: the top stays on the wall and x² + y² = L² holds all the way down. A real ladder
          does not behave like this. Long before the top’s speed becomes enormous, it loses contact with the wall and the
          ladder falls; for a uniform ladder sliding freely on frictionless surfaces from rest, the top leaves the wall
          once it has dropped to two-thirds of its starting height.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
