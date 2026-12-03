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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  amplitudeExactSpacelike,
  bumpPacket,
  causalityReport,
  commutatorExactIm,
  evolveScalar,
  fieldAmplitude,
  fieldSpacetime,
  makeGrid,
  weightOutside,
  type Wave,
} from '@/lib/qft/relativistic-waves';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Legend, fixed, percent, sci } from './shared';

/**
 * Two panels. Above: a single particle that starts inside a region with sharp
 * edges, evolved exactly with E = √(p² + m²); some of it turns up outside the
 * light cone of that region. Below: the same question asked of a quantum
 * field. The two-point amplitude is non-zero outside the cone in either
 * ordering, but the difference of the two orderings, the commutator, vanishes
 * there. The second ordering is the antiparticle.
 */

const M = 1;

// ─────────────────────────── panel 1: the packet ───────────────────────────

const PACKET_GRID = makeGrid(8192, 80);
const X_VIEW = 12;
const T_MAX = 8;
const LOG_FLOOR = -14;

function PacketPanel() {
  const [halfWidth, setHalfWidth] = useState(0.3);
  const [time, setTime] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [logScale, setLogScale] = useState(true);
  const [newton, setNewton] = useState(false);

  const start = useMemo(() => bumpPacket(PACKET_GRID, halfWidth), [halfWidth]);
  const relativistic = useMemo(() => evolveScalar(PACKET_GRID, start, time, M, 'relativistic'), [start, time]);
  const newtonian = useMemo(() => evolveScalar(PACKET_GRID, start, time, M, 'non-relativistic'), [start, time]);
  const cone = halfWidth + time;
  const leak = weightOutside(PACKET_GRID, relativistic, cone);
  const newtonLeak = weightOutside(PACKET_GRID, newtonian, cone);

  useAnimationLoop((dt) => {
    setTime((t) => {
      const next = t + dt;
      if (next >= T_MAX) {
        setPlaying(false);
        return T_MAX;
      }
      return next;
    });
  }, playing);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const grid = PACKET_GRID;
      const density = (w: Wave, j: number) => w.re[j] * w.re[j] + w.im[j] * w.im[j];
      let peak = 0;
      for (let j = 0; j < grid.n; j++) peak = Math.max(peak, density(relativistic, j));
      const yRange: [number, number] = logScale ? [LOG_FLOOR, 1] : [0, peak * 1.1];
      const plot = makePlot(width, height, [-X_VIEW, X_VIEW], yRange);
      const value = (d: number) => (logScale ? Math.log10(Math.max(d, 10 ** (LOG_FLOOR - 2))) : d);

      // Outside the light cone of the starting region.
      ctx.fillStyle = 'rgba(167, 139, 250, 0.09)';
      const left = plot.x(-cone);
      const right = plot.x(cone);
      if (left > plot.left) ctx.fillRect(plot.left, plot.top, left - plot.left, plot.height);
      if (right < plot.left + plot.width) ctx.fillRect(right, plot.top, plot.left + plot.width - right, plot.height);

      drawAxes(
        ctx,
        plot,
        [-12, -8, -4, 0, 4, 8, 12],
        logScale ? [-12, -8, -4, 0] : [0, peak / 2, peak],
        {
          xLabel: 'position x (Compton wavelengths)',
          yLabel: logScale ? '|ψ|² (log scale)' : '|ψ|²',
          fmtY: logScale ? (v) => `10^${v === 0 ? '0' : `−${Math.abs(v)}`}` : (v) => fixed(v, 2),
        }
      );

      const curve = (w: Wave): [number, number][] => {
        const pts: [number, number][] = [];
        for (let j = 0; j < grid.n; j += 2) {
          const x = grid.x[j];
          if (x < -X_VIEW || x > X_VIEW) continue;
          pts.push([x, value(density(w, j))]);
        }
        return pts;
      };
      if (newton) drawCurve(ctx, plot, curve(newtonian), INK.dim, 1.5);
      drawCurve(ctx, plot, curve(start), INK.muted, 1, [3, 3]);
      drawCurve(ctx, plot, curve(relativistic), INK.particle, 2);

      // The cone x = ±(w + t).
      ctx.save();
      ctx.strokeStyle = INK.gauge;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      for (const x of [-cone, cone]) {
        if (Math.abs(x) > X_VIEW) continue;
        ctx.beginPath();
        ctx.moveTo(plot.x(x), plot.top);
        ctx.lineTo(plot.x(x), plot.top + plot.height);
        ctx.stroke();
      }
      ctx.restore();
      if (cone < X_VIEW - 0.5) {
        label(ctx, 'light cone', plot.x(cone) + 6, plot.top + 12, INK.gauge);
        label(ctx, 'outside', plot.x(-cone) - 6, plot.top + 12, INK.gauge, 'right');
      }
    },
    [relativistic, newtonian, start, logScale, newton, cone]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="h-[280px] w-full"
        role="img"
        aria-label={`Probability density of a relativistic wave packet at time ${fixed(time, 1)}, with the light cone of its starting region marked; ${sci(leak)} of the probability lies outside the cone`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sci(leak)} label="probability outside the light cone, relativistic" tone="amber" />
          <DemoStat value={percent(newtonLeak)} label="outside the cone with the Newtonian energy" />
          <DemoStat value={fixed(time, 2)} label="time t (units of ħ/mc²)" />
          <DemoStat value={fixed(cone, 2)} label="cone edge: half-width + t" tone="violet" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Half-width of the starting region (Compton wavelengths)"
            value={halfWidth}
            min={0.1}
            max={3}
            step={0.05}
            displayValue={fixed(halfWidth, 2)}
            onValueChange={setHalfWidth}
          />
          <LabeledSlider
            label="Time"
            value={time}
            min={0}
            max={T_MAX}
            step={0.05}
            displayValue={fixed(time, 2)}
            onValueChange={(v) => {
              setPlaying(false);
              setTime(v);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && time >= T_MAX) setTime(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setTime(0);
            }}
          >
            Reset to t = 0
          </ActionButton>
          <ToggleButton pressed={logScale} onPressedChange={setLogScale}>
            Log scale
          </ToggleButton>
          <ToggleButton pressed={newton} onPressedChange={setNewton}>
            Compare Newtonian energy p²/2m
          </ToggleButton>
        </div>
        <Legend
          items={[
            { colour: INK.particle, label: '|ψ(x, t)|² with E = √(p² + m²)' },
            { colour: INK.muted, label: 'the packet at t = 0', dashed: true },
            { colour: INK.gauge, label: 'light cone of the starting region', dashed: true },
            ...(newton ? [{ colour: INK.dim, label: 'with E = p²/2m' }] : []),
          ]}
        />
        <DemoNote>
          Natural units, ħ = c = 1, with m = 1: lengths are in reduced Compton wavelengths 1/m and light moves one unit
          of x per unit of t. The packet starts as cos²(πx/2w), exactly zero outside |x| ≤ w, so anything in the shaded
          region travelled faster than light. Each momentum component is multiplied by e<sup>−iEt</sup> on a ring of
          8,192 points, 80 units round; the Newtonian packet has no speed limit and soon laps the ring.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

// ─────────────────────────── panel 2: the field ───────────────────────────

const FIELD_GRID = makeGrid(1024, 40);
const FIELD_X = 10;
const FIELD_T = 6;
const ROWS = 97;
const TIMES = Array.from({ length: ROWS }, (_, i) => -FIELD_T + (2 * FIELD_T * i) / (ROWS - 1));
const COLUMNS: number[] = [];
for (let j = 0; j < FIELD_GRID.n; j++) if (Math.abs(FIELD_GRID.x[j]) <= FIELD_X) COLUMNS.push(j);
const MAP_MARGIN = { left: 44, right: 12, top: 12, bottom: 36 };

type Term = 'particle' | 'antiparticle' | 'both';

const TERMS: Array<{ value: Term; label: string; tone?: 'amber' | 'cyan' }> = [
  { value: 'particle', label: 'Particle term', tone: 'amber' },
  { value: 'antiparticle', label: 'Antiparticle term', tone: 'cyan' },
  { value: 'both', label: 'Both: the commutator' },
];

/** hsl(hue, 85%, 60%) as RGB, to match phaseColour without building strings per pixel. */
function phaseRgb(angle: number): [number, number, number] {
  const h = ((((angle * 180) / Math.PI) % 360) + 360) % 360;
  const s = 0.85;
  const l = 0.6;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [255 * (r + m), 255 * (g + m), 255 * (b + m)];
}

function valueAt(term: Term, a: Wave, b: Wave, j: number): [number, number] {
  if (term === 'particle') return [a.re[j], a.im[j]];
  if (term === 'antiparticle') return [b.re[j], b.im[j]];
  return [a.re[j] - b.re[j], a.im[j] - b.im[j]];
}

function FieldPanel() {
  const [term, setTerm] = useState<Term>('both');
  const [sliceTime, setSliceTime] = useState(4);
  const [smear, setSmear] = useState(0.1);

  const table = useMemo(() => fieldSpacetime(FIELD_GRID, TIMES, M, smear), [smear]);
  const margin = 8 * smear;
  const report = useMemo(() => causalityReport(FIELD_GRID, table, M, 8 * smear, FIELD_X), [table, smear]);

  // The heat map as a small image: one pixel per grid column and time slice.
  const imageRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const heatmap = () => {
    const key = `${term}:${smear}`;
    if (imageRef.current?.key === key) return imageRef.current.canvas;
    const canvas = document.createElement('canvas');
    canvas.width = COLUMNS.length;
    canvas.height = ROWS;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    const image = ctx.createImageData(COLUMNS.length, ROWS);
    for (let row = 0; row < ROWS; row++) {
      const i = ROWS - 1 - row; // later times at the top
      const a = table.particle[i];
      const b = table.antiparticle[i];
      for (let c = 0; c < COLUMNS.length; c++) {
        const [re, im] = valueAt(term, a, b, COLUMNS[c]);
        const size = Math.hypot(re, im);
        const strength = Math.min(1, (size / 0.3) ** 0.45);
        const [r, g, bl] = phaseRgb(Math.atan2(im, re));
        const o = 4 * (row * COLUMNS.length + c);
        image.data[o] = 10 + (r - 10) * strength;
        image.data[o + 1] = 10 + (g - 10) * strength;
        image.data[o + 2] = 26 + (bl - 26) * strength;
        image.data[o + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    imageRef.current = { key, canvas };
    return canvas;
  };

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-FIELD_X, FIELD_X], [-FIELD_T, FIELD_T], MAP_MARGIN);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(heatmap(), plot.left, plot.top, plot.width, plot.height);
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const x of [-10, -5, 0, 5, 10]) ctx.fillText(String(x).replace('-', '−'), plot.x(x), plot.top + plot.height + 6);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const t of [-6, -3, 0, 3, 6]) ctx.fillText(String(t).replace('-', '−'), plot.left - 6, plot.y(t));
      ctx.restore();
      label(ctx, 'x', plot.left + plot.width / 2, plot.top + plot.height + 28, INK.text, 'center');
      label(ctx, 't', 10, plot.top + plot.height / 2, INK.text);

      // The light cone of the origin.
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.strokeStyle = INK.gauge;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(-FIELD_T), plot.y(-FIELD_T));
      ctx.lineTo(plot.x(FIELD_T), plot.y(FIELD_T));
      ctx.moveTo(plot.x(-FIELD_T), plot.y(FIELD_T));
      ctx.lineTo(plot.x(FIELD_T), plot.y(-FIELD_T));
      ctx.stroke();
      // The slice shown below.
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(sliceTime));
      ctx.lineTo(plot.left + plot.width, plot.y(sliceTime));
      ctx.stroke();
      ctx.restore();
      label(ctx, 'inside the cone', plot.x(0), plot.y(5.2), INK.text, 'center');
      label(ctx, 'outside', plot.x(-7.5), plot.y(0.6), INK.text, 'center');
      label(ctx, 'outside', plot.x(7.5), plot.y(0.6), INK.text, 'center');
      label(ctx, `slice t = ${fixed(sliceTime, 2)}`, plot.left + plot.width - 6, plot.y(sliceTime) - 10, INK.text, 'right');
    },
    [table, term, sliceTime]
  );

  const slice = useMemo(
    () => ({
      a: fieldAmplitude(FIELD_GRID, sliceTime, M, smear, 1),
      b: fieldAmplitude(FIELD_GRID, sliceTime, M, smear, -1),
    }),
    [sliceTime, smear]
  );

  const termColour = term === 'antiparticle' ? INK.antiparticle : INK.particle;
  const sliceRef = useCanvas(
    (ctx, width, height) => {
      const yMax = term === 'both' ? 0.6 : 0.3;
      const plot = makePlot(width, height, [-FIELD_X, FIELD_X], [-yMax, yMax], { ...MAP_MARGIN, top: 10 });
      drawAxes(ctx, plot, [-10, -5, 0, 5, 10], [-yMax, -yMax / 2, 0, yMax / 2, yMax], {
        xLabel: `x, on the slice t = ${fixed(sliceTime, 2)}`,
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: (v) => fixed(v, 2),
      });
      const cone = Math.abs(sliceTime);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.09)';
      if (cone < FIELD_X) {
        ctx.fillRect(plot.left, plot.top, plot.x(-cone) - plot.left, plot.height);
        ctx.fillRect(plot.x(cone), plot.top, plot.left + plot.width - plot.x(cone), plot.height);
      }
      const re: [number, number][] = [];
      const im: [number, number][] = [];
      const exact: [number, number][] = [];
      for (const j of COLUMNS) {
        const x = FIELD_GRID.x[j];
        const [r, i] = valueAt(term, slice.a, slice.b, j);
        re.push([x, r]);
        im.push([x, i]);
        if (term === 'both') exact.push([x, commutatorExactIm(x, sliceTime, M)]);
        else exact.push([x, Math.abs(x) > cone + 0.02 ? amplitudeExactSpacelike(x, sliceTime, M) : NaN]);
      }
      if (term === 'both') {
        drawCurve(ctx, plot, exact, INK.exact, 4);
        drawCurve(ctx, plot, re, INK.muted, 1);
        drawCurve(ctx, plot, im, INK.sampled, 1.5);
      } else {
        drawCurve(ctx, plot, exact, INK.exact, 4);
        drawCurve(ctx, plot, im, termColour, 1.25, [4, 3]);
        drawCurve(ctx, plot, re, termColour, 1.75);
      }
    },
    [slice, term, sliceTime]
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [, py] = pointerPos(e);
    const h = e.currentTarget.clientHeight - MAP_MARGIN.top - MAP_MARGIN.bottom;
    const t = FIELD_T - ((py - MAP_MARGIN.top) / h) * 2 * FIELD_T;
    setSliceTime(Math.max(-FIELD_T, Math.min(FIELD_T, Math.round(t * 20) / 20)));
  };

  const shownOutside =
    term === 'particle' ? report.particleOutside : term === 'antiparticle' ? report.antiparticleOutside : report.commutatorOutside;

  return (
    <DemoFrame>
      <canvas
        ref={mapRef}
        className="h-[300px] w-full cursor-row-resize touch-none"
        role="img"
        aria-label={`Spacetime map of the ${term === 'both' ? 'commutator of the field with itself at the origin' : `${term} term of the two-point function`}; the largest value outside the light cone is ${sci(shownOutside)}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons) setFromPointer(e);
        }}
      />
      <canvas
        ref={sliceRef}
        className="h-[190px] w-full"
        role="img"
        aria-label={`The same quantity along the slice at time ${fixed(sliceTime, 2)}, numerical values against the closed form`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sci(report.particleOutside)} label="largest particle term outside the cone" tone="amber" />
          <DemoStat value={sci(report.antiparticleOutside)} label="largest antiparticle term outside the cone" tone="cyan" />
          <DemoStat value={sci(report.commutatorOutside)} label="largest commutator outside the cone" />
          <DemoStat value={sci(report.insideError)} label="largest gap from the J₀ formula inside the cone" tone="emerald" />
        </div>
        <OptionGroup options={TERMS} value={term} onValueChange={setTerm} aria-label="Which term to show" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Time of the slice (or drag on the map)"
            value={sliceTime}
            min={-FIELD_T}
            max={FIELD_T}
            step={0.05}
            displayValue={fixed(sliceTime, 2)}
            onValueChange={setSliceTime}
          />
          <LabeledSlider
            label="Smearing width of the field (the short-distance cutoff)"
            value={smear}
            min={0.05}
            max={0.3}
            step={0.01}
            displayValue={fixed(smear, 2)}
            onValueChange={setSmear}
            tone="fuchsia"
          />
        </div>
        <DemoCallout tone={term === 'both' ? 'emerald' : term === 'particle' ? 'amber' : 'cyan'}>
          {term === 'both' ? (
            <>
              The difference of the two orderings is zero outside the cone, to rounding error, and follows −(i/2) J
              <sub>0</sub>(m√(t² − x²)) inside it. A measurement of the field here cannot change the statistics of a
              measurement there. Neither term can do this alone.
            </>
          ) : term === 'particle' ? (
            <>
              ⟨0| φ(x, t) φ<sup>†</sup>(0, 0) |0⟩: create a particle at the origin, find it at (x, t). Outside the
              cone it is K<sub>0</sub>(m√(x² − t²))/2π, small and falling like e<sup>−m·distance</sup>, but never zero.
              This is the same leak as in the packet above.
            </>
          ) : (
            <>
              ⟨0| φ<sup>†</sup>(0, 0) φ(x, t) |0⟩: the other ordering, an antiparticle created at (x, t) and found at
              the origin. Outside the cone it is exactly as large as the particle term, with the same phase, so the
              two cancel in the difference.
            </>
          )}
        </DemoCallout>
        <Legend
          items={
            term === 'both'
              ? [
                  { colour: INK.sampled, label: 'imaginary part of the mode sum' },
                  { colour: INK.exact, label: 'closed form −½ J₀(m√(t² − x²)), zero outside' },
                  { colour: INK.muted, label: 'real part (zero)' },
                ]
              : [
                  { colour: termColour, label: 'real part of the mode sum' },
                  { colour: termColour, label: 'imaginary part', dashed: true },
                  { colour: INK.exact, label: 'closed form K₀(m√(x² − t²))/2π outside the cone' },
                ]
          }
        />
        <DemoNote>
          Free charged scalar field in one space dimension, m = 1, ħ = c = 1. Each term is a sum over the 1,024 modes of
          a ring 40 units round. On the map, brightness is the size of the complex value (compressed so that small
          tails show) and hue is its phase: red is positive real, and the commutator, being purely imaginary, shows
          just two hues. The field is averaged over a Gaussian of the smearing width, because at a single point the
          terms are infinite at the origin; “outside” and “inside” in the readouts mean at least 8 smearing widths
          (now {fixed(margin, 2)}) from the cone, for |x| ≤ 10 and |t| ≤ 6. Changing the cutoff blurs the cone’s edge and
          nothing else.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

export function OutsideTheLightCone() {
  return (
    <div className="space-y-6">
      <PacketPanel />
      <FieldPanel />
    </div>
  );
}
