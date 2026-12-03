'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { AIR_DENSITY, COUNTED_LIMIT, countText, countedWidth, logTail, oddsText, peakShape } from '@/lib/thermo/counting';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';

/** The peak of the number on the left for systems of every size on one axis, with a ruler the reader drags. */

const SIZES: { power: number; text: string; colour: string }[] = [
  { power: 1, text: 'N = 10', colour: SERIES[0] },
  { power: 2, text: 'N = 100', colour: SERIES[2] },
  { power: 4, text: 'N = 10⁴', colour: SERIES[3] },
  { power: 6, text: 'N = 10⁶', colour: SERIES[4] },
  { power: 23, text: 'N = 10²³', colour: SERIES[5] },
];

const REAL: { name: string; volume: number }[] = [
  { name: 'Air: a cube 1 μm across', volume: 1e-18 },
  { name: 'a cubic millimetre', volume: 1e-9 },
  { name: 'a room of 50 m³', volume: 50 },
];

const DELTAS: { name: string; power: number }[] = [
  { name: '10%', power: -1 },
  { name: '1%', power: -2 },
  { name: 'one part in a million', power: -6 },
];

const P_MIN = 1;
const P_MAX = 28;
const D_MIN = -14;

/** Counted widths for the dots on the log–log chart. */
const COUNTED: [number, number][] = [1, 2, 3, 4, 5, 6].map((p) => [p, Math.log10(countedWidth(10 ** p))]);

const evenNumber = (power: number) => (power < 15 ? 2 * Math.round(10 ** power / 2) : 10 ** power);
const percentOrPower = (p: number) => (p >= -3 - 1e-9 ? `${Number((100 * 10 ** p).toPrecision(2))}%` : countText(p));

export function PeakPanel() {
  const [power, setPower] = useState(2);
  const [logDelta, setLogDelta] = useState(-1);
  const [zoom, setZoom] = useState(0);
  const n = evenNumber(power);
  const delta = 10 ** logDelta;
  const window = 10 ** zoom;
  const tail = logTail(n, delta);
  const nText = n < 1e6 ? n.toLocaleString('en-US') : countText(power);
  const widths = delta * Math.sqrt(n);

  const makeChart = (w: number, h: number) => makePlot(w, h, [-window, window], [0, 1.12], { left: 44, right: 44, top: 20, bottom: 38 });

  const peakRef = useCanvas(
    (ctx, w, h) => {
      const plot = makeChart(w, h);
      const show = (v: number) => (v === 0 ? 'even' : `${v > 0 ? '+' : '−'}${zoom > -2 ? `${Number((100 * Math.abs(v)).toPrecision(2))}%` : countText(Math.log10(Math.abs(v)))}`);
      drawAxes(ctx, plot, w < 520 ? [-window, 0, window] : [-window, -window / 2, 0, window / 2, window], [], { xLabel: 'distance from an even split, as a fraction', fmtX: show });
      const curve = (size: number): [number, number][] => {
        const reach = Math.min(window, 7 / Math.sqrt(size));
        const points: [number, number][] = [[-window, peakShape(size, -window)]];
        for (let i = 0; i <= 300; i++) {
          const d = reach * (-1 + i / 150);
          points.push([d, peakShape(size, d)]);
        }
        points.push([window, peakShape(size, window)]);
        return points;
      };
      for (const size of SIZES) drawCurve(ctx, plot, curve(10 ** size.power), size.colour, 1.5);
      // A spike narrower than the ink still has a height.
      drawCurve(ctx, plot, curve(n), INK.exact, 3, [7, 3]);
      if (delta <= window) {
        for (const s of [-1, 1]) {
          ctx.fillStyle = INK.accentSoft;
          const x = plot.x(s * delta);
          const edge = s < 0 ? plot.left : plot.left + plot.width;
          ctx.globalAlpha = 0.4;
          ctx.fillRect(Math.min(x, edge), plot.top, Math.abs(edge - x), plot.height);
          ctx.globalAlpha = 1;
          line(ctx, x, plot.top, x, plot.top + plot.height, INK.accent, 2);
          disc(ctx, x, plot.top + plot.height * 0.16, 6, INK.accent);
        }
      } else {
        label(ctx, 'the ruler is outside this window', w / 2, plot.top + 12, INK.accent, 'center');
      }
    },
    [n, zoom, logDelta],
  );

  const widthRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, P_MAX], [-15, 1], { left: 58, right: 24, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25], [-15, -10, -5, 0], {
        xLabel: 'number of particles, N',
        yLabel: 'width of the peak',
        fmtX: (v) => `10^${v}`,
        fmtY: (v) => (v === 0 ? '1' : `10^{−${-v}}`),
      });
      drawCurve(ctx, plot, [[0, 0], [P_MAX, -P_MAX / 2]], INK.exact, 2, [6, 4]);
      for (const [p, y] of COUNTED) disc(ctx, plot.x(p), plot.y(y), 3.5, INK.measured);
      line(ctx, plot.left, plot.y(Math.max(-15, logDelta)), plot.left + plot.width, plot.y(Math.max(-15, logDelta)), INK.accent, 1.25, [3, 3]);
      label(ctx, 'the ruler', plot.left + plot.width - 8, plot.y(Math.max(-14, logDelta)) - 9, INK.accent, 'right');
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plot.x(power), plot.y(-power / 2), 7, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [power, logDelta],
  );

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makeChart(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const d = clamp(Math.abs(plot.xInv(px)), window * 0.005, Math.min(1, window));
    setLogDelta(clamp(Math.log10(d), D_MIN, 0));
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={peakRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label="Odds of each distance from an even split, for systems of five sizes and the chosen one: the larger the system, the thinner the peak. Drag to move the ruler."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) drag(e);
          }}
        />
        <canvas ref={widthRef} className="h-[220px] w-full" role="img" aria-label="Width of the peak against number of particles, both on logarithmic scales: a straight line falling as one over root N, with counted points on it." />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of particles, N" value={power} displayValue={nText} min={P_MIN} max={P_MAX} step={0.1} onValueChange={setPower} />
          <LabeledSlider
            label="How far from even? (the ruler)"
            value={logDelta}
            displayValue={percentOrPower(logDelta)}
            min={D_MIN}
            max={0}
            step={0.1}
            onValueChange={setLogDelta}
          />
          <LabeledSlider label="Width of the chart" value={zoom} displayValue={`± ${percentOrPower(zoom)}`} min={-13} max={0} step={0.5} onValueChange={setZoom} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {REAL.map((real) => (
            <ActionButton key={real.name} onClick={() => setPower(Math.log10(AIR_DENSITY * real.volume))}>
              {real.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Off by</span>
          {DELTAS.map((d) => (
            <ActionButton key={d.name} onClick={() => setLogDelta(d.power)}>
              {d.name}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setZoom(clamp(Math.round(2 * (-power / 2 + 0.6)) / 2, -13, 0))}>Zoom to this peak</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={nText} label="particles" />
          <DemoStat value={percentOrPower(-power / 2)} label="width of the peak, 1/√N" tone="teal" />
          <DemoStat value={percentOrPower(logDelta)} label={`the ruler: ${widths < 0.01 ? 'far less than one width' : `${widths < 1e6 ? Number(widths.toPrecision(2)).toLocaleString('en-US') : countText(Math.log10(widths))} × the width`} from even`} />
          <DemoStat
            value={oddsText(tail)}
            label={`odds of being at least that far out (${n <= COUNTED_LIMIT ? 'every term counted' : 'large-N formula'})`}
            tone="violet"
          />
        </div>
        <DemoCallout>
          {widths < 3 ? (
            <>A wobble of that size is nothing unusual at this N: the ruler lies within the peak.</>
          ) : tail > -12 ? (
            <>Rare, but it would happen if you looked often enough. Make N ten times larger and look at the odds again.</>
          ) : (
            <>
              The odds are <MathText>{oddsText(tail)}</MathText>. Nothing rules it out except the count. Each tenfold increase in N
              multiplies the number of digits in that figure by about ten: that is how the likely becomes the certain.
            </>
          )}
        </DemoCallout>
        <Legend>
          {SIZES.map((size) => (
            <Key key={size.text} colour={size.colour}>
              {size.text}
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            the chosen N; 1/√N
          </Key>
          <Key colour={INK.measured}>width summed from the exact counts</Key>
        </Legend>
        <DemoNote>
          The fraction is of the number of particles expected in one half: +1% means 1% too many on the left. Each curve is scaled to the same
          height. Particles that ignore one another, as in a thin gas; a liquid’s fluctuations are smaller still. The air is at 20 °C and one atmosphere, and its
          density, or pressure, wobbles by about as much as its numbers do.
        </DemoNote>
      </DemoControls>
    </>
  );
}
