'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { complex, type Complex } from '@/lib/qft/complex';
import {
  borelPade,
  borelSum,
  doubleWellAction,
  doubleWellSaddles,
  optimalTruncation,
  pade,
  padeValue,
  partialSums,
  quarticIntegral,
  ratToNumber,
  realPoles,
  sameSignCoefficients,
  seriesCoefficients,
  steepestDescentPath,
  wellContribution,
} from '@/lib/qft/zero-dimensional';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading, complexText, log10Floor, powerOfTen } from './shared';

/**
 * Four ways to rebuild Z(λ) from the first N orders of its divergent series
 * (the series itself, optimal truncation, Padé, Borel–Padé), their errors
 * against the exact integral; the Borel plane, where the poles of the Padé
 * approximant line up along the cut; and the double well, whose series is
 * not Borel summable: its two lateral sums differ by an imaginary amount
 * that is exactly the contribution of another saddle point.
 */

const METHODS = [
  { id: 'series', name: 'the series, all N orders', colour: SERIES[0] },
  { id: 'optimal', name: 'optimal truncation', colour: SERIES[1] },
  { id: 'pade', name: 'Padé approximant', colour: SERIES[2] },
  { id: 'borel', name: 'Borel–Padé', colour: INK.accent },
] as const;

const LAMBDAS = Array.from({ length: 100 }, (_, i) => 0.1 * (i + 1));
const MARGIN = { left: 52, right: 14, top: 26, bottom: 40 };
const VIEW = 6.5;

type Which = 'alternating' | 'same';

function reconstruct(N: number) {
  const exactSeries = seriesCoefficients('Z', N);
  const numbers = exactSeries.map(ratToNumber);
  const rational = pade(exactSeries);
  const borel = borelPade(exactSeries);
  const at = (lambda: number) => ({
    exact: quarticIntegral(lambda),
    series: partialSums(numbers, lambda)[N],
    optimal: optimalTruncation(numbers, lambda).value,
    pade: padeValue(rational, lambda),
    borel: borelSum(borel, lambda).re,
  });
  return { at, rows: LAMBDAS.map(at), borel };
}

/** Paint −Re S as a heat map (amber where e^(−S) is large, sky where it is small) with contour bands. */
function paintAction(ctx: CanvasRenderingContext2D, width: number, height: number, lambda: Complex, scale: number) {
  const cell = 3;
  const nx = Math.ceil(width / cell);
  const ny = Math.ceil(height / cell);
  const tile = document.createElement('canvas');
  tile.width = nx;
  tile.height = ny;
  const tctx = tile.getContext('2d');
  if (!tctx) return;
  const image = tctx.createImageData(nx, ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) * cell - width / 2) / scale;
      const y = (height / 2 - (j + 0.5) * cell) / scale;
      const s = doubleWellAction(complex(x, y), lambda).re;
      const t = Math.tanh(-s / 5);
      const band = Math.abs(s / 2 - Math.round(s / 2)) < 0.06 ? 0.55 : 1;
      const a = 0.8 * Math.abs(t) * band;
      const c = t >= 0 ? [251, 191, 36] : [56, 189, 248];
      const k = 4 * (j * nx + i);
      image.data[k] = 10 + (c[0] - 10) * a;
      image.data[k + 1] = 10 + (c[1] - 10) * a;
      image.data[k + 2] = 26 + (c[2] - 26) * a;
      image.data[k + 3] = 255;
    }
  }
  tctx.putImageData(image, 0, 0);
  ctx.drawImage(tile, 0, 0, nx * cell, ny * cell);
}

export function Resummation() {
  const [N, setN] = useState(12);
  const [readAt, setReadAt] = useState(5);
  const [which, setWhich] = useState<Which>('alternating');
  const [wellLambda, setWellLambda] = useState(1);
  const [tilt, setTilt] = useState(0.16);

  const data = useMemo(() => reconstruct(N), [N]);
  const here = useMemo(() => data.at(readAt), [data, readAt]);

  const poles = useMemo(
    () => realPoles(which === 'alternating' ? data.borel : borelPade(sameSignCoefficients(N))),
    [which, data, N],
  );

  const well = useMemo(() => {
    const above = wellContribution(wellLambda, N + 1, 1);
    const below = wellContribution(wellLambda, N + 1, -1);
    return { above, below, half: quarticIntegral(wellLambda, 0, -1) / 2, saddle: quarticIntegral(wellLambda) };
  }, [wellLambda, N]);

  const contours = useMemo(() => {
    const lambda = complex(wellLambda * Math.cos(tilt), wellLambda * Math.sin(tilt));
    const saddles = doubleWellSaddles(lambda);
    const paths = saddles.map((s) =>
      ([1, -1] as const).map((side) => steepestDescentPath(s, lambda, side, { radius: 2 * VIEW })),
    );
    return { lambda, saddles, paths };
  }, [wellLambda, tilt]);

  const errorRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 10], [-16, 4], MARGIN);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [-16, -12, -8, -4, 0, 4], {
        xLabel: 'coupling λ',
        yLabel: '|reconstruction − exact|, log scale',
        fmtY: powerOfTen,
      });
      for (const method of METHODS) {
        drawCurve(
          ctx,
          plot,
          data.rows.map((row, i) => [LAMBDAS[i], Math.min(6, log10Floor(row[method.id] - row.exact, -16))] as [number, number]),
          method.colour,
          method.id === 'borel' ? 2.5 : 1.75,
        );
      }
      verticalMarker(ctx, plot, readAt, INK.dim);
      for (const method of METHODS) {
        const v = log10Floor(here[method.id] - here.exact, -16);
        if (v <= 4) disc(ctx, plot.x(readAt), plot.y(v), 4, method.colour);
      }
      label(ctx, `from the first ${N} orders`, plot.left + 2, plot.top - 13, INK.text);
      label(ctx, 'lower is better', plot.left + plot.width - 4, plot.top - 13, INK.dim, 'right');
    },
    [data, here, readAt, N],
  );

  const borelRef = useCanvas(
    (ctx, width, height) => {
      const xRange: [number, number] = which === 'alternating' ? [-10, 5] : [-5, 10];
      const plot = makePlot(width, height, xRange, [-3.2, 3.2], { left: 40, right: 12, top: 26, bottom: 40 });
      drawAxes(ctx, plot, which === 'alternating' ? [-9, -6, -3, 0, 3] : [-3, 0, 3, 6, 9], [-2, 0, 2], {
        xLabel: 'Re t',
        yLabel: 'Im t',
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: (v) => String(v).replace('-', '−'),
      });
      const sign = which === 'alternating' ? -1 : 1;
      // The true branch cut of the Borel transform, from ∓3/2 outwards.
      drawCurve(ctx, plot, [[sign * 1.5, 0], [sign * 20, 0]], INK.exactSoft, 7);
      // Integration paths.
      ctx.save();
      ctx.strokeStyle = INK.accent;
      ctx.fillStyle = INK.accent;
      ctx.lineWidth = 2.5;
      const ray = (angle: number) => {
        const length = 4.2;
        const x1 = plot.x(length * Math.cos(angle));
        const y1 = plot.y(length * Math.sin(angle));
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        ctx.lineTo(x1, y1);
        ctx.stroke();
        const screen = Math.atan2(y1 - plot.y(0), x1 - plot.x(0));
        ctx.beginPath();
        ctx.moveTo(x1 + 9 * Math.cos(screen), y1 + 9 * Math.sin(screen));
        ctx.lineTo(x1 + 6 * Math.cos(screen + 2.3), y1 + 6 * Math.sin(screen + 2.3));
        ctx.lineTo(x1 + 6 * Math.cos(screen - 2.3), y1 + 6 * Math.sin(screen - 2.3));
        ctx.fill();
      };
      if (which === 'alternating') ray(0);
      else {
        ray(Math.PI / 4);
        ray(-Math.PI / 4);
      }
      ctx.restore();
      // Poles of the Padé approximant.
      let outside = 0;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      for (const pole of poles) {
        if (pole < xRange[0] || pole > xRange[1]) {
          outside++;
          continue;
        }
        const px = plot.x(pole);
        const py = plot.y(0);
        ctx.beginPath();
        ctx.moveTo(px - 4, py - 4);
        ctx.lineTo(px + 4, py + 4);
        ctx.moveTo(px - 4, py + 4);
        ctx.lineTo(px + 4, py - 4);
        ctx.stroke();
      }
      disc(ctx, plot.x(sign * 1.5), plot.y(0), 4, INK.exact);
      label(ctx, `t = ${sign < 0 ? '−' : ''}3/2`, plot.x(sign * 1.5), plot.y(0) + 18, INK.exact, 'center');
      if (which === 'alternating') label(ctx, 'path of the Borel integral', plot.x(0.3), plot.y(0) - 14, INK.accent);
      else {
        label(ctx, 'above', plot.x(3.1), plot.y(3.1) + 4, INK.accent, 'left');
        label(ctx, 'below', plot.x(3.1), plot.y(-3.1) - 4, INK.accent, 'left');
      }
      label(ctx, `× poles of the approximant (${poles.length})`, plot.left + 2, plot.top - 13, INK.text);
      if (outside > 0) {
        label(ctx, `${outside} more further out`, sign < 0 ? plot.left + 6 : plot.left + plot.width - 6, plot.top + 12, INK.dim, sign < 0 ? 'left' : 'right');
      }
    },
    [poles, which],
  );

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const scale = width / (2 * VIEW);
      const toX = (x: number) => width / 2 + x * scale;
      const toY = (y: number) => height / 2 - y * scale;
      paintAction(ctx, width, height, contours.lambda, scale);
      // The original contour: the real axis.
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(0, toY(0));
      ctx.lineTo(width, toY(0));
      ctx.stroke();
      ctx.setLineDash([]);
      const stroke = (path: Complex[], colour: string, lineWidth: number, dash: number[], closeOnOrigin: boolean) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(dash);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        path.forEach((p, i) => (i === 0 ? ctx.moveTo(toX(p.re), toY(p.im)) : ctx.lineTo(toX(p.re), toY(p.im))));
        const end = path[path.length - 1];
        if (closeOnOrigin && Math.hypot(end.re, end.im) < 0.2) ctx.lineTo(toX(0), toY(0));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      // The saddle at the origin, then the two wells on top.
      contours.paths[1].forEach((path) => stroke(path, INK.gauge, 2, [6, 5], false));
      [0, 2].forEach((s) => contours.paths[s].forEach((path) => stroke(path, INK.text, 2.75, [], true)));
      contours.saddles.forEach((s, i) => {
        disc(ctx, toX(s.re), toY(s.im), 6, INK.background);
        disc(ctx, toX(s.re), toY(s.im), 4, i === 1 ? INK.gauge : INK.text);
      });
      const [, , right] = contours.saddles;
      label(ctx, 'well: S = −3/(2λ)', toX(right.re), toY(right.im) + 18, INK.text, 'center');
      label(ctx, 'saddle: S = 0', toX(0) + 10, toY(0) - 14, INK.gauge);
      label(ctx, 'Re x →', width - 8, toY(0) - 12, INK.dim, 'right');
      label(ctx, 'Im x ↑', toX(0) + 8, 14, INK.dim);
    },
    [contours],
  );

  const errorOf = (id: (typeof METHODS)[number]['id']) => Math.abs(here[id] - here.exact);
  const leaves = tilt === 0 ? 'stops' : tilt > 0 ? 'down' : 'up';

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Four ways to use the same N numbers">
        Slide N and compare. All four curves are built from nothing but the first N coefficients of the series; the
        exact integral is used only to measure their errors.
      </PanelHeading>
      <canvas
        ref={errorRef}
        className="h-[300px] w-full"
        style={{ background: INK.background }}
        role="img"
        aria-label={`Error against the coupling, on a logarithmic axis, of four reconstructions of Z from the first ${N} orders. At coupling ${readAt.toFixed(1)} the series is off by ${sig(errorOf('series'), 2)} and Borel–Padé by ${sig(errorOf('borel'), 2)}.`}
      />
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t px-4 py-2 text-xs text-muted-foreground">
        {METHODS.map((method) => (
          <span key={method.id} className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5" style={{ background: method.colour }} />
            {method.name}
          </span>
        ))}
      </div>
      <div className="overflow-x-auto border-t px-4 py-2">
        <table className="w-full min-w-[420px] text-left font-mono text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 font-normal">at λ = {readAt.toFixed(1)}</th>
              <th className="py-1 font-normal">value</th>
              <th className="py-1 font-normal">error</th>
            </tr>
          </thead>
          <tbody>
            {METHODS.map((method) => (
              <tr key={method.id}>
                <td className="py-0.5" style={{ color: method.colour }}>
                  {method.name}
                </td>
                <td className="py-0.5">
                  {Math.abs(here[method.id]) < 100 ? here[method.id].toFixed(10).replace('-', '−') : sig(here[method.id], 3)}
                </td>
                <td className="py-0.5">{sig(errorOf(method.id), 2)}</td>
              </tr>
            ))}
            <tr>
              <td className="py-0.5 text-emerald-500">exact integral</td>
              <td className="py-0.5">{here.exact.toFixed(10)}</td>
              <td className="py-0.5">—</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid border-t lg:grid-cols-2">
        <div>
          <PanelHeading step="2" title="The Borel plane">
            Divide the k-th coefficient by k! and the series converges, out to t = 3/2. Its Padé approximant puts
            poles where the true function has a cut.
          </PanelHeading>
          <canvas
            ref={borelRef}
            className="h-[320px] w-full"
            style={{ background: INK.background }}
            role="img"
            aria-label={
              which === 'alternating'
                ? `The complex Borel plane: ${poles.length} poles of the Padé approximant along the negative real axis beyond minus three halves, clear of the integration path along the positive axis.`
                : `The complex Borel plane for the double well: ${poles.length} poles along the positive real axis beyond three halves, on the integration path, with one detour above and one below.`
            }
          />
        </div>
        <div className="border-t lg:border-l lg:border-t-0">
          <PanelHeading step="3" title="The double well, in the complex plane of x">
            Tilt λ a little off the real axis, either way, and follow the white contour from the right-hand well past
            the saddle at the origin.
          </PanelHeading>
          <canvas
            ref={mapRef}
            className="h-[320px] w-full"
            style={{ background: INK.background }}
            role="img"
            aria-label={`Map of the real part of the double-well action over the complex x plane, with three saddle points and the steepest-descent contours through them. The contour from the right-hand well ${leaves === 'stops' ? 'ends on the saddle at the origin' : `passes the origin and leaves ${leaves}wards along the imaginary direction`}.`}
          />
        </div>
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Orders of the series used, N" value={N} displayValue={`N = ${N}`} min={2} max={30} step={1} onValueChange={setN} />
          <LabeledSlider
            label="Coupling λ read off in the table"
            value={readAt}
            displayValue={`λ = ${readAt.toFixed(1)}`}
            min={0.5}
            max={10}
            step={0.1}
            onValueChange={setReadAt}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Borel plane of</span>
          <OptionGroup
            aria-label="Which series to show in the Borel plane"
            value={which}
            onValueChange={setWhich}
            options={[
              { value: 'alternating', label: 'Z: signs alternate' },
              { value: 'same', label: 'the double well: all signs the same' },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Double well: size of λ"
            value={wellLambda}
            displayValue={`|λ| = ${wellLambda.toFixed(2)}`}
            min={0.4}
            max={3}
            step={0.05}
            onValueChange={setWellLambda}
          />
          <LabeledSlider
            label="Double well: tilt of λ off the real axis"
            value={tilt}
            displayValue={`arg λ = ${fixed(tilt, 2)} rad`}
            min={-0.4}
            max={0.4}
            step={0.02}
            onValueChange={(v) => setTilt(Math.abs(v) < 0.01 ? 0 : v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={complexText(well.above)} label="one well’s series, Borel-summed passing above the poles" />
          <DemoStat value={complexText(well.below)} label="the same series, summed passing below" />
          <DemoStat value={fixed(well.half, 4)} label={`exact: half the double-well integral at λ = ${wellLambda.toFixed(2)}`} tone="emerald" />
          <DemoStat
            value={`${well.saddle.toFixed(4)} i`}
            label="exact: the integral along the whole violet contour through the origin"
            tone="emerald"
          />
        </div>

        <DemoCallout tone="violet">
          The double-well integral, with S = −x<sup>2</sup>/2 + λx<sup>4</sup>/4!, is perfectly real and finite. But
          the series about one of its wells has every sign positive, the singularity of its Borel transform sits on
          the path of integration, and going round it one way or the other gives two answers that differ by{' '}
          {(2 * Math.abs(well.above.im)).toFixed(4)} i: an amount of relative size e<sup>−3/(2λ)</sup>, invisible to
          the series. The map shows where it comes from.{' '}
          {leaves === 'stops'
            ? 'With λ exactly real, the steepest-descent contour from each well runs straight into the saddle at the origin and has to choose a direction along the violet line.'
            : `With λ tilted ${tilt > 0 ? 'up' : 'down'}, the contour from the right-hand well turns at the origin and leaves ${leaves}wards along half of the violet contour, and the one from the left-hand well leaves the other way. Each half carries ${tilt > 0 ? '+' : '−'}${(well.saddle / 2).toFixed(4)} i, which is the imaginary part of the sum taken ${tilt > 0 ? 'above' : 'below'} the poles.`}{' '}
          Either way the two wells together miss the real axis by one whole violet contour, worth{' '}
          {well.saddle.toFixed(4)} i when integrated directly, with no series. Take it off the sums made above the
          poles (or add it to those made below) and what is left is 2 × {fixed(well.above.re, 4)} ={' '}
          {fixed(2 * well.above.re, 4)}, against the exact {fixed(2 * well.half, 4)} (raise N to close any gap). The ambiguity of the wells’
          series is cancelled by the change in how the third saddle is counted. Every statement here is a fact about
          one integral and can be checked to as many digits as you like. That the same cancellation organises realistic field theories
          (the resurgence programme) is an active line of research, not an established result.
        </DemoCallout>

        <DemoNote>
          Padé approximants are found in exact integer arithmetic (the equations are too ill-conditioned for ordinary
          floating point) and then evaluated numerically; errors below 10<sup>−16</sup> are drawn at 10
          <sup>−16</sup>. In the Borel plane the pale green bar is the true cut and crosses are the approximant’s
          poles. In the map, amber is where the weight |e<sup>−S</sup>| is large and blue where it is small, with a
          contour band every 2 units of Re S; white curves are the steepest-descent contours through the two wells,
          the dashed violet one through the saddle at the origin, and the dotted line is the real axis, the original
          path of integration. The numbers quoted are for real λ of the size chosen; the tilt only moves the picture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
