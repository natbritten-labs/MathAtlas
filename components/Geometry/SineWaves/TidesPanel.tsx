'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { M2_PERIOD, S2_PERIOD, beatPeriod, measureSpringNeap, springNeapRatio, tideEnvelope, tideHeight } from '@/lib/geometry/waves';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * The tide as the sum of two waves: the principal lunar tide M2 (period
 * 12.42 hours) and the principal solar tide S2 (12 hours). They drift in and
 * out of step every 1 / (1/12 − 1/12.42) hours, about 14.8 days: spring tides
 * when they add, neap tides when they cancel.
 */

const DAYS = 30;
const Y_MAX = 3.6;
/** Hours shown in the close-up. */
const CLOSE = 48;
const SAMPLES = DAYS * 24 * 10;

const metres = (v: number) => `${fixed(v, 2)} m`;

export function TidesPanel() {
  const [a1, setA1] = useState(1.2);
  const [a2, setA2] = useState(0.5);
  const [start, setStart] = useState(0);
  const dragging = useRef(false);

  const beat = beatPeriod(M2_PERIOD, S2_PERIOD) as number;
  const ratio = springNeapRatio(a1, a2);
  const measured = useMemo(() => measureSpringNeap(a1, a2, DAYS), [a1, a2]);
  const both = a1 > 0 && a2 > 0;

  const split = (height: number) => Math.round(height * 0.56);
  const topPlot = (width: number, height: number) =>
    makePlot(width, split(height), [0, DAYS], [-Y_MAX, Y_MAX], { left: 44, right: 24, top: 22, bottom: 26 });

  const ref = useCanvas(
    (ctx, width, height) => {
      const top = topPlot(width, height);
      drawAxes(ctx, top, width < 460 ? [0, 10, 20, 30] : [0, 5, 10, 15, 20, 25, 30], [-3, 0, 3], {
        fmtX: (v) => `day ${v}`,
        fmtY: (v) => (v < 0 ? `−${-v} m` : `${v} m`),
      });
      // The close-up window.
      ctx.save();
      ctx.fillStyle = 'rgba(96, 165, 250, 0.14)';
      ctx.fillRect(top.x(start), top.top, top.x(start + CLOSE / 24) - top.x(start), top.height);
      ctx.restore();
      const pts: [number, number][] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const t = (i * DAYS * 24) / SAMPLES;
        pts.push([t / 24, tideHeight(t, a1, a2)]);
      }
      drawCurve(ctx, top, pts, INK.measured, 1);
      if (both) {
        const env: [number, number][] = [];
        for (let i = 0; i <= 600; i++) {
          const t = (i * DAYS * 24) / 600;
          env.push([t / 24, tideEnvelope(t, a1, a2)]);
        }
        drawCurve(ctx, top, env, INK.exact, 2, [6, 4]);
        drawCurve(ctx, top, env.map(([x, y]) => [x, -y]), INK.exact, 2, [6, 4]);
        // Spring and neap tides.
        for (let k = 0; (k * beat) / 2 <= DAYS * 24; k++) {
          const x = top.x((k * beat) / 2 / 24);
          label(ctx, k % 2 === 0 ? 'spring' : 'neap', x, top.top - 10, k % 2 === 0 ? INK.exact : INK.muted, k === 0 ? 'left' : 'center');
        }
      }

      // The close-up: the two waves and their sum, hour by hour.
      ctx.save();
      ctx.translate(0, split(height));
      const low = makePlot(width, height - split(height), [0, CLOSE], [-Y_MAX, Y_MAX], { left: 44, right: 12, top: 14, bottom: 28 });
      const t0 = start * 24;
      drawAxes(ctx, low, [0, 12, 24, 36, 48], [-3, 0, 3], {
        fmtX: (v) => `${v} h`,
        fmtY: (v) => (v < 0 ? `−${-v} m` : `${v} m`),
      });
      const wave = (f: (t: number) => number): [number, number][] =>
        Array.from({ length: 481 }, (_, i) => {
          const h = (i * CLOSE) / 480;
          return [h, f(t0 + h)];
        });
      drawCurve(ctx, low, wave((t) => a1 * Math.cos((2 * Math.PI * t) / M2_PERIOD)), INK.cosine, 1.5);
      drawCurve(ctx, low, wave((t) => a2 * Math.cos((2 * Math.PI * t) / S2_PERIOD)), INK.tangent, 1.5);
      drawCurve(ctx, low, wave((t) => tideHeight(t, a1, a2)), INK.measured, 2.75);
      label(ctx, `from day ${fixed(start, 1)}`, low.left + 6, low.top + 10, INK.dim);
      ctx.restore();
    },
    [a1, a2, start, both, beat],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const h = e.currentTarget.clientHeight;
    if (py > split(h) && !dragging.current) return false;
    const plot = topPlot(e.currentTarget.clientWidth, h);
    setStart(clamp(Math.round((plot.xInv(px) - 1) * 4) / 4, 0, DAYS - CLOSE / 24));
    return true;
  };

  const phase = (((start * 24) % beat) + beat) % beat / beat;
  const where = phase < 0.15 || phase > 0.85 ? 'spring' : phase > 0.35 && phase < 0.65 ? 'neap' : 'between';

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          tabIndex={0}
          onPointerDown={(e) => {
            if (pick(e)) {
              dragging.current = true;
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }
          }}
          onPointerMove={(e) => dragging.current && pick(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 0.25 : e.key === 'ArrowLeft' ? -0.25 : 0;
            if (!d) return;
            e.preventDefault();
            setStart((s) => clamp(s + d, 0, DAYS - CLOSE / 24));
          }}
          className="h-[380px] w-full touch-none sm:h-[420px]"
          aria-label={`Thirty days of tide from two waves, the lunar M2 of amplitude ${metres(a1)} and the solar S2 of amplitude ${metres(a2)}, with spring and neap tides marked; below, two days from day ${fixed(start, 1)} showing the two waves and their sum. Tap or drag on the upper chart, or focus it and use the left and right arrow keys, to move the close-up.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Moon’s wave M2 (12.42 h)" value={a1} min={0} max={2} step={0.05} displayValue={metres(a1)} onValueChange={setA1} tone="cyan" />
          <LabeledSlider label="Sun’s wave S2 (12.00 h)" value={a2} min={0} max={1.5} step={0.05} displayValue={metres(a2)} onValueChange={setA2} tone="amber" />
          <LabeledSlider label="Close-up starts on day" value={start} min={0} max={DAYS - CLOSE / 24} step={0.25} displayValue={fixed(start, 2)} onValueChange={setStart} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="beat period 1 ÷ (1/12 − 1/12.42) h" value={`${fixed(beat / 24, 2)} days`} tone="teal" />
          <DemoStat label="spring to spring, measured" value={measured.spacingDays === null ? '—' : `${fixed(measured.spacingDays, 2)} days`} />
          <DemoStat label="spring ÷ neap range (a₁ + a₂) ÷ (a₁ − a₂)" value={ratio === null ? '—' : fixed(ratio, 2)} tone="teal" />
          <DemoStat label="highest ÷ lowest high water, measured" value={measured.highestOverLowest === null ? '—' : fixed(measured.highestOverLowest, 2)} />
        </div>
        <DemoCallout>
          {!both
            ? 'With only one wave there is nothing to drift in and out of step with: every tide is the same height, and there are no spring or neap tides.'
            : ratio === null
              ? 'The two waves are equally strong, so at neap tide they cancel completely and the sea hardly moves; the spring–neap ratio has no finite value.'
              : `The Moon’s wave takes 12.42 hours and the Sun’s 12, so the Sun’s gains 0.42 hours a cycle and is a whole cycle ahead after about ${fixed(beat / 24, 1)} days. Spring tides rise and fall ${metres(2 * (a1 + a2))} (twice the amplitudes added), neap tides only ${metres(2 * Math.abs(a1 - a2))}. The close-up is ${where === 'spring' ? 'near a spring tide: the two waves peak together' : where === 'neap' ? 'near a neap tide: one wave’s peaks fall in the other’s troughs' : 'between spring and neap: the waves are partly in step'}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cosine}>Moon’s wave M2</Key>
          <Key colour={INK.tangent}>Sun’s wave S2</Key>
          <Key colour={INK.measured}>the tide: their sum</Key>
          <Key colour={INK.exact} dashed>
            envelope: how big the sum can get, exact
          </Key>
        </Legend>
        <DemoNote>
          A two-wave model, with both waves at their highest at the start. Real tide predictions add dozens of such waves,
          each with its own period, amplitude and phase for the place; Kelvin’s tide-predicting machine of 1872 added ten. The
          measured figures are read off the sampled curve: the spacing of the highest high waters, and the highest over the
          lowest high water, which comes close to (a₁ + a₂) ÷ (a₁ − a₂) unless the two waves are nearly equal.
        </DemoNote>
      </DemoControls>
    </>
  );
}
