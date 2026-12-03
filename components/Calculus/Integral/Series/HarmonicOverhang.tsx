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
  drawAxes,
  drawFunction,
  drawScreenText,
  drawSegment,
  makeView,
  ramp,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { blocksToExceed, harmonic, towerCentres, towerEdges } from '@/lib/calculus/series';
import { MathText } from '@/components/shared/MathText';

/**
 * The harmonic tower. N identical blocks of length 1 are stacked at the edge
 * of a table so that the k-th block from the top overhangs the one beneath it
 * by 1/(2k). Then the top k blocks always have their centre of mass exactly
 * over the edge of block k + 1, so the tower just balances, and the total
 * overhang is (1 + 1/2 + … + 1/N)/2 = H_N/2. The harmonic series diverges,
 * so with enough blocks the top block can sit any distance beyond the table.
 * Beside it, the integral test: rectangles of height 1/k stand above the
 * curve 1/x, so H_N > ln(N + 1).
 */

const HEIGHT = 420;
const MAX_N = 50;

export function HarmonicOverhang() {
  const [n, setN] = useState(8);
  const [showBalance, setShowBalance] = useState(true);
  const [playing, setPlaying] = useState(false);
  const acc = useRef(0);

  const edges = useMemo(() => towerEdges(n), [n]);
  const centres = useMemo(() => towerCentres(edges), [edges]);
  const H = harmonic(n);
  const overhang = H / 2;
  const thresholds = useMemo(() => [1, 2, 3].map((d) => blocksToExceed(d)), []);

  useAnimationFrame((dt) => {
    acc.current += dt;
    const wait = n < 10 ? 0.55 : 0.18;
    if (acc.current < wait) return;
    acc.current = 0;
    setN((v) => {
      if (v >= MAX_N - 1) setPlaying(false);
      return Math.min(MAX_N, v + 1);
    });
  }, playing);

  const tower = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const right = Math.max(2.6, overhang + 0.45);
      const view = makeView({ xMin: -1.9, xMax: right, yMin: -Math.max(1.2, n * 0.12), yMax: n * 1.1 + 1.4 }, width, height);
      // reference lines at whole block-lengths past the table
      for (let d = 1; d <= Math.floor(right); d++) {
        drawSegment(ctx, view, d, view.yMin, d, view.yMax, { color: INK.grid, width: 1, dash: [4, 5] });
        drawScreenText(ctx, `${d}`, view.sx(d), height - 16, { align: 'center', color: INK.muted, font: '10px ui-sans-serif, system-ui, sans-serif' });
      }
      // table
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.fillRect(0, view.sy(0), view.sx(0), height - view.sy(0));
      drawSegment(ctx, view, 0, 0, 0, view.yMin, { color: INK.axis, width: 1.5 });
      drawSegment(ctx, view, view.xMin, 0, 0, 0, { color: INK.axis, width: 1.5 });
      // blocks, top (index 0) to bottom
      const bh = view.scaleY;
      for (let i = 0; i < n; i++) {
        const e = edges[i];
        const y = n - 1 - i;
        const [r, g, b] = ramp(0.25 + (0.7 * i) / MAX_N);
        const px = view.sx(e - 1);
        const py = view.sy(y + 1);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.85)`;
        ctx.fillRect(px, py + 0.5, view.scaleX - 0.5, Math.max(1, bh - 1));
        if (bh > 9) {
          ctx.strokeStyle = 'rgba(10, 10, 26, 0.6)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 1, view.scaleX - 1.5, bh - 2);
        }
      }
      // balance checks: the top k blocks balance on the edge of block k + 1 (or the table)
      if (showBalance) {
        for (let k = 1; k <= n; k++) {
          const cx = centres[k - 1];
          const yContact = n - k; // the bottom of block k from the top
          const px = view.sx(cx);
          const py = view.sy(yContact);
          ctx.fillStyle = INK.highlight;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - 4, py + 6);
          ctx.lineTo(px + 4, py + 6);
          ctx.closePath();
          ctx.fill();
          if (k === n || n <= 12) {
            drawSegment(ctx, view, cx, yContact, cx, Math.min(n, yContact + k), { color: 'rgba(253, 230, 138, 0.35)', width: 1, dash: [2, 3] });
          }
        }
      }
      // the overhang
      const topY = Math.max(30, view.sy(n) - 10);
      ctx.strokeStyle = INK.good;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(view.sx(0), topY);
      ctx.lineTo(view.sx(overhang), topY);
      ctx.stroke();
      drawScreenText(ctx, `overhang ${overhang.toFixed(3)}`, view.sx(overhang), topY - 16, { align: 'right', color: INK.good });
      drawScreenText(ctx, `${n} block${n === 1 ? '' : 's'}`, 10, 8, { color: INK.text });
      if (showBalance) drawScreenText(ctx, '▲ centre of mass of the blocks above', 10, 26, { color: INK.highlight, font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [n, edges, centres, overhang, showBalance]
  );

  const integral = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height }, INK.panel);
      const view = makeView({ xMin: 0.3, xMax: n + 1.6, yMin: -0.08, yMax: 1.18 }, width, height);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      // the area under 1/x from 1 to N + 1
      ctx.fillStyle = INK.area;
      ctx.beginPath();
      ctx.moveTo(view.sx(1), view.sy(0));
      for (let i = 0; i <= 200; i++) {
        const x = 1 + (n * i) / 200;
        ctx.lineTo(view.sx(x), view.sy(1 / x));
      }
      ctx.lineTo(view.sx(n + 1), view.sy(0));
      ctx.closePath();
      ctx.fill();
      // the rectangles: height 1/k on [k, k + 1]
      for (let k = 1; k <= n; k++) {
        const x0 = view.sx(k);
        const x1 = view.sx(k + 1);
        const y = view.sy(1 / k);
        ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
        ctx.fillRect(x0, y, x1 - x0, view.sy(0) - y);
        ctx.strokeStyle = INK.df;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 0.5, y + 0.5, x1 - x0 - 1, view.sy(0) - y - 1);
      }
      drawFunction(ctx, view, (x) => 1 / x, { from: 0.85, color: INK.f, width: 2.25 });
      drawScreenText(ctx, `rectangles: H_${n} = ${H.toFixed(4)}`, width - 10, 10, { align: 'right', color: INK.df });
      drawScreenText(ctx, `under 1/x: ln(${n + 1}) = ${Math.log(n + 1).toFixed(4)}`, width - 10, 28, { align: 'right', color: INK.areaStrong });
      drawScreenText(ctx, 'pink tips above the curve: H_N − ln(N + 1)', width - 10, 46, { align: 'right', color: INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [n, H]
  );

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={tower.canvasRef}
          role="img"
          aria-label={`A tower of ${n} blocks leaning over a table edge by ${overhang.toFixed(3)} block lengths`}
          className="block w-full"
          style={{ height: HEIGHT }}
        />
        <canvas
          ref={integral.canvasRef}
          role="img"
          aria-label={`The rectangles 1, 1/2, up to 1/${n} standing above the curve 1/x, so their total exceeds ln of ${n + 1}`}
          className="block h-64 w-full border-t md:h-[420px] md:border-l md:border-t-0"
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={overhang.toFixed(4)} label={<MathText>{'overhang H_N/2, in block lengths'}</MathText>} />
          <DemoStat value={(Math.log(n + 1) / 2).toFixed(4)} label="lower bound ln(N + 1)/2" />
          <DemoStat value={`${(1 / (2 * n)).toFixed(4)}`} label="the bottom block’s overhang, 1/(2N)" />
          <DemoStat value={thresholds.join(', ')} label="blocks to pass 1, 2, 3 lengths" tone="amber" />
        </div>
        <DemoCallout>
          {overhang > 1
            ? `The top block is ${overhang.toFixed(2)} block lengths past the table: no part of it is above the table at all. `
            : `The top block reaches ${overhang.toFixed(2)} of a block length past the table. `}
          Each new block goes underneath and pushes the whole tower out by 1/(2N). Those pushes shrink, but they
          form half the harmonic series, which diverges, so the overhang passes every bound. Slowly: {thresholds[2]} blocks
          for 3 lengths, and about 2.7 × 10⁸ for 10.
        </DemoCallout>
        <LabeledSlider
          label="Blocks N"
          value={n}
          min={1}
          max={MAX_N}
          onValueChange={(v) => {
            setPlaying(false);
            setN(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (playing) {
                setPlaying(false);
                return;
              }
              acc.current = 0;
              setN(1);
              setPlaying(true);
            }}
          >
            {playing ? 'Pause' : 'Build from one block'}
          </ActionButton>
          <ToggleButton pressed={showBalance} onPressedChange={setShowBalance} tone="amber">
            Balance points
          </ToggleButton>
        </div>
        <DemoNote>
          The blocks are idealised: rigid, identical, uniform, one per level, and each balance point lies exactly on the
          edge below, so this is the limit of what stays up. Blocks are drawn squashed vertically so that 50 of them fit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
