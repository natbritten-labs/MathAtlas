'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Evaporation, atomEnergy, cloudTemperature, createEvaporation, phaseSpaceGain, stepEvaporation } from '@/lib/thermo/quantum-gases';
import { INK, disc, drawAxes, drawCurve, heatColour, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { line, stairs, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped, grip, power } from '../Boltzmann/shared';

/** Atoms in a trap whose edge is lowered: the fastest leave, the rest settle, and the cloud cools. */

const START = 3000;
const EDGE = 14;
const DT = 0.04;
const FEWEST = 25;
const BINS = 40;
const MARGIN = { left: 48, right: 14, top: 20, bottom: 38 };

interface Sim {
  cloud: Evaporation;
  edge: number;
  path: [number, number][];
}
const fresh = (seed: number): Sim => ({ cloud: createEvaporation(START, seed), edge: EDGE, path: [] });

export function EvaporationPanel() {
  const [auto, setAuto] = useState(true);
  const [eta, setEta] = useState(6);
  const [collide, setCollide] = useState(true);
  const [running, setRunning] = useState(true);
  const [held, setHeld] = useState(false);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(4);
  const ref = useRef<Sim | null>(null);
  if (!ref.current) ref.current = fresh(seed.current);
  const s = ref.current;

  const T = cloudTemperature(s.cloud);
  const done = s.cloud.n <= FEWEST;
  const span = Math.max(3, 1.15 * Math.min(EDGE, Math.max(s.edge, 8 * T)));

  const advance = () => {
    for (let k = 0; k < 2 && s.cloud.n > FEWEST; k++) {
      if (auto) s.edge = Math.min(s.edge, eta * cloudTemperature(s.cloud));
      stepEvaporation(s.cloud, DT, s.edge, collide);
    }
    const point: [number, number] = [Math.log10(s.cloud.n), Math.log10(cloudTemperature(s.cloud))];
    const last = s.path[s.path.length - 1];
    if (Number.isFinite(point[1]) && (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) > 0.01)) s.path.push(point);
    redraw();
  };
  useAnimationLoop(advance, running && visible && !done);

  const trapRef = useCanvas(
    (ctx, w, h) => {
      const rEdge = Math.sqrt(2 * s.edge);
      const scale = (Math.min(w, h) / 2 - 12) / Math.sqrt(2 * Math.max(s.edge, 8 * T) + 0.05);
      const { cloud } = s;
      const shown = Math.min(cloud.n, 3000);
      for (let i = 0; i < shown; i++) {
        disc(ctx, w / 2 + cloud.x[3 * i] * scale, h / 2 + cloud.x[3 * i + 1] * scale, 1.6, heatColour(atomEnergy(cloud, i) / (8 * T)));
      }
      ctx.strokeStyle = INK.hot;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, rEdge * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `${cloud.n} atoms; the picture follows the cloud`, w / 2, 12, INK.dim, 'center', SMALL);
    },
    [tick, held],
  );

  const plotFor = (w: number, h: number) => makePlot(w, h, [0, span], [0, 0.34 / T], MARGIN);
  const histRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const ticks = span > 8 ? [0, 4, 8, 12, 16] : span > 3.5 ? [0, 2, 4, 6, 8] : [0, 1, 2, 3];
      drawAxes(ctx, plot, ticks.filter((v) => v <= span), [], { xLabel: 'energy of an atom', yLabel: 'share of atoms' });
      const density = new Float64Array(BINS);
      for (let i = 0; i < s.cloud.n; i++) {
        const b = Math.floor((atomEnergy(s.cloud, i) / span) * BINS);
        if (b < BINS) density[b] += BINS / span / s.cloud.n;
      }
      const pts = stairs(density, 0, span);
      clipped(ctx, plot, () => {
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        pts.forEach(([x, y]) => ctx.lineTo(plot.x(x), plot.y(y)));
        ctx.lineTo(plot.x(span), plot.y(0));
        ctx.fillStyle = 'rgba(203, 213, 225, 0.25)';
        ctx.fill();
        ctx.fillStyle = 'rgba(251, 113, 133, 0.14)';
        ctx.fillRect(plot.x(s.edge), plot.top, plot.x(span) - plot.x(s.edge), plot.height);
      });
      drawCurve(ctx, plot, pts, INK.measured, 1.5);
      const bell = Array.from({ length: 151 }, (_, i): [number, number] => {
        const e = (span * i) / 150;
        return [e, ((e * e) / (2 * T ** 3)) * Math.exp(-e / T)];
      });
      drawCurve(ctx, plot, bell, INK.exact, 2, [6, 4]);
      if (s.edge < span) {
        line(ctx, plot.x(s.edge), plot.top, plot.x(s.edge), plot.top + plot.height, INK.hot, 2);
        grip(ctx, plot.x(s.edge), plot.top + 14, INK.hot, held);
        label(ctx, 'the edge', plot.x(s.edge) - 12, plot.top + 14, INK.hot, 'right', SMALL);
      }
    },
    [tick, held],
  );
  const drag = useDrag(
    (x) => {
      const el = histRef.current;
      if (!el) return;
      s.edge = clamp(plotFor(el.clientWidth, el.clientHeight).xInv(x), 0.3 * T, EDGE);
      redraw();
    },
    () => {
      setAuto(false);
      setHeld(true);
    },
  );

  const pathRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [3.6, 1.3], [-2.2, 0.15], { ...MARGIN, left: 56 });
      drawAxes(ctx, plot, [3, 2], [-2, -1, 0], { xLabel: 'atoms left', yLabel: 'temperature (start = 1)', fmtX: power, fmtY: power });
      const n0 = Math.log10(START);
      clipped(ctx, plot, () => {
        [0, 1, 2, 3, 4, 5].forEach((g) => {
          // N/T³ = 10^g of the start.
          const at = (u: number) => (u - n0 - g) / 3;
          line(ctx, plot.x(3.6), plot.y(at(3.6)), plot.x(1.3), plot.y(at(1.3)), INK.grid);
          label(ctx, g === 0 ? 'no denser' : `10^${g}`, plot.x(g === 0 ? 2 : g < 4 ? 3.35 : 2.9), plot.y(at(g === 0 ? 2 : g < 4 ? 3.35 : 2.9)), INK.dim, 'center', SMALL);
        });
      });
      drawCurve(ctx, plot, s.path, INK.accent, 2.5);
      const last = s.path[s.path.length - 1];
      if (last) clipped(ctx, plot, () => disc(ctx, plot.x(last[0]), plot.y(last[1]), 5, INK.accent));
    },
    [tick],
  );

  const gain = phaseSpaceGain(s.cloud);
  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={trapRef} className="h-[280px] w-full" role="img" aria-label={`${s.cloud.n} atoms in a trap, seen from above.`} />
        <canvas ref={pathRef} className="h-[280px] w-full" role="img" aria-label="Temperature against the number of atoms left; diagonal lines mark equal phase-space density." />
      </div>
      <canvas
        ref={histRef}
        style={{ background: INK.background }}
        className="h-[210px] w-full cursor-ew-resize touch-pan-y"
        role="img"
        aria-label="How the atoms' energies are spread, with the edge of the trap. Drag the edge."
        {...drag}
        onPointerUp={() => {
          drag.onPointerUp();
          setHeld(false);
        }}
      />
      <DemoControls>
        <SimButtons
          running={running && !done}
          onToggle={() => setRunning(!running)}
          onStep={advance}
          onReset={() => {
            seed.current++;
            ref.current = fresh(seed.current);
            setRunning(true);
            redraw();
          }}
          resetLabel="Fill the trap again"
        >
          <ToggleButton pressed={auto} onPressedChange={setAuto} tone="rose">
            Lower the edge as it cools
          </ToggleButton>
          <ToggleButton pressed={collide} onPressedChange={setCollide}>
            Atoms collide
          </ToggleButton>
        </SimButtons>
        <LabeledSlider label="How far above kT to keep the edge (or drag the edge yourself)" value={eta} displayValue={`${fixed(eta, 1)} kT`} min={4.2} max={8} step={0.1} onValueChange={setEta} disabled={!auto} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${s.cloud.n} of ${START}`} label="atoms left" />
          <DemoStat value={sig(T, 3)} label="temperature, from 1 at the start (average energy over 3k)" tone="rose" />
          <DemoStat value={`× ${sig(gain, 3)}`} label="phase-space density at the centre, N/T³" tone="teal" />
          <DemoStat value={sig(s.cloud.collisions, 3)} label="collisions so far" />
        </div>
        <DemoCallout>
          {done
            ? 'Too few atoms are left to speak of a temperature. Fill the trap again, and try keeping the edge higher: slower, but it wastes fewer.'
            : !collide
              ? 'Without collisions the fast ones leave once and that is all: nobody is promoted to take their place. Cooling by evaporation needs the atoms left behind to share out what they have.'
              : auto && eta < 5
                ? 'A low edge is quick and wasteful: many atoms leave with little more than the average, and the numbers run out.'
                : 'Every atom that goes takes several times its share of energy, and collisions promote others to the edge. It is how a hot drink cools. Fewer atoms at a lower temperature means the cloud shrinks, and the density in phase space climbs although most of the atoms are lost.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>energies of the atoms</Key>
          <Key colour={INK.exact} dashed>
            Boltzmann at this temperature
          </Key>
          <Key colour={INK.hot}>the edge of the trap</Key>
        </Legend>
        <DemoNote>
          Classical atoms in a round harmonic trap in three dimensions, in units where the atom’s mass, the trap’s frequency and the first kT are 1. They swing exactly; collisions keep energy and momentum and are drawn at
          random among neighbours in small cells, at a rate set by their relative speed. A cut-off spread is not quite a thermal one, so the temperature is nominal. Sodium in 1995 gained a factor of a million this way in seven
          seconds; rubidium began with 4 × 10⁶ atoms at 90 µK and reached 170 nK with 2 × 10⁴.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
