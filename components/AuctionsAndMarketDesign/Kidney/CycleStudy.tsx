'use client';

import { useEffect, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { FONT, TINY, panel } from '@/components/EmergentEconomies/shared/sim';
import { STUDY_CONFIGS, studyAtSize } from '@/lib/auctions-and-market-design/kidney';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';

/**
 * Many random pools of each size, each solved exactly three times: with
 * pairwise swaps only, with cycles of up to three, and with cycles of three
 * plus a chain started by one altruistic donor.
 */

const SIZES = [4, 6, 8, 10, 12, 14, 16, 18];
const COLORS = ['#38bdf8', '#a78bfa', INK.good];
const HEIGHT = 320;

export function CycleStudy() {
  const [pools, setPools] = useState(30);
  const [seed, setSeed] = useState(1);
  const [rows, setRows] = useState<number[][]>([]);

  // solve one pool size per tick so the chart fills in without freezing the page
  useEffect(() => {
    setRows([]);
    const rand = mulberry32(seed * 1009 + pools);
    let k = 0;
    let timer = 0;
    const tick = () => {
      const r = studyAtSize(rand, SIZES[k], pools);
      setRows((old) => [...old, r]);
      k++;
      if (k < SIZES.length) timer = window.setTimeout(tick, 16);
    };
    timer = window.setTimeout(tick, 30);
    return () => window.clearTimeout(timer);
  }, [pools, seed]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // round joins keep the text halo from growing spikes on small digits
      ctx.lineJoin = 'round';
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Share of patients transplanted', { padLeft: 38, padBottom: 30 });
      const sx = (i: number) => b.x + (i / (SIZES.length - 1)) * b.w;
      const sy = (v: number) => b.y + b.h - v * b.h;
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(b.x, sy(t));
        ctx.lineTo(b.x + b.w, sy(t));
        ctx.stroke();
        drawScreenText(ctx, `${t * 100}%`, b.x - 4, sy(t), { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      SIZES.forEach((n, i) => drawScreenText(ctx, String(n), sx(i), b.y + b.h + 4, { color: INK.muted, align: 'center', font: TINY }));
      drawScreenText(ctx, 'pairs in the pool', b.x + b.w / 2, b.y + b.h + 16, { color: INK.muted, align: 'center', font: TINY });
      STUDY_CONFIGS.forEach((_, c) => {
        ctx.strokeStyle = COLORS[c];
        ctx.fillStyle = COLORS[c];
        ctx.lineWidth = 2;
        ctx.beginPath();
        rows.forEach((r, i) => (i === 0 ? ctx.moveTo(sx(i), sy(r[c])) : ctx.lineTo(sx(i), sy(r[c]))));
        ctx.stroke();
        rows.forEach((r, i) => {
          ctx.beginPath();
          ctx.arc(sx(i), sy(r[c]), 3, 0, Math.PI * 2);
          ctx.fill();
        });
      });
      // legend, stacked at the top left of the plot, clear of the 100% gridline
      STUDY_CONFIGS.forEach((cfg, c) => {
        ctx.fillStyle = COLORS[c];
        ctx.fillRect(b.x + 8, b.y + 12 + c * 15, 10, 10);
        drawScreenText(ctx, cfg.label, b.x + 22, b.y + 11 + c * 15, { color: INK.text, font: FONT });
      });
    },
    [rows]
  );

  const last = rows.at(-1);
  const done = rows.length === SIZES.length;
  const pct = (v: number | undefined) => (v === undefined ? '—' : `${Math.round(v * 100)}%`);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label="Share of patients transplanted against pool size for three exchange designs" />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          {STUDY_CONFIGS.map((c, k) => (
            <DemoStat key={c.label} value={pct(last?.[k])} label={`${c.label}, ${SIZES[rows.length - 1] ?? '—'} pairs`} />
          ))}
        </div>
        <DemoCallout>
          {!done || !last ? (
            <>Solving {pools} pools of each size exactly… {rows.length} of {SIZES.length} sizes done.</>
          ) : (
            <>
              With 18 pairs, pairwise swaps alone transplant {pct(last[0])} of patients. Allowing three-way cycles raises that to{' '}
              {pct(last[1])}, and one altruistic donor’s chain to {pct(last[2])}. Bigger pools help every design, because each
              patient has more chances of a compatible donor: the case for national exchanges rather than one per hospital.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-48 flex-1" label="Random pools solved at each size" value={pools} min={5} max={60} step={5} onValueChange={setPools} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw new pools</ActionButton>
        </div>
        <DemoNote>
          Each pool is solved three times on the same patients, so the designs are compared fairly. The chain design adds one
          altruist and allows chains of up to four pairs. Small pools vary a lot from draw to draw; more pools smooth the curves.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
