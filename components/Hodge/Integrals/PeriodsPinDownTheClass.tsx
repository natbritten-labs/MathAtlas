'use client';

import React, { useMemo, useState } from 'react';
import { d0, faceVectors, inner1, seededRandom } from '@/lib/hodge/dec';
import { type Bump, bumpPotential, harmonicWithPeriods, periodVector } from '@/lib/hodge/periods';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { type Genus, type Surface, fmt, mixColour, sci, useSurface } from './surfaces';
import { LoopName } from './shared';
import { BilinearPanel } from './BilinearPanel';

/**
 * Choose the 2g periods of a flow; the library finds the one harmonic form with those periods (a
 * 2g × 2g linear solve against the period matrix of the standard loops) and draws it. The periods are
 * then measured back from the drawn form by integration. A random gradient changes the picture
 * completely and the periods not at all. Below, Riemann's bilinear relation for two such forms.
 */

const DEFAULTS: Record<Genus, number[]> = {
  1: [1, 0.5],
  2: [1, 0.5, -0.5, 0],
  3: [1, 0.5, -0.5, 0, 0, 1],
};

function randomBumps(seed: number, vertexCount: number, width: number): Bump[] {
  const r = seededRandom(1000 + seed);
  return Array.from({ length: 6 }, (_, i) => ({
    vertex: Math.floor(r() * vertexCount),
    height: (i % 2 === 0 ? 1 : -1) * (1 + 2 * r()),
    width,
  }));
}

export function PeriodsPinDownTheClass() {
  const [genus, setGenus] = useState<Genus>(2);
  const surface = useSurface(genus);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[
            { value: 1 as Genus, label: 'Genus 1' },
            { value: 2 as Genus, label: 'Genus 2' },
            { value: 3 as Genus, label: 'Genus 3' },
          ]}
          value={genus}
          onValueChange={setGenus}
          aria-label="Number of holes"
        />
      </DemoControls>
      {surface ? (
        <PeriodsPanel key={genus} surface={surface} />
      ) : (
        <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">Computing the surface and its harmonic flows…</div>
      )}
    </DemoFrame>
  );
}

function PeriodsPanel({ surface }: { surface: Surface }) {
  const { mesh, stars, basis, loops, drawn, genus } = surface;
  const [targets, setTargets] = useState<number[]>(DEFAULTS[genus]);
  const [gradientSeed, setGradientSeed] = useState<number | null>(null);
  const [draws, setDraws] = useState(0);

  const found = useMemo(() => harmonicWithPeriods(basis, loops, targets, mesh.edgeCount), [basis, loops, targets, mesh]);
  const h = useMemo(() => found?.form ?? new Float64Array(mesh.edgeCount), [found, mesh]);
  const grad = useMemo(
    () => (gradientSeed === null ? new Float64Array(mesh.edgeCount) : d0(mesh, bumpPotential(mesh, randomBumps(gradientSeed, mesh.vertexCount, genus === 1 ? 0.6 : 0.4)))),
    [gradientSeed, mesh, genus],
  );
  const omega = useMemo(() => h.map((x, e) => x + grad[e]), [h, grad]);
  const vectors = useMemo(() => faceVectors(mesh, omega), [mesh, omega]);
  const measured = useMemo(() => periodVector(omega, loops), [omega, loops]);
  const worst = measured.reduce((m, p, i) => Math.max(m, Math.abs(p - targets[i])), 0);

  const energyH = inner1(stars, h, h);
  const energyG = inner1(stars, grad, grad);
  const share = energyH + energyG > 0 ? energyG / (energyH + energyG) : 0;
  const allZero = targets.every((t) => t === 0);

  const viewLoops: SurfaceLoop[] = useMemo(() => drawn.map((points, i) => ({ points, colour: i % 2 === 0 ? INK.loopA : INK.loopB })), [drawn]);

  const setTarget = (i: number, v: number) => setTargets((old) => old.map((t, j) => (j === i ? v : t)));
  const addGradient = () => {
    setGradientSeed(draws);
    setDraws((d) => d + 1);
  };

  return (
    <>
      <SurfaceView
        mesh={mesh}
        vectors={vectors}
        vectorColour={mixColour(INK.harmonic, INK.exact, share)}
        loops={viewLoops}
        ariaLabel="A surface carrying the harmonic flow with the chosen periods, drawn as arrows, with the standard loops in amber and violet. Drag to turn it."
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          {targets.map((t, i) => (
            <LabeledSlider
              key={i}
              label={
                <>
                  Period round <LoopName index={i} />
                </>
              }
              aria-label={`Period round ${i % 2 === 0 ? 'a' : 'b'} ${Math.floor(i / 2) + 1}`}
              value={t}
              min={-2}
              max={2}
              step={0.1}
              displayValue={fmt(t, 1)}
              onValueChange={(v) => setTarget(i, v)}
              tone={i % 2 === 0 ? 'amber' : 'violet'}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={addGradient}>
            Add a random gradient
          </ActionButton>
          <ActionButton onClick={() => setGradientSeed(null)} disabled={gradientSeed === null}>
            Remove the gradient
          </ActionButton>
          <ActionButton onClick={() => setTargets(DEFAULTS[genus])}>Reset the periods</ActionButton>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">loop</th>
                <th className="py-1 pr-3 font-normal">period asked for</th>
                <th className="py-1 font-normal">measured from the drawn flow</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {loops.map((_, i) => (
                <tr key={i} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans">
                    <LoopName index={i} />
                  </td>
                  <td className="py-1 pr-3">{fmt(targets[i], 1)}</td>
                  <td className="py-1">{fmt(measured[i], 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${2 * genus}`} label="periods, one per basic loop (2g)" />
          <DemoStat value={found ? sci(worst) : '—'} label="largest gap between asked and measured" tone="emerald" />
          <DemoStat value={`${fmt(100 * share, 1)}%`} label="share of the energy in the gradient" tone="blue" />
          <DemoStat value={fmt(Math.sqrt(energyH), 3)} label="size of the harmonic part" />
        </div>
        <DemoCallout>
          {!found ? (
            'The period matrix of these loops could not be inverted, so no harmonic flow was found.'
          ) : allZero ? (
            <>
              Every period is 0, and the only harmonic flow with no periods is zero: a closed flow whose periods all vanish is a
              gradient. {gradientSeed !== null && 'The arrows now show a gradient and nothing else.'}
            </>
          ) : (
            <>
              {2 * genus} numbers chose exactly one harmonic flow, found by solving a {2 * genus} × {2 * genus} system, and integrating
              the drawn flow round each loop gives them back.
              {gradientSeed !== null
                ? ' The random gradient has changed every arrow and none of the periods.'
                : ' Add a random gradient: the arrows change completely, the periods do not.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.harmonic}>the harmonic flow</Key>
          <Key colour={INK.exact}>arrows tint towards sky when a gradient is added</Key>
          <Key colour={INK.loopA}>a-loops</Key>
          <Key colour={INK.loopB}>b-loops</Key>
        </Legend>
        <DemoNote>
          The measured periods are sums of the drawn flow along the edges of each loop, computed separately from the sliders. They
          match exactly on the mesh; the shape of the arrows is the mesh’s approximation to the smooth harmonic form, and would
          change a little with a different triangulation or a different metric.
        </DemoNote>
      </DemoControls>
      <BilinearPanel surface={surface} omega={omega} periods={measured} />
    </>
  );
}
