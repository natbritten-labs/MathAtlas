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
import {
  TWO_SLIT,
  largestDifference,
  potentialPhases,
  ringCurrent,
  ringCurrentNumeric,
  ringGroundEnergy,
  ringLevel,
  ringLinkPhases,
  ringSpectrum,
  slitEnvelope,
  symmetricPotential,
  twoSlitIntensity,
  type RingGauge,
  type SolenoidGauge,
} from '@/lib/qft/gauge';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  phaseColour,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading, arrow, inPi } from './shared';

/**
 * The Aharonov–Bohm effect twice over. First as interference: two paths
 * round a solenoid whose field they never touch, with the pattern computed
 * from the vector potential in two different gauges. Then as a spectrum: a
 * ring of sites threaded by the same flux, diagonalised numerically with the
 * phase spread over every link or put on one.
 */

const FLUX_MAX = 2;
const U_MAX = 0.5;
const FRINGE = TWO_SLIT.wavelength / TWO_SLIT.separation;
const FRINGES_SHOWN = U_MAX / FRINGE;
const PATTERN_POINTS = 480;

/** Flux values at which the ring is diagonalised numerically. */
const SCAN = Array.from({ length: 41 }, (_, k) => (k * FLUX_MAX) / 40);
const TASKS_PER_POINT = 4;

interface RingScan {
  n: number;
  /** Tasks finished so far, TASKS_PER_POINT for each flux value. */
  done: number;
  spectra: Record<RingGauge, number[][]>;
  currents: Record<RingGauge, number[]>;
  /** Largest difference between the two gauges' eigenvalues over the scan so far. */
  worst: number;
}

function makeScan(n: number): RingScan {
  return {
    n,
    done: 0,
    spectra: { uniform: [], 'one-link': [] },
    currents: { uniform: [], 'one-link': [] },
    worst: 0,
  };
}

/** One eigen-solve or one numerical derivative; false when the scan is complete. */
function advanceScan(scan: RingScan): boolean {
  const total = SCAN.length * TASKS_PER_POINT;
  if (scan.done >= total) return false;
  const point = Math.floor(scan.done / TASKS_PER_POINT);
  const task = scan.done % TASKS_PER_POINT;
  const flux = SCAN[point];
  // A central difference across a level crossing would average the two slopes.
  const atCrossing = Math.abs(flux - Math.floor(flux) - 0.5) < 1e-6;
  if (task === 0) scan.spectra.uniform.push(ringSpectrum(scan.n, flux, 'uniform'));
  else if (task === 1) {
    scan.spectra['one-link'].push(ringSpectrum(scan.n, flux, 'one-link'));
    scan.worst = Math.max(scan.worst, largestDifference(scan.spectra.uniform[point], scan.spectra['one-link'][point]));
  } else {
    const gauge: RingGauge = task === 2 ? 'uniform' : 'one-link';
    scan.currents[gauge].push(atCrossing ? NaN : ringCurrentNumeric(scan.n, flux, gauge));
  }
  scan.done++;
  return scan.done < total;
}

const GAUGE_OPTIONS: { value: SolenoidGauge; label: string }[] = [
  { value: 'symmetric', label: 'Circulating potential' },
  { value: 'string', label: 'Potential on a line' },
];

const RING_GAUGE_OPTIONS: { value: RingGauge; label: string }[] = [
  { value: 'uniform', label: 'Phase spread over every link' },
  { value: 'one-link', label: 'Phase all on one link' },
];

export function AharonovBohm() {
  const [flux, setFlux] = useState(0.25);
  const [gauge, setGauge] = useState<SolenoidGauge>('symmetric');
  const [probe, setProbe] = useState(0.2);
  const [sites, setSites] = useState(12);
  const [ringGauge, setRingGauge] = useState<RingGauge>('uniform');
  const [, setTick] = useState(0);

  // ---- Panel 1: two slits ----
  const us = useMemo(
    () => Array.from({ length: PATTERN_POINTS + 1 }, (_, k) => -U_MAX + (2 * U_MAX * k) / PATTERN_POINTS),
    [],
  );
  const pattern = useMemo(() => {
    const here = us.map((u) => twoSlitIntensity(TWO_SLIT, gauge, flux, u));
    const other = us.map((u) => twoSlitIntensity(TWO_SLIT, gauge === 'symmetric' ? 'string' : 'symmetric', flux, u));
    const none = us.map((u) => twoSlitIntensity(TWO_SLIT, gauge, 0, u));
    return { here, other, none, gaugeDifference: largestDifference(here, other) };
  }, [us, gauge, flux]);
  const phases = potentialPhases(TWO_SLIT, gauge, flux, probe);
  const otherPhases = potentialPhases(TWO_SLIT, gauge === 'symmetric' ? 'string' : 'symmetric', flux, probe);
  const shift = flux - Math.round(flux);
  const wholeQuantum = Math.abs(shift) < 0.005 && flux > 0.5;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const mid = height / 2;
      const source: [number, number] = [0.06 * width, mid];
      const barrierX = 0.3 * width;
      const slitY = 0.17 * height;
      const solenoid: [number, number] = [barrierX + 0.09 * width, mid];
      const screenX = width - 22;
      const reach = mid - 18;
      const yOf = (u: number) => mid - (u / U_MAX) * reach;

      // The vector potential.
      if (gauge === 'symmetric') {
        const stepPx = width < 480 ? 30 : 36;
        for (let px = stepPx / 2; px < screenX - 12; px += stepPx) {
          for (let py = stepPx / 2; py < height; py += stepPx) {
            const r = Math.hypot(px - solenoid[0], py - solenoid[1]);
            if (r < 13 || Math.abs(px - barrierX) < 5) continue;
            // Canvas y points down, so flip it going in and coming out.
            const a = symmetricPotential([px, -py], [solenoid[0], -solenoid[1]]);
            const size = Math.hypot(a[0], a[1]);
            const length = Math.min(15, 5200 * flux * size);
            if (length < 1.2) continue;
            const ux = a[0] / size;
            const uy = -a[1] / size;
            ctx.globalAlpha = Math.min(1, 0.3 + length / 14);
            arrow(ctx, px - (ux * length) / 2, py - (uy * length) / 2, px + (ux * length) / 2, py + (uy * length) / 2, INK.gauge, 1.5, 4);
          }
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = INK.gaugeSoft;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(solenoid[0], solenoid[1]);
        ctx.lineTo(solenoid[0], 0);
        ctx.stroke();
        const length = 16 * Math.min(1, flux);
        if (length > 1.2) {
          for (let py = solenoid[1] - 16; py > 6; py -= 15) {
            arrow(ctx, solenoid[0] + length / 2, py, solenoid[0] - length / 2, py, INK.gauge, 1.75, 4.5);
          }
        }
        label(ctx, 'A = 0 except on this line', solenoid[0] + 12, 14, INK.gauge);
      }

      // Barrier with two slits.
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 4;
      const gap = 7;
      ctx.beginPath();
      ctx.moveTo(barrierX, 0);
      ctx.lineTo(barrierX, mid - slitY - gap);
      ctx.moveTo(barrierX, mid - slitY + gap);
      ctx.lineTo(barrierX, mid + slitY - gap);
      ctx.moveTo(barrierX, mid + slitY + gap);
      ctx.lineTo(barrierX, height);
      ctx.stroke();

      // The screen, lit by the computed intensity.
      for (let py = 2; py < height - 2; py++) {
        const u = ((mid - py) / reach) * U_MAX;
        if (Math.abs(u) > U_MAX) continue;
        const intensity = twoSlitIntensity(TWO_SLIT, gauge, flux, u);
        ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(1, 0.04 + intensity).toFixed(3)})`;
        ctx.fillRect(screenX, py, 14, 1.2);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(screenX - 0.5, mid - reach, 15, 2 * reach);

      // The two paths to the probe.
      const end: [number, number] = [screenX, yOf(probe)];
      ctx.lineWidth = 1.75;
      for (const sign of [-1, 1]) {
        ctx.strokeStyle = sign < 0 ? INK.particle : INK.antiparticle;
        ctx.beginPath();
        ctx.moveTo(source[0], source[1]);
        ctx.lineTo(barrierX, mid + sign * slitY);
        ctx.lineTo(end[0], end[1]);
        ctx.stroke();
      }
      disc(ctx, source[0], source[1], 4, INK.text);
      label(ctx, 'source', source[0] - 4, source[1] + 16, INK.dim);
      disc(ctx, end[0], end[1], 4, INK.text);

      // The solenoid.
      disc(ctx, solenoid[0], solenoid[1], 7, INK.gauge);
      disc(ctx, solenoid[0], solenoid[1], 2.5, INK.background);
      label(ctx, 'solenoid', solenoid[0] + 12, solenoid[1] + 1, INK.gauge);

      label(ctx, `upper path: ${inPi(phases.upper)}`, barrierX + 10, mid - slitY - 22, INK.particle);
      label(ctx, `lower path: ${inPi(phases.lower)}`, barrierX + 10, mid + slitY + 22, INK.antiparticle);
      label(ctx, 'screen', screenX + 14, height - 9, INK.dim, 'right');
    },
    [flux, gauge, probe, phases.upper, phases.lower],
  );

  const patternRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-FRINGES_SHOWN, FRINGES_SHOWN], [0, 1.12], {
        left: 40,
        right: 12,
        top: 28,
        bottom: 40,
      });
      drawAxes(ctx, plot, [-4, -3, -2, -1, 0, 1, 2, 3, 4], [0, 0.5, 1], {
        xLabel: 'position on the screen, in fringe spacings',
      });
      const xs = us.map((u) => u / FRINGE);
      drawCurve(ctx, plot, us.map((u, k) => [xs[k], slitEnvelope(TWO_SLIT, u)] as [number, number]), INK.open, 1.25, [5, 4]);
      drawCurve(ctx, plot, pattern.none.map((v, k) => [xs[k], v] as [number, number]), INK.muted, 1);
      drawCurve(ctx, plot, pattern.here.map((v, k) => [xs[k], v] as [number, number]), INK.exact, 2);
      for (let k = 0; k < xs.length; k += 8) disc(ctx, plot.x(xs[k]), plot.y(pattern.other[k]), 1.6, INK.text);
      verticalMarker(ctx, plot, probe / FRINGE, INK.text);
      label(ctx, 'this gauge', plot.left + 4, 13, INK.exact);
      label(ctx, '• other gauge', plot.left + 78, 13, INK.text);
      label(ctx, 'no flux', plot.left + plot.width, 13, INK.muted, 'right');
    },
    [us, pattern, probe],
  );

  const moveProbe = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const fringe = -FRINGES_SHOWN + ((px - 40) / Math.max(1, w - 52)) * 2 * FRINGES_SHOWN;
    setProbe(Math.max(-U_MAX, Math.min(U_MAX, fringe * FRINGE)));
  };

  // ---- Panel 2: the ring ----
  const scan = useMemo(() => makeScan(sites), [sites]);
  const scanTotal = SCAN.length * TASKS_PER_POINT;
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let more = true;
      while (more && performance.now() - start < budgetMs) more = advanceScan(scan);
      setTick((t) => t + 1);
      return more;
    },
    scan.done < scanTotal,
    { budgetMs: 6 },
  );

  const here = useMemo(
    () => ({ uniform: ringSpectrum(sites, flux, 'uniform'), oneLink: ringSpectrum(sites, flux, 'one-link') }),
    [sites, flux],
  );
  const hereDifference = largestDifference(here.uniform, here.oneLink);
  const groundNumeric = (ringGauge === 'uniform' ? here.uniform : here.oneLink)[0];
  const groundExact = ringGroundEnergy(sites, flux);
  const current = ringCurrent(sites, flux);
  const fluxGrid = useMemo(() => Array.from({ length: 401 }, (_, k) => (k * FLUX_MAX) / 400), []);

  const ringRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const r = Math.min(width, height) / 2 - 30;
      const theta = ringLinkPhases(sites, flux, ringGauge);
      const at = (j: number): [number, number] => {
        const a = Math.PI / 2 - (2 * Math.PI * j) / sites;
        return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
      };
      for (let j = 0; j < sites; j++) {
        const [x0, y0] = at(j);
        const [x1, y1] = at(j + 1);
        ctx.strokeStyle = Math.abs(theta[j]) < 1e-12 ? INK.grid : phaseColour(theta[j]);
        ctx.lineWidth = Math.abs(theta[j]) < 1e-12 ? 1.5 : 4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      for (let j = 0; j < sites; j++) {
        const [x, y] = at(j);
        disc(ctx, x, y, sites > 24 ? 2.5 : 4, INK.particle);
      }
      disc(ctx, cx, cy, 9, INK.gauge);
      disc(ctx, cx, cy, 3.5, INK.background);
      label(ctx, `flux ${fixed(flux, 2)} Φ_0`, cx, cy + 22, INK.gauge, 'center');
      label(ctx, ringGauge === 'uniform' ? `${inPi(theta[0], 3)} on each link` : `${inPi(theta[sites - 1])} on one link`, cx, 13, INK.text, 'center');
      // A circulating arrow for the current.
      if (Math.abs(current) > 1e-9) {
        const dir = current > 0 ? 1 : -1;
        const rr = r * 0.55;
        const sweep = Math.min(1.9, 0.4 + 6 * Math.abs(current));
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 2;
        ctx.beginPath();
        // Positive current drawn anticlockwise on screen.
        ctx.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 - dir * sweep, dir > 0);
        ctx.stroke();
        const endAngle = -Math.PI / 2 - dir * sweep;
        const ex = cx + rr * Math.cos(endAngle);
        const ey = cy + rr * Math.sin(endAngle);
        arrow(ctx, ex, ey, ex + dir * 7 * Math.sin(endAngle), ey - dir * 7 * Math.cos(endAngle), INK.exact, 2, 7);
      }
    },
    [sites, flux, ringGauge, current],
  );

  const spectrumRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, FLUX_MAX], [-2.25, 2.25], { left: 40, right: 12, top: 28, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [-2, -1, 0, 1, 2], { xLabel: 'flux through the ring, Φ/Φ_0', yLabel: 'energy' });
      for (let m = 0; m < sites; m++) {
        drawCurve(ctx, plot, fluxGrid.map((f) => [f, ringLevel(sites, m, f)] as [number, number]), INK.exactSoft, 1);
      }
      drawCurve(ctx, plot, fluxGrid.map((f) => [f, ringGroundEnergy(sites, f)] as [number, number]), INK.exact, 2.25);
      const numeric = scan.spectra[ringGauge];
      const radius = sites > 20 ? 1.2 : 1.8;
      numeric.forEach((levels, k) => {
        for (const e of levels) disc(ctx, plot.x(SCAN[k]), plot.y(e), radius, INK.sampled);
      });
      verticalMarker(ctx, plot, flux, INK.text);
      label(ctx, 'formula', plot.left + 4, 13, INK.exact);
      label(ctx, '• diagonalised', plot.left + 58, 13, INK.sampled);
    },
    [sites, flux, ringGauge, scan, scan.done, fluxGrid],
  );

  const currentRef = useCanvas(
    (ctx, width, height) => {
      const peak = (4 * Math.PI * Math.sin(Math.PI / sites)) / sites;
      const top = 1.25 * peak;
      const plot = makePlot(width, height, [0, FLUX_MAX], [-top, top], { left: 46, right: 12, top: 28, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [-peak, 0, peak], {
        xLabel: 'flux through the ring, Φ/Φ_0',
        fmtY: (v) => sig(v, 2),
      });
      // Break the curve at the level crossings.
      const pts = fluxGrid.map((f) => {
        const frac = f - Math.floor(f);
        return [f, Math.abs(frac - 0.5) < 1e-9 ? NaN : ringCurrent(sites, f)] as [number, number];
      });
      drawCurve(ctx, plot, pts, INK.exact, 2);
      scan.currents[ringGauge].forEach((c, k) => {
        if (Number.isFinite(c)) disc(ctx, plot.x(SCAN[k]), plot.y(c), 2.2, INK.sampled);
      });
      verticalMarker(ctx, plot, flux, INK.text);
      disc(ctx, plot.x(flux), plot.y(current), 4, INK.text);
      label(ctx, 'current −dE/dΦ', plot.left + 4, 13, INK.exact);
      label(ctx, '• numerical slope', plot.left + plot.width, 13, INK.sampled, 'right');
    },
    [sites, flux, ringGauge, scan, scan.done, current, fluxGrid],
  );

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Two paths round a field they never touch">
        The magnetic field is confined to the solenoid; along both paths it is zero. Slide the flux and watch the
        fringes move under a fixed envelope, then change the potential and watch nothing move. Drag on the plot to
        move the point on the screen.
      </PanelHeading>
      <div className="grid lg:grid-cols-5" style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[300px] w-full lg:col-span-3 lg:h-[340px]"
          role="img"
          aria-label={`A two-slit experiment seen from above with a solenoid carrying ${fixed(flux, 2)} flux quanta between the slits, the vector potential drawn as arrows in the ${
            gauge === 'symmetric' ? 'circulating' : 'line'
          } gauge, and the interference pattern on the screen`}
        />
        <canvas
          ref={patternRef}
          className="h-[260px] w-full cursor-ew-resize touch-none lg:col-span-2 lg:h-[340px]"
          role="img"
          aria-label={`Intensity across the screen: fringes shifted by ${fixed(shift, 2)} of a fringe spacing under the single-slit envelope; the two gauges differ by at most ${sig(pattern.gaugeDifference, 2)}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            moveProbe(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons || e.pointerType === 'touch') moveProbe(e);
          }}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="Flux in the solenoid, in flux quanta Φ_0 = h/e (used by both panels)"
          value={flux}
          displayValue={`${fixed(flux, 2)} Φ_0`}
          min={0}
          max={FLUX_MAX}
          step={0.01}
          onValueChange={setFlux}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Vector potential:</span>
          <OptionGroup aria-label="Vector potential" options={GAUGE_OPTIONS} value={gauge} onValueChange={setGauge} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(shift, 2)} fringes`} label="shift of the pattern (the flux, less whole quanta)" tone="emerald" />
          <DemoStat
            value={`${inPi(phases.upper)}, ${inPi(phases.lower)}`}
            label="phase from A along the upper and lower path, this gauge"
            tone="violet"
          />
          <DemoStat
            value={`${inPi(otherPhases.upper)}, ${inPi(otherPhases.lower)}`}
            label="the same two phases in the other gauge"
            tone="violet"
          />
          <DemoStat value={sig(pattern.gaugeDifference, 2)} label="largest difference between the two gauges’ patterns" tone="emerald" />
        </div>
        <DemoCallout tone="violet">
          {flux === 0 ? (
            <>No flux: the ordinary two-slit pattern, with its brightest fringe in the middle.</>
          ) : wholeQuantum ? (
            <>
              A whole number of flux quanta: the two paths differ by a phase of {inPi(phases.lower - phases.upper)}, a
              whole number of turns, and the pattern is exactly the one with no flux at all. No interference experiment
              outside the solenoid can tell {fixed(flux, 2)} quanta from none.
            </>
          ) : (
            <>
              The phase each path collects from A is different in the two gauges, and neither is observable. Their
              difference, {inPi(phases.lower - phases.upper)}, is the same in both: it is 2π times the flux enclosed
              between the paths. That difference slides the fringes by {fixed(shift, 2)} of a spacing, though no
              electron has passed through any magnetic field.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="The same flux, seen in a spectrum">
        One electron hopping round a ring of sites that encloses the solenoid. The energy levels are found by
        diagonalising the hopping matrix at 41 values of the flux, and the current is the slope of the lowest level.
      </PanelHeading>
      <div className="grid sm:grid-cols-2 lg:grid-cols-7" style={{ background: INK.background }}>
        <canvas
          ref={ringRef}
          className="h-[240px] w-full sm:col-span-2 lg:col-span-2 lg:h-[300px]"
          role="img"
          aria-label={`A ring of ${sites} sites round a solenoid, with the phase ${
            ringGauge === 'uniform' ? 'spread evenly over every link' : 'all on one link'
          }`}
        />
        <canvas
          ref={spectrumRef}
          className="h-[280px] w-full lg:col-span-3 lg:h-[300px]"
          role="img"
          aria-label={`The ${sites} energy levels of the ring against flux, from the formula and from numerical diagonalisation; they repeat every flux quantum. Lowest level at this flux: ${fixed(groundExact, 6)}.`}
        />
        <canvas
          ref={currentRef}
          className="h-[280px] w-full lg:col-span-2 lg:h-[300px]"
          role="img"
          aria-label={`The persistent current of the lowest level against flux: a sawtooth with period one flux quantum. At this flux it is ${sig(current, 3)}.`}
        />
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Sites on the ring"
            value={sites}
            min={6}
            max={40}
            step={1}
            onValueChange={(v) => setSites(Math.round(v))}
          />
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup aria-label="Where the phase is put" options={RING_GAUGE_OPTIONS} value={ringGauge} onValueChange={setRingGauge} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(groundNumeric, 9)} label="lowest level, diagonalised in this gauge" tone="emerald" />
          <DemoStat value={sig(groundNumeric - groundExact, 2)} label="minus the formula −2 cos(2πΦ/NΦ_0)" tone="emerald" />
          <DemoStat
            value={sig(Math.max(hereDifference, scan.worst), 2)}
            label={`largest difference between the two gauges, all levels${
              scan.done < scanTotal ? ` (scan ${Math.floor(scan.done / TASKS_PER_POINT)}/${SCAN.length})` : ', whole scan'
            }`}
            tone="emerald"
          />
          <DemoStat value={sig(current, 3)} label="persistent current −dE/dΦ at this flux" tone="violet" />
        </div>
        <DemoNote>
          Natural units ħ = c = 1; flux is in units of the flux quantum Φ<sub>0</sub> = h/e, so one unit is a phase of
          2π for a charge e. Panel 1 is schematic and not to scale: the pattern is computed for slits 8 wavelengths
          apart and 2.5 wavelengths wide, on a screen far away. Amber and blue lines are the two paths; violet arrows
          are the vector potential A; the emerald curve is the pattern in the chosen gauge and the white dots are the
          other gauge; the grey curve is the pattern with no flux and the dashed curve the single-slit envelope. In
          the second gauge A is zero except on a line running up from the solenoid, where it is concentrated. Panel 2:
          energies are in units of the hopping amplitude, the current in hopping amplitudes per flux quantum; emerald
          is the formula and lime dots are numerical (eigenvalues, and a central difference of the lowest one with
          step 10<sup>−4</sup>). The ring is capped at 40 sites.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
