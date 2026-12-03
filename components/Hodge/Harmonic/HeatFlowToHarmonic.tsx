'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { d0, faceVectors, hodgeDecomposition, implicitHeatStep, integrate, seededRandom } from '@/lib/hodge/dec';
import { bumpPotential, combine, distance, energy, swirlForm, type Bump } from '@/lib/hodge/harmonic';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ActionButton } from '@/components/shared/DemoControls';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { type Surface, type SurfaceId, fmt, mixColour, sci, useSurface } from './surfaces';
import { arrowScale, faceDifference, shadeFaces, tickLabel, ticks } from './drawing';
import { LoopName, loopColour } from './LoopName';

/**
 * Heat flow ∂ω/∂t = −Δω on a torus or a genus-2 surface, from a messy flow ω₀ = h + dα (or, with the
 * swirl switched on, h + dα + δβ). Each animation frame takes one implicit (backward Euler) step; the
 * steps start tiny, so the first fast smoothing can be seen, and grow. The harmonic part of ω₀ is found
 * once, independently, by the Hodge decomposition, and the readouts compare the flow with it.
 */

type G = 1 | 2;
type Mode = 'closed' | 'swirl';

const IDS: Record<G, SurfaceId> = { 1: 'torus-fine', 2: 'genus2-fine' };
/** the periods of h round a₁, b₁, a₂, b₂ */
const PERIODS: Record<G, number[]> = { 1: [1, 0.5], 2: [1, -0.4, 0.6, 0.3] };
const WIDTH: Record<G, number> = { 1: 0.45, 2: 0.32 };
/** ‖dα‖² and ‖δβ‖² for the default bumps, as multiples of ‖h‖² */
const GRADIENT_SHARE = 9;
const SWIRL_SHARE = 5;

const DT_FIRST = 0.002;
const DT_GROWTH = 1.15;
const DT_MAX = 0.12;
const T_LIMIT = 120;

const dtAt = (k: number) => Math.min(DT_MAX, DT_FIRST * DT_GROWTH ** k);

function defaultBumps(surface: Surface): Bump[] {
  const r = seededRandom(17 + surface.genus);
  const g = surface.genus as G;
  return Array.from({ length: 7 }, (_, i) => ({
    vertex: Math.floor(r() * surface.mesh.vertexCount),
    height: (i % 2 === 0 ? 1 : -1) * (0.7 + 0.6 * r()),
    width: WIDTH[g],
  }));
}

export function HeatFlowToHarmonic() {
  const [genus, setGenus] = useState<G>(1);
  const surface = useSurface(IDS[genus]);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[
            { value: 1 as G, label: 'Doughnut (genus 1)' },
            { value: 2 as G, label: 'Two holes (genus 2)' },
          ]}
          value={genus}
          onValueChange={setGenus}
          aria-label="Which surface"
        />
      </DemoControls>
      {surface ? (
        <HeatPanel key={surface.id} surface={surface} />
      ) : (
        <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">Computing the surface and its harmonic flows…</div>
      )}
    </DemoFrame>
  );
}

interface Sim {
  w: Float64Array;
  t: number;
  k: number;
  history: { t: number; energy: number }[];
  settled: boolean;
}

function HeatPanel({ surface }: { surface: Surface }) {
  const g = surface.genus as G;
  const { mesh, stars, dual, loops, drawn } = surface;
  const [mode, setMode] = useState<Mode>('closed');
  const [bumps, setBumps] = useState<Bump[]>(() => defaultBumps(surface));
  const [running, setRunning] = useState(false);

  const h = useMemo(() => combine(PERIODS[g], dual, mesh.edgeCount), [g, dual, mesh]);
  const hEnergy = useMemo(() => energy(stars, h), [stars, h]);

  // Scale the bumps once per surface so the default gradient and swirl carry fixed shares of the energy.
  const { gradScale, swirlScale } = useMemo(() => {
    const base = defaultBumps(surface);
    const grad = d0(mesh, bumpPotential(mesh, base));
    const swirl = swirlForm(mesh, stars, base);
    const eg = energy(stars, grad);
    const es = energy(stars, swirl);
    return { gradScale: eg > 0 ? Math.sqrt((GRADIENT_SHARE * hEnergy) / eg) : 0, swirlScale: es > 0 ? Math.sqrt((SWIRL_SHARE * hEnergy) / es) : 0 };
  }, [surface, mesh, stars, hEnergy]);

  const omega0 = useMemo(() => {
    const grad = d0(mesh, bumpPotential(mesh, bumps));
    if (mode === 'closed') return combine([1, gradScale], [h, grad], mesh.edgeCount);
    const swirl = swirlForm(mesh, stars, bumps);
    return combine([1, gradScale, swirlScale], [h, grad, swirl], mesh.edgeCount);
  }, [mesh, stars, bumps, mode, h, gradScale, swirlScale]);

  // The harmonic part of the starting flow, found by the Hodge decomposition, not by the flow.
  const target = useMemo(() => hodgeDecomposition(mesh, stars, omega0).harmonic, [mesh, stars, omega0]);
  const floor = useMemo(() => energy(stars, target), [stars, target]);
  const targetVectors = useMemo(() => faceVectors(mesh, target), [mesh, target]);
  const scale = useMemo(() => arrowScale(mesh, targetVectors), [mesh, targetVectors]);
  const periods0 = useMemo(() => loops.map((l) => integrate(omega0, l)), [loops, omega0]);

  const fresh = (): Sim => ({ w: omega0, t: 0, k: 0, history: [{ t: 0, energy: energy(stars, omega0) }], settled: false });
  const [sim, setSim] = useState<Sim>(fresh);
  // Restart whenever the starting flow changes (a bump added, the swirl switched).
  useEffect(() => {
    setSim({ w: omega0, t: 0, k: 0, history: [{ t: 0, energy: energy(stars, omega0) }], settled: false });
  }, [omega0, stars]);

  const step = () => {
    if (sim.settled) return;
    const dt = dtAt(sim.k);
    const w = implicitHeatStep(mesh, stars, sim.w, dt);
    const t = sim.t + dt;
    const settled = distance(stars, w, target) <= 1e-7 * Math.sqrt(Math.max(floor, 1e-300)) || t >= T_LIMIT;
    setSim({ w, t, k: sim.k + 1, history: [...sim.history, { t, energy: energy(stars, w) }], settled });
  };

  useAnimationLoop(step, running && !sim.settled);
  useEffect(() => {
    if (sim.settled) setRunning(false);
  }, [sim.settled]);

  const vectors = useMemo(() => faceVectors(mesh, sim.w), [mesh, sim.w]);
  const rough = useMemo(() => faceDifference(vectors, targetVectors), [vectors, targetVectors]);
  const roughLimit = useMemo(() => {
    const v0 = faceDifference(faceVectors(mesh, omega0), targetVectors);
    let m = 0;
    let typical = 0;
    for (let f = 0; f < v0.length; f++) {
      m = Math.max(m, v0[f]);
      typical = Math.max(typical, Math.hypot(targetVectors[3 * f], targetVectors[3 * f + 1], targetVectors[3 * f + 2]));
    }
    // Never below a fraction of h's own size, so a flow that is already harmonic is not shaded.
    return Math.max(0.5 * m, 0.25 * typical);
  }, [mesh, omega0, targetVectors]);
  const messColour = mode === 'closed' ? INK.exact : INK.coexact;
  const colours = useMemo(() => shadeFaces(rough, roughLimit, messColour), [rough, roughLimit, messColour]);

  const currentEnergy = sim.history[sim.history.length - 1].energy;
  const dist = distance(stars, sim.w, target);
  const share = currentEnergy > 0 ? Math.min(1, (dist * dist) / currentEnergy) : 0;
  const arrowColour = mixColour(INK.harmonic, messColour, Math.sqrt(share));
  const periods = loops.map((l) => integrate(sim.w, l));
  const drift = periods.reduce((m, p, i) => Math.max(m, Math.abs(p - periods0[i])), 0);

  const viewLoops: SurfaceLoop[] = useMemo(() => drawn.map((points, i) => ({ points, colour: loopColour(i) })), [drawn]);
  const markers = useMemo(() => bumps.map((b) => ({ vertex: b.vertex, colour: b.height > 0 ? INK.exact : '#0ea5e9' })), [bumps]);

  const addBump = (vertex: number) =>
    setBumps((old) => [...old.slice(-11), { vertex, height: old.length % 2 === 0 ? 1.2 : -1.2, width: WIDTH[g] }]);

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const first = sim.history[0].energy;
      const tMax = Math.max(2, sim.t * 1.08);
      const yMax = Math.max(first, floor) * 1.08 || 1;
      const plot = makePlot(width, height, [0, tMax], [0, yMax], { left: 46, right: 14, top: 14, bottom: 34 });
      drawAxes(ctx, plot, ticks(0, tMax, width < 420 ? 4 : 6), ticks(0, yMax, 4), { xLabel: 'time t', fmtX: tickLabel, fmtY: tickLabel });
      drawCurve(ctx, plot, [[0, floor], [tMax, floor]], INK.harmonic, 1.5, [6, 4]);
      label(ctx, `floor ‖h‖² = ${fmt(floor, 3)}`, plot.left + plot.width - 4, plot.y(floor) - 8, INK.harmonic, 'right');
      drawCurve(ctx, plot, sim.history.map((r) => [r.t, r.energy]), INK.accent, 2);
      label(ctx, 'energy ‖ω‖²', plot.left + 8, plot.top + 10, INK.accent, 'left');
    },
    [sim, floor],
  );

  const restart = () => {
    setRunning(false);
    setSim(fresh());
  };

  return (
    <>
      <SurfaceView
        mesh={mesh}
        faceColours={colours}
        vectors={vectors}
        vectorColour={arrowColour}
        vectorScale={scale}
        loops={viewLoops}
        markers={markers}
        onPickVertex={addBump}
        ariaLabel="A surface carrying a flow drawn as arrows, shaded where the flow still differs from its harmonic part. Drag to turn it; click or tap to add a bump to the flow and restart."
      />
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={step} onReset={restart}>
          <OptionGroup
            options={[
              { value: 'closed' as Mode, label: 'Start: harmonic + gradient' },
              { value: 'swirl' as Mode, label: 'Add swirl too', tone: 'rose' as const },
            ]}
            value={mode}
            onValueChange={(m) => {
              setRunning(false);
              setMode(m);
            }}
            aria-label="What the starting flow contains"
          />
        </SimButtons>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setBumps([])}>Remove the bumps</ActionButton>
          <ActionButton onClick={() => setBumps(defaultBumps(surface))}>Messy start again</ActionButton>
        </div>
        <canvas ref={plotRef} className="h-[200px] w-full rounded-lg" aria-label="Energy of the flow against time, falling to the dashed floor, the energy of the harmonic part." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(sim.t, 3)} label="time t" />
          <DemoStat value={fmt(currentEnergy, 4)} label="energy ‖ω‖², falling" tone="cyan" />
          <DemoStat value={sim.t === 0 ? fmt(dist, 4) : sci(dist)} label="‖ω − h‖, distance to the harmonic part" tone="emerald" />
          <DemoStat value={mode === 'closed' ? (sim.t === 0 ? '0' : sci(drift)) : '—'} label="largest change in any period so far" />
        </div>
        <div className="relative overflow-x-auto">
          <table className={`w-full min-w-[360px] text-left text-xs ${mode === 'swirl' ? 'opacity-40' : ''}`}>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">loop</th>
                <th className="py-1 pr-3 font-normal">period at t = 0</th>
                <th className="py-1 font-normal">period now</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {loops.map((_, i) => (
                <tr key={i} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans">
                    <LoopName index={i} />
                  </td>
                  <td className="py-1 pr-3">{fmt(periods0[i], 9)}</td>
                  <td className="py-1">{fmt(periods[i], 9)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={sim.settled ? 'emerald' : undefined}>
          {bumps.length === 0 ? (
            <>There are no bumps, so the flow is already the harmonic flow h: heat flow has nothing to smooth. Click the surface to add a bump.</>
          ) : sim.settled ? (
            <>
              Settled. The flow has come to rest on its harmonic part: energy {fmt(currentEnergy, 4)}, the floor ‖h‖², and no lower.{' '}
              {mode === 'closed' ? 'Every period is what it was at the start.' : 'The swirl has decayed completely, along with the gradient.'}
            </>
          ) : sim.t === 0 ? (
            <>
              The arrows are a harmonic flow buried under a large gradient{mode === 'swirl' ? ' and a swirl' : ''}. Press Play and watch heat
              flow smooth it out.
            </>
          ) : mode === 'closed' ? (
            <>
              The energy falls and the arrows calm, but the periods hold to {sci(Math.max(drift, 1e-16))}: heat flow only ever subtracts
              gradients, which integrate to zero round every loop.
            </>
          ) : (
            <>
              The swirl decays along with the gradient. Periods are greyed out: a flow with swirl gives different answers round loops
              that can be slid into each other, so its integrals do not measure the holes.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.harmonic}>arrows: green when the flow is harmonic</Key>
          <Key colour={messColour}>{mode === 'closed' ? 'tint and shading: gradient still left' : 'tint and shading: gradient and swirl still left'}</Key>
          <Key colour={INK.accent}>energy</Key>
          <Key colour={INK.harmonic} dashed>
            floor ‖h‖²
          </Key>
          <Key colour={INK.loopA}>a-loops</Key>
          <Key colour={INK.loopB}>b-loops</Key>
        </Legend>
        <DemoNote>
          Each frame takes one implicit heat step, (1 + dt Δ) ω′ = ω, solved exactly on the mesh; the steps start at dt = 0.002 and grow to
          0.12. The target h is the harmonic part of the starting flow, computed separately by the Hodge decomposition. Arrows keep one
          fixed scale, so they shrink as the gradient drains away. Click or tap the surface to add a bump (sky dots mark them). On the
          mesh all of this is exact linear algebra; the mesh’s harmonic flow approximates the smooth one.
        </DemoNote>
      </DemoControls>
    </>
  );
}
