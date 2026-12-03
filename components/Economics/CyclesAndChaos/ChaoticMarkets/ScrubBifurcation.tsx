'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import {
  COBWEB_DEFAULTS,
  LAMBDA_RANGE,
  attractor,
  bifurcation,
  detectPeriod,
  lyapunov,
  nextExpectation,
} from '@/lib/economics/cycles-and-chaos/chaotic-cobweb';
import { FUCHSIA, withAlpha } from '../shared/colors';
import { useMounted } from '../shared/useMounted';

/**
 * The whole route to chaos on one canvas. Left: the bifurcation diagram,
 * every expected price the market visits in the long run, for each supply
 * steepness λ; beneath it the Lyapunov exponent, rose where nearby markets
 * diverge. Drag the cursor across it. Right: the cobweb for the chosen λ on
 * the expectations map itself, next year's expected price against this
 * year's, the staircase climbing out from the start and settling onto
 * whatever the market does in the long run.
 */

const COLUMNS = 520;
const E_RANGE: [number, number] = [2.2, 4.3];
const PRESETS = [
  { lambda: 1.5, label: 'Steady' },
  { lambda: 3, label: 'Period 2' },
  { lambda: 4.6, label: 'Period 4' },
  { lambda: 5.25, label: 'Period 8' },
  { lambda: 8.4, label: 'Period-3 window' },
  { lambda: 12, label: 'Chaos' },
];
const STAIRS = 70;

export function ScrubBifurcation() {
  const [lambda, setLambda] = useState(5.25);
  const data = useMemo(() => bifurcation(COLUMNS, LAMBDA_RANGE, COBWEB_DEFAULTS, 160), []);
  const cache = useRef<{ key: string; image: HTMLCanvasElement } | null>(null);
  const diagram = useRef<Box>({ x: 0, y: 0, w: 1, h: 1 });
  const dragging = useRef(false);
  const stairsRef = useRef(STAIRS);
  const [drawing, setDrawing] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const mounted = useMounted();
  const show = (text: string) => (mounted ? text : '…');
  const params = { ...COBWEB_DEFAULTS, lambda };
  const lyap = useMemo(() => lyapunov({ ...COBWEB_DEFAULTS, lambda }), [lambda]);
  const period = useMemo(() => detectPeriod(attractor({ ...COBWEB_DEFAULTS, lambda }, 2000, 400), 64, 1e-7), [lambda]);

  function choose(l: number) {
    setLambda(Math.round(clamp(l, LAMBDA_RANGE[0], LAMBDA_RANGE[1]) * 100) / 100);
    stairsRef.current = 0;
    setDrawing(true);
  }

  useAnimationFrame((dt) => {
    stairsRef.current = Math.min(STAIRS, stairsRef.current + dt * 28);
    if (stairsRef.current >= STAIRS) setDrawing(false);
    redraw();
  }, drawing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 640;
      const leftBox: Box = narrow ? { x: 8, y: 8, w: width - 16, h: height * 0.55 } : { x: 8, y: 8, w: width * 0.58, h: height - 16 };
      const rightBox: Box = narrow ? { x: 8, y: height * 0.55 + 16, w: width - 16, h: height * 0.45 - 24 } : { x: width * 0.58 + 16, y: 8, w: width * 0.42 - 24, h: height - 16 };
      // bifurcation diagram with a Lyapunov strip below
      const b = panel(ctx, leftBox, 'Long-run expected prices for each steepness λ', { padLeft: 32, padBottom: 22 });
      const stripH = Math.min(46, b.h * 0.2);
      const d: Box = { x: b.x, y: b.y, w: b.w, h: b.h - stripH - 8 };
      diagram.current = { x: d.x, y: d.y, w: d.w, h: b.h };
      const key = `${Math.round(d.w)}x${Math.round(d.h)}`;
      if (!cache.current || cache.current.key !== key) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const img = document.createElement('canvas');
        img.width = Math.max(1, Math.round(d.w * dpr));
        img.height = Math.max(1, Math.round(d.h * dpr));
        const c2 = img.getContext('2d');
        if (c2) {
          c2.scale(dpr, dpr);
          c2.fillStyle = withAlpha(FUCHSIA, 0.22);
          for (let i = 0; i < COLUMNS; i++) {
            const x = (i / (COLUMNS - 1)) * d.w;
            for (let k = 0; k < data.keep; k++) {
              const e = data.expected[i * data.keep + k];
              const y = d.h - ((e - E_RANGE[0]) / (E_RANGE[1] - E_RANGE[0])) * d.h;
              c2.fillRect(x, y, 1.2, 1.2);
            }
          }
        }
        cache.current = { key, image: img };
      }
      ctx.drawImage(cache.current.image, d.x, d.y, d.w, d.h);
      for (const e of [2.5, 3, 3.5, 4]) drawScreenText(ctx, e.toFixed(1), d.x - 4, d.y + d.h - ((e - E_RANGE[0]) / (E_RANGE[1] - E_RANGE[0])) * d.h, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      const lx = (l: number) => d.x + ((l - LAMBDA_RANGE[0]) / (LAMBDA_RANGE[1] - LAMBDA_RANGE[0])) * d.w;
      // Lyapunov strip
      const sTop = d.y + d.h + 8;
      const mid = sTop + stripH / 2;
      const lyMax = 1;
      for (let i = 0; i < COLUMNS; i++) {
        const v = clamp(data.lyapunov[i], -lyMax, lyMax);
        const x = d.x + (i / (COLUMNS - 1)) * d.w;
        const h = (v / lyMax) * (stripH / 2);
        ctx.fillStyle = v > 0 ? 'rgba(244, 63, 94, 0.85)' : 'rgba(52, 211, 153, 0.55)';
        ctx.fillRect(x, mid - Math.max(0, h), d.w / COLUMNS + 0.5, Math.abs(h));
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
      ctx.beginPath();
      ctx.moveTo(d.x, Math.round(mid) + 0.5);
      ctx.lineTo(d.x + d.w, Math.round(mid) + 0.5);
      ctx.stroke();
      drawScreenText(ctx, 'Lyapunov', d.x - 4, mid, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, '+ chaos', d.x + 4, sTop, { color: 'rgba(244, 63, 94, 0.9)', font: TINY });
      for (let l = 2; l <= LAMBDA_RANGE[1]; l += 2) drawScreenText(ctx, String(l), lx(l), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'supply steepness λ →', b.x + b.w, b.y + b.h + 12, { color: ECON.muted, align: 'right', font: TINY });
      // cursor
      const cx = lx(lambda);
      ctx.save();
      ctx.shadowColor = '#f8fafc';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, d.y);
      ctx.lineTo(cx, sTop + stripH);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(cx - 6, d.y - 1);
      ctx.lineTo(cx + 6, d.y - 1);
      ctx.lineTo(cx, d.y + 7);
      ctx.fill();
      // cobweb on the map
      const r = panel(ctx, rightBox, `Cobweb on the map at λ = ${lambda.toFixed(2)}`, { padLeft: 32, padBottom: 22 });
      const side = Math.min(r.w, r.h);
      const m: Box = { x: r.x + (r.w - side) / 2, y: r.y + (r.h - side) / 2, w: side, h: side };
      const mx = (e: number) => m.x + ((e - E_RANGE[0]) / (E_RANGE[1] - E_RANGE[0])) * m.w;
      const my = (e: number) => m.y + m.h - ((e - E_RANGE[0]) / (E_RANGE[1] - E_RANGE[0])) * m.h;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.strokeRect(m.x + 0.5, m.y + 0.5, m.w, m.h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(m.x, m.y, m.w, m.h);
      ctx.clip();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mx(E_RANGE[0]), my(E_RANGE[0]));
      ctx.lineTo(mx(E_RANGE[1]), my(E_RANGE[1]));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = ECON.supply;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 400; i++) {
        const e = E_RANGE[0] + (i / 400) * (E_RANGE[1] - E_RANGE[0]);
        const f = nextExpectation(e, params);
        if (i) ctx.lineTo(mx(e), my(f));
        else ctx.moveTo(mx(e), my(f));
      }
      ctx.stroke();
      // the staircase: up to the curve, across to the diagonal
      const n = Math.floor(stairsRef.current);
      let e = 3.6;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mx(e), my(E_RANGE[0]));
      for (let k = 0; k < n; k++) {
        const f = nextExpectation(e, params);
        ctx.lineTo(mx(e), my(f));
        ctx.lineTo(mx(f), my(f));
        e = f;
      }
      ctx.strokeStyle = withAlpha(FUCHSIA, 0.85);
      ctx.stroke();
      ctx.restore();
      for (const v of [2.5, 3.5]) {
        drawScreenText(ctx, v.toFixed(1), mx(v), m.y + m.h + 3, { color: ECON.muted, align: 'center', font: TINY });
        drawScreenText(ctx, v.toFixed(1), m.x - 4, my(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      drawScreenText(ctx, 'expected price this year →', m.x + m.w, m.y + m.h + 12, { color: ECON.muted, align: 'right', font: TINY });
      drawScreenText(ctx, '↑ next year', m.x + 4, m.y + 3, { color: ECON.muted, font: TINY });
    },
    [lambda, data]
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const d = diagram.current;
    choose(LAMBDA_RANGE[0] + ((px - d.x) / d.w) * (LAMBDA_RANGE[1] - LAMBDA_RANGE[0]));
  };
  const inDiagram = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const d = diagram.current;
    return px >= d.x - 8 && px <= d.x + d.w + 8 && py >= d.y - 12 && py <= d.y + d.h + 8;
  };

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          className="block h-[620px] w-full touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[640px]:h-[380px]"
          role="img"
          aria-label={`Bifurcation diagram of the cobweb market with the cursor at λ ${lambda.toFixed(2)}: ${period === 1 ? 'a steady price' : period ? `a cycle of period ${period}` : 'chaos'}, Lyapunov exponent ${show(lyap.toFixed(2))}. Left and right arrow keys move the cursor.`}
          onPointerDown={(e) => {
            if (!inDiagram(e)) return;
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && setFromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 0.01 : 0.05;
            const dl = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
            if (!dl) return;
            e.preventDefault();
            choose(lambda + dl);
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={lambda.toFixed(2)} label="supply steepness λ" />
          <DemoStat value={show(period === 1 ? 'steady' : period ? `period ${period}` : 'chaos')} label="long-run behaviour" tone="fuchsia" />
          <DemoStat value={show(lyap.toFixed(3))} label="Lyapunov exponent" alarming={lyap > 0.005} />
        </div>
        <DemoCallout>
          {period === 1
            ? 'One branch: the staircase spirals into the point where the curve meets the diagonal, the steady price.'
            : period === 0
              ? 'The branches have dissolved into a cloud. The staircase never closes and the Lyapunov exponent is positive: tiny differences in expectations grow exponentially.'
              : period === 3
                ? 'A window of order inside the chaos: a stable three-year cycle. By the Li–Yorke theorem, period 3 means cycles of every other length exist too, just unstable and unseen.'
                : `The staircase closes into a box that it goes round every ${period} years. Each split of the branches doubles the period, and the splits come faster and faster.`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => choose(p.lambda)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Drag across the diagram, or focus it and use the arrow keys (Shift for finer steps). Each column shows 160 years after
          a 500-year settling-in period. Green bars are negative Lyapunov exponents, where nearby expectations converge; rose
          bars are positive.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
