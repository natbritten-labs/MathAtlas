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
  OptionGroup,
} from '@/components/shared/DemoControls';
import { cabs, complex, type Complex } from '@/lib/rh/complex';
import { xi, zeta, zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  chiSize,
  chiSizeApprox,
  riemannXi,
  symmetricPartners,
  xiEnvelope,
  xiRescaled,
} from '@/lib/rh/functional-equation';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { Key, Legend, PanelHeading, cleanTicks, formatPoint } from '../Continuation/shared';
import { clamp, panePlot, panes, scientificComplex } from './shared';

/**
 * What the two symmetries of ξ force on its zeros: quartets off the line and
 * pairs on it; a real function on the line whose sign changes are zeros, and
 * a complex one off it; and the size of χ(s), which carries everything left
 * of the strip over from the right.
 */

const IMAGINARY = SERIES[6];
const SIGMA_VIEW: [number, number] = [-0.5, 1.5];
const T_VIEW = 36;
const T_MAX = 60;
const SAMPLES = 720;
const SNAP = 0.03;

type Scaling = 'rescaled' | 'raw';

const SCALINGS: { value: Scaling; label: string }[] = [
  { value: 'rescaled', label: 'Rescaled' },
  { value: 'raw', label: 'As it is' },
];

const RELATION: { name: string; rule: string }[] = [
  { name: 'ρ', rule: 'the zero you placed' },
  { name: '1 − ρ', rule: 'because ξ(1 − s) = ξ(s)' },
  { name: 'ρ̄', rule: 'because ξ(s̄) is the conjugate of ξ(s)' },
  { name: '1 − ρ̄', rule: 'both together: the mirror image in the line' },
];

export function ZerosInFours() {
  // --- Panel 1: the quartet ---------------------------------------------------------------
  const [rho, setRho] = useState<[number, number]>([0.78, 21]);
  const dragging = useRef(false);
  const zeros = useMemo(() => zetaZerosUpTo(T_MAX), []);

  const point = complex(rho[0], rho[1]);
  const partners = symmetricPartners(point);
  const onLine = rho[0] === 0.5;
  const all: Complex[] = [point, complex(1 - rho[0], -rho[1]), complex(rho[0], -rho[1]), complex(1 - rho[0], rho[1])];
  const sizeOfZeta = cabs(zeta(complex(rho[0], Math.abs(rho[1]))));

  const placeRho = (sigma: number, t: number) => {
    let a = clamp(sigma, 0.02, 0.98);
    if (Math.abs(a - 0.5) < SNAP) a = 0.5;
    let b = clamp(t, -T_VIEW + 1, T_VIEW - 1);
    if (Math.abs(b) < 0.6) b = 0;
    setRho([Number(a.toFixed(2)), Number(b.toFixed(1))]);
  };

  const quartetRef = useCanvas(
    (ctx, width, height) => {
      const X = (sigma: number) => ((sigma - SIGMA_VIEW[0]) / (SIGMA_VIEW[1] - SIGMA_VIEW[0])) * width;
      const Y = (t: number) => ((T_VIEW - t) / (2 * T_VIEW)) * height;

      ctx.fillStyle = INK.strip;
      ctx.fillRect(X(0), 0, X(1) - X(0), height);
      ctx.strokeStyle = INK.lineSoft;
      ctx.lineWidth = 1;
      for (const edge of [0, 1]) {
        ctx.beginPath();
        ctx.moveTo(X(edge), 0);
        ctx.lineTo(X(edge), height);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(0.5), 0);
      ctx.lineTo(X(0.5), height);
      ctx.stroke();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Y(0));
      ctx.lineTo(width, Y(0));
      ctx.stroke();

      label(ctx, 'σ = 0', X(0), height - 10, INK.dim, 'center');
      label(ctx, 'σ = ½', X(0.5), height - 10, INK.line, 'center');
      label(ctx, 'σ = 1', X(1), height - 10, INK.dim, 'center');
      for (const v of [-30, -20, -10, 10, 20, 30]) label(ctx, `${v < 0 ? '−' : ''}${Math.abs(v)}i`, 6, Y(v), INK.dim);
      label(ctx, 'the critical strip', X(0) + 6, 12, INK.dim);

      // The zeros the browser has actually found, and their conjugates.
      for (const gamma of zeros) {
        if (gamma > T_VIEW) break;
        disc(ctx, X(0.5), Y(gamma), 3.5, INK.zero);
        disc(ctx, X(0.5), Y(-gamma), 3.5, INK.zero);
      }

      // The hypothetical zero and what the symmetries force.
      const colour = onLine ? INK.line : INK.error;
      const [a, b] = rho;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        Math.min(X(a), X(1 - a)),
        Math.min(Y(b), Y(-b)),
        Math.abs(X(a) - X(1 - a)),
        Math.abs(Y(b) - Y(-b)),
      );
      ctx.setLineDash([]);
      all.forEach((p, i) => {
        if (i === 0) return;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(p.re), Y(p.im), 7, 0, 2 * Math.PI);
        ctx.stroke();
      });
      disc(ctx, X(a), Y(b), 8, colour);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(a), Y(b), 8, 0, 2 * Math.PI);
      ctx.stroke();
      // Labels, pushed outward from the line so that they do not collide on it.
      const side = a >= 0.5 ? 1 : -1;
      const up = b >= 0 ? -1 : 1;
      label(ctx, 'ρ', X(a) + side * 14, Y(b) + up * 14, INK.text, side > 0 ? 'left' : 'right');
      if (partners.length === 4) {
        label(ctx, '1 − ρ̄', X(1 - a) - side * 14, Y(b) + up * 14, INK.text, side > 0 ? 'right' : 'left');
        label(ctx, 'ρ̄', X(a) + side * 14, Y(-b) - up * 14, INK.text, side > 0 ? 'left' : 'right');
        label(ctx, '1 − ρ', X(1 - a) - side * 14, Y(-b) - up * 14, INK.text, side > 0 ? 'right' : 'left');
      } else if (partners.length === 2 && onLine) {
        label(ctx, 'ρ̄ = 1 − ρ', X(a) + 14, Y(-b) - up * 14, INK.text);
      } else if (partners.length === 2) {
        label(ctx, '1 − ρ', X(1 - a) - side * 14, Y(0) - 14, INK.text, side > 0 ? 'right' : 'left');
      }
    },
    [rho, zeros],
  );

  // --- Panel 2: ξ along a vertical line ---------------------------------------------------
  const [sigma, setSigma] = useState(0.5);
  const [scaling, setScaling] = useState<Scaling>('rescaled');
  const [sweeping, setSweeping] = useState(false);
  const sweepPhase = useRef(0);

  useAnimationLoop((dt) => {
    sweepPhase.current += dt * 0.5;
    setSigma(Number((0.5 + 0.5 * Math.sin(sweepPhase.current)).toFixed(3)));
  }, sweeping);

  const walk = useMemo(() => {
    const ts: number[] = [];
    const re: number[] = [];
    const im: number[] = [];
    let signChanges = 0;
    let largestIm = 0;
    let largest = 0;
    let closest = Infinity;
    let closestAt = 0;
    for (let i = 0; i <= SAMPLES; i++) {
      const t = 0.02 + ((T_MAX - 0.02) * i) / SAMPLES;
      const scaled = xiRescaled(sigma, t);
      const value = scaling === 'rescaled' ? scaled : xi(complex(sigma, t));
      ts.push(t);
      re.push(value.re);
      im.push(value.im);
      if (i > 0 && Math.sign(re[i]) !== Math.sign(re[i - 1])) signChanges++;
      // The statistics are of the rescaled curve whichever is drawn: its size is |ζ|.
      largestIm = Math.max(largestIm, Math.abs(scaled.im));
      largest = Math.max(largest, Math.abs(value.re), Math.abs(value.im));
      const distance = Math.hypot(scaled.re, scaled.im);
      if (t > 1 && distance < closest) {
        closest = distance;
        closestAt = t;
      }
    }
    return { ts, re, im, signChanges, largestIm, largest, closest, closestAt };
  }, [sigma, scaling]);

  const walkRef = useCanvas(
    (ctx, width, height) => {
      const [left, right] = panes(width, height);
      const top = walk.largest * 1.08 || 1;

      // Real and imaginary parts against the height t.
      const plot = panePlot(width, height, left, [0, T_MAX], [-top, top], 52);
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60], cleanTicks(niceTicks(-top, top, 4)), {
        xLabel: 'height t',
        fmtY: (v) => sig(v, 2),
      });
      drawCurve(ctx, plot, [[0, 0], [T_MAX, 0]], INK.axis, 1);
      drawCurve(ctx, plot, walk.ts.map((t, i) => [t, walk.im[i]] as [number, number]), IMAGINARY, 1.6);
      drawCurve(ctx, plot, walk.ts.map((t, i) => [t, walk.re[i]] as [number, number]), INK.computed, 2);
      for (const gamma of zeros) disc(ctx, plot.x(gamma), plot.y(0), 3.5, INK.zero);
      label(
        ctx,
        sigma === 0.5 ? 'Ξ(t) = ξ(½ + it): real' : `ξ(${fixed(sigma, 2)} + it): real and imaginary parts`,
        left.x + 12,
        left.y + 14,
        INK.text,
      );

      // The same values as a path in the complex plane.
      const plane = panePlot(width, height, right, [-top, top], [-top, top], 52);
      drawAxes(ctx, plane, cleanTicks(niceTicks(-top, top, 4)), cleanTicks(niceTicks(-top, top, 4)), {
        xLabel: 'real part',
        fmtX: (v) => sig(v, 2),
        fmtY: (v) => sig(v, 2),
      });
      drawCurve(ctx, plane, [[-top, 0], [top, 0]], INK.axis, 1);
      drawCurve(ctx, plane, [[0, -top], [0, top]], INK.axis, 1);
      drawCurve(ctx, plane, walk.re.map((v, i) => [v, walk.im[i]] as [number, number]), INK.computed, sigma === 0.5 ? 3 : 1.6);
      ctx.strokeStyle = INK.zero;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plane.x(0), plane.y(0), 6, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'the same values, in the complex plane', right.x + 12, right.y + 14, INK.text);
      label(ctx, '0', plane.x(0) + 9, plane.y(0) + 11, INK.zero);
    },
    [walk, zeros, sigma],
  );

  // --- Panel 3: the size of χ --------------------------------------------------------------
  const [height, setHeight] = useState(40);

  const sizes = useMemo(() => {
    const exact: [number, number][] = [];
    const approx: [number, number][] = [];
    const zetaSize: [number, number][] = [];
    for (let i = 0; i <= 280; i++) {
      const s = -3 + (7 * i) / 280;
      exact.push([s, Math.log10(chiSize(s, height))]);
      approx.push([s, Math.log10(chiSizeApprox(s, height))]);
      zetaSize.push([s, Math.log10(cabs(zeta(complex(s, height))))]);
    }
    return { exact, approx, zetaSize };
  }, [height]);

  const chiRef = useCanvas(
    (ctx, width, canvasHeight) => {
      const plot = makePlot(width, canvasHeight, [-3, 4], [-6, 6], { left: 52, right: 16, top: 16, bottom: 38 });
      ctx.fillStyle = INK.strip;
      ctx.fillRect(plot.x(0), plot.top, plot.x(1) - plot.x(0), plot.height);
      drawAxes(ctx, plot, [-3, -2, -1, 0, 1, 2, 3, 4], [-6, -4, -2, 0, 2, 4, 6], {
        xLabel: 'σ, at the chosen height t',
        fmtX: (v) => (v < 0 ? `−${-v}` : String(v)),
        fmtY: (v) => (v === 0 ? '1' : `10^${v < 0 ? '−' : ''}${Math.abs(v)}`),
      });
      drawCurve(ctx, plot, [[0.5, -6], [0.5, 6]], INK.line, 1.6);
      drawCurve(ctx, plot, [[-3, 0], [4, 0]], INK.axis, 1);
      drawCurve(ctx, plot, sizes.approx, INK.smooth, 1.5, [6, 4]);
      drawCurve(ctx, plot, sizes.exact, INK.proved, 2);
      drawCurve(ctx, plot, sizes.zetaSize, INK.computed, 2.2);
      disc(ctx, plot.x(0.5), plot.y(0), 4, INK.line);
      label(ctx, '|χ| = 1 on the line', plot.x(0.5) + 8, plot.y(0) - 12, INK.line);
      label(ctx, 'ζ is large here', plot.x(-2.9), plot.top + 14, INK.dim);
      label(ctx, 'ζ ≈ 1 here', plot.x(3.9), plot.y(0) - 12, INK.dim, 'right');
    },
    [sizes, scaling],
  );

  const chiAtZero = chiSize(0, height);
  const nearestZero = zeros.reduce((best, g) => (Math.abs(g - height) < Math.abs(best - height) ? g : best), zeros[0]);

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Place a zero, and count what comes with it">
        Drag the ringed point anywhere in the critical strip. The small fuchsia points are the zeros your browser has
        found; the one you drag is hypothetical.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={quartetRef}
          className="h-[380px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`The critical strip with a hypothetical zero at ${formatPoint(point)} and the ${partners.length - 1} other point${partners.length === 2 ? '' : 's'} that the symmetries of xi force to be zeros as well`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            const [x, y] = pointerPos(e);
            const canvas = e.currentTarget;
            placeRho(
              SIGMA_VIEW[0] + (x / canvas.clientWidth) * (SIGMA_VIEW[1] - SIGMA_VIEW[0]),
              T_VIEW - (y / canvas.clientHeight) * 2 * T_VIEW,
            );
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Real part of ρ"
            value={rho[0]}
            displayValue={`β = ${fixed(rho[0], 2)}`}
            min={0.02}
            max={0.98}
            step={0.01}
            onValueChange={(v) => placeRho(v, rho[1])}
          />
          <LabeledSlider
            label="Imaginary part of ρ"
            value={rho[1]}
            displayValue={`γ = ${fixed(rho[1], 1)}`}
            min={-T_VIEW + 1}
            max={T_VIEW - 1}
            step={0.1}
            onValueChange={(v) => placeRho(rho[0], v)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRho([0.5, rho[1]])} disabled={onLine}>
            Slide it onto the line
          </ActionButton>
          <ActionButton onClick={() => setRho([0.78, rho[1] === 0 ? 21 : rho[1]])}>Take it off the line</ActionButton>
          <ActionButton onClick={() => setRho([0.5, zeros[1]])}>Put it on a real zero</ActionButton>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[620px] text-left text-sm">
            <caption className="border-b px-3 py-2 text-left text-xs text-muted-foreground">
              ξ at the four points, computed. Equal or conjugate every time, so if one is zero, all are.
            </caption>
            <tbody>
              {all.map((p, i) => (
                <tr key={RELATION[i].name} className="border-b last:border-b-0">
                  <th scope="row" className="whitespace-nowrap px-3 py-2 font-normal">
                    {RELATION[i].name} = <span className="font-mono">{formatPoint(p)}</span>
                  </th>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">{scientificComplex(xi(p), 8)}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{RELATION[i].rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <DemoStat
            value={String(partners.length)}
            label="distinct zeros forced by placing one here"
            tone={onLine ? 'emerald' : 'rose'}
          />
          <DemoStat
            value={sig(sizeOfZeta, 3)}
            label="|ζ(ρ)| at this point, computed: it is a zero only if this is 0"
          />
        </div>

        <DemoCallout tone={onLine ? 'emerald' : 'rose'}>
          {partners.length === 4 && (
            <>
              Off the line a zero cannot be alone: the two symmetries give it three companions, at the corners of a
              rectangle centred on the line. Nothing in the functional equation forbids such a quartet. The Riemann
              hypothesis is the statement that there are none, and it was proved in November 2026.
            </>
          )}
          {partners.length === 2 && onLine && (
            <>
              On the line the reflection of ρ is ρ itself, the four points collapse to a conjugate pair, and the
              symmetry is satisfied automatically. That makes the line the natural place for zeros. It does not make
              it the only place: this picture is why the hypothesis looked plausible for 167 years, and it is not the proof.
            </>
          )}
          {partners.length === 2 && !onLine && (
            <>
              On the real axis a point is its own conjugate, so there would be a pair. In fact ξ is positive on the
              whole real axis, so there are no zeros here at all.
            </>
          )}
          {partners.length === 1 && <>At s = ½ all four points are the same one, and ξ(½) = 0.4971…, not zero.</>}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="On the line ξ is real; off it, it is not">
        ξ along the vertical line with real part σ, for heights 0 to 60. Move σ away from ½ and watch the right-hand
        path lift off the real axis.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={walkRef}
          className="h-[520px] w-full sm:h-[300px]"
          role="img"
          aria-label={`Real and imaginary parts of xi of ${fixed(sigma, 2)} plus i t for t from 0 to 60, and the same values as a path in the complex plane. ${sigma === 0.5 ? `The path stays on the real axis and crosses zero ${walk.signChanges} times` : `The path comes no closer to zero than ${sig(walk.closest, 2)}`}`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="σ, the real part of the vertical line"
          value={sigma}
          displayValue={sigma === 0.5 ? 'σ = ½, the critical line' : `σ = ${fixed(sigma, 2)}`}
          min={0}
          max={1}
          step={0.01}
          tone="emerald"
          onValueChange={(v) => {
            setSweeping(false);
            setSigma(Math.abs(v - 0.5) < 0.012 ? 0.5 : v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              sweepPhase.current = Math.asin(clamp(2 * sigma - 1, -1, 1));
              setSweeping((s) => !s);
            }}
          >
            {sweeping ? 'Pause' : 'Sweep σ across the strip'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(false);
              setSigma(0.5);
            }}
            disabled={sigma === 0.5 && !sweeping}
          >
            Back to the line
          </ActionButton>
          <OptionGroup options={SCALINGS} value={scaling} onValueChange={setScaling} aria-label="Vertical scale" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(walk.signChanges)} label="sign changes of the real part, heights 0 to 60" />
          <DemoStat value={String(zeros.length)} label="zeros found on the line below 60 by the library’s search" tone="fuchsia" />
          <DemoStat value={sig(walk.largestIm, 2)} label="largest imaginary part (rescaled)" alarming={sigma !== 0.5} />
          <DemoStat
            value={sigma === 0.5 ? 'through 0' : sig(walk.closest, 2)}
            label={sigma === 0.5 ? 'the path passes through 0 at every zero' : `closest the rescaled path comes to 0 (near t = ${fixed(walk.closestAt, 1)})`}
          />
        </div>

        <DemoCallout tone={sigma === 0.5 ? 'emerald' : undefined}>
          {sigma === 0.5 ? (
            <>
              On the critical line the completed function is a real function of a real variable, Riemann’s Ξ(t). A real
              continuous function that changes sign must pass through zero, so each of the {walk.signChanges} sign
              changes here is a zero of ζ, with no further argument needed, and they sit on the {zeros.length} fuchsia
              points found independently. Ξ(0) = {fixed(riemannXi(0), 6)}.
            </>
          ) : (
            <>
              At σ = {fixed(sigma, 2)} the function has two parts, and a sign change of one of them means nothing: the
              real part still crosses zero {walk.signChanges} times, but the path in the plane walks round the origin
              and never comes closer than {sig(walk.closest, 2)}. To find a zero here you would have to make two
              functions vanish at once. Only on σ = ½ does one sign change do it.
            </>
          )}
          {scaling === 'raw' && (
            <> As it is, ξ shrinks like e<sup>−πt/4</sup>: by height 60 it is of size {sig(xiEnvelope(0.5, T_MAX), 1)}, and nothing above t ≈ 10 can be seen.</>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="3" title="How the mirror stretches: the size of χ">
        ζ(s) = χ(s) ζ(1 − s). The size of ζ along the horizontal line at height t, with the size of χ beside it.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={chiRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The sizes of zeta and of chi along the horizontal line at height ${fixed(height, 1)}, for real part minus 3 to 4, on a logarithmic scale. The size of chi is 1 on the critical line and ${sig(chiAtZero, 3)} at real part 0`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="Height t"
          value={height}
          displayValue={`t = ${fixed(height, 2)}`}
          min={8}
          max={200}
          step={0.05}
          onValueChange={setHeight}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setHeight(Number(nearestZero.toFixed(4)))}>
            Go to the nearest zero (t = {fixed(nearestZero, 2)})
          </ActionButton>
          <ActionButton onClick={() => setHeight(40)}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={chiSize(0.5, height).toFixed(12)} label="|χ(½ + it)|" tone="emerald" />
          <DemoStat value={sig(chiAtZero, 4)} label="|χ(it)|, at σ = 0" tone="teal" />
          <DemoStat value={sig(chiSizeApprox(0, height), 4)} label="√(t/2π), its estimate" tone="cyan" />
          <DemoStat value={sig(chiSize(-2, height), 3)} label="|χ(−2 + it)|" tone="teal" />
        </div>
        <DemoCallout>
          Right of σ = 1 the series converges and ζ stays close to 1. The functional equation carries that calm strip
          to the left of σ = 0 multiplied by |χ|, which is about (t/2π)<sup>½ − σ</sup>: so on the left the lime curve
          simply follows the teal one. Neither side has any freedom. Everything that is hard about ζ is between
          the two, in the critical strip, and the only place a zero shows in this picture is as a plunge of the lime
          curve there.
        </DemoCallout>

        <Legend>
          <Key colour={INK.zero}>zeros on the critical line, found by the browser</Key>
          <Key colour={INK.computed}>real part of ξ; |ζ(σ + it)|</Key>
          <Key colour={IMAGINARY}>imaginary part of ξ</Key>
          <Key colour={INK.proved}>|χ(σ + it)|, exact</Key>
          <Key colour={INK.smooth} dashed>
            (t/2π)<sup>½ − σ</sup>
          </Key>
          <Key colour={INK.line}>the critical line</Key>
        </Legend>
        <DemoNote>
          In panel 1 the dragged point snaps to the line within {SNAP} of it. In panel 2 “rescaled” divides ξ(σ + it) by
          |½ s(s − 1) π<sup>−s/2</sup> Γ(s/2)|, the size of everything in it except ζ: a positive number, so signs, arguments
          and zeros are unchanged and what is left has the size of ζ. On the line it is Hardy’s function Z(t) with the
          sign reversed. The curves are sampled at {SAMPLES} heights. That no zero lies off the line below height 60
          is not something this picture can show: it follows from counting the zeros in the strip and finding that the
          sign changes account for all of them. All of this is double precision arithmetic, not proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
