'use client';

import React, { useMemo, useState } from 'react';
import { eulerCharacteristic } from '@/lib/hodge/mesh';
import { faceVectors } from '@/lib/hodge/dec';
import { harmonicResiduals, periodMatrix } from '@/lib/hodge/harmonic';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { type Surface, type SurfaceId, fmt, sci, useSurface } from './surfaces';
import { LoopName, loopColour } from './LoopName';
import { SpectrumChart } from './SpectrumChart';

/**
 * The 2g harmonic flows on a surface of genus 0 to 3, one per loop: the forms dual to the standard
 * loops, each going once round its own loop and zero times round the others, with the period matrix
 * computed by integrating. Below, the bottom of the spectrum of the Laplacian on 1-forms, found
 * independently: exactly 2g zero eigenvalues, then a gap.
 */

const IDS: SurfaceId[] = ['sphere', 'torus', 'genus2', 'genus3'];
const NAMES = ['Sphere (genus 0)', 'Doughnut (genus 1)', 'Two holes', 'Three holes'];
const DIM = '#64748b';

export function OnePerHole() {
  const [genus, setGenus] = useState(2);
  const surface = useSurface(IDS[genus]);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={NAMES.map((label, g) => ({ value: g, label }))} value={genus} onValueChange={setGenus} aria-label="Which surface" />
      </DemoControls>
      {surface ? (
        <FormsPanel key={surface.id} surface={surface} />
      ) : (
        <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">Computing the surface and its harmonic flows…</div>
      )}
    </DemoFrame>
  );
}

function FormsPanel({ surface }: { surface: Surface }) {
  const { mesh, stars, dual, loops, drawn, genus, basisCount } = surface;
  const [index, setIndex] = useState(0);
  const n = dual.length;
  const current = n > 0 ? dual[Math.min(index, n - 1)] : null;

  const vectors = useMemo(() => (current ? faceVectors(mesh, current) : null), [mesh, current]);
  const viewLoops: SurfaceLoop[] = useMemo(
    () => drawn.map((points, i) => (i === index ? { points, colour: loopColour(i), width: 0.014 } : { points, colour: DIM, width: 0.005 })),
    [drawn, index],
  );
  const periods = useMemo(() => periodMatrix(dual, loops), [dual, loops]);
  const deviation = periods.reduce((m, row, i) => row.reduce((mm, x, j) => Math.max(mm, Math.abs(x - (i === j ? 1 : 0))), m), 0);
  const residuals = useMemo(
    () =>
      dual.reduce(
        (acc, h) => {
          const r = harmonicResiduals(mesh, stars, h);
          return { curl: Math.max(acc.curl, r.curl), divergence: Math.max(acc.divergence, r.divergence) };
        },
        { curl: 0, divergence: 0 },
      ),
    [mesh, stars, dual],
  );
  const betti = 2 - eulerCharacteristic(mesh);

  return (
    <>
      <SurfaceView
        mesh={mesh}
        vectors={vectors}
        vectorColour={INK.harmonic}
        loops={viewLoops}
        ariaLabel={
          n > 0
            ? 'A surface carrying one harmonic flow drawn as green arrows, with the loop it goes once round highlighted. Drag to turn it.'
            : 'A sphere, which carries no harmonic flow. Drag to turn it.'
        }
      />
      <DemoControls>
        {n > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton onClick={() => setIndex((i) => (i + n - 1) % n)} aria-label="Previous harmonic flow">
              ← Previous
            </ActionButton>
            <OptionGroup
              options={dual.map((_, i) => ({ value: i, label: <>dual to {i % 2 === 0 ? 'a' : 'b'}<sub>{Math.floor(i / 2) + 1}</sub></>, tone: 'emerald' as const }))}
              value={Math.min(index, n - 1)}
              onValueChange={setIndex}
              aria-label="Which harmonic flow to show"
            />
            <ActionButton onClick={() => setIndex((i) => (i + 1) % n)} aria-label="Next harmonic flow">
              Next →
            </ActionButton>
          </div>
        ) : null}
        <DemoCallout tone="emerald">
          {n > 0 ? (
            <>
              This flow goes once round <LoopName index={index} /> and zero times round every other loop. It is one of {n} harmonic flows
              here, one for each of the {n} loops; every harmonic flow on this surface is a combination of them.
            </>
          ) : (
            <>
              The sphere has no loops that will not shrink, and no harmonic flows at all: every flow on it without sources or swirl is
              zero. The spectrum below starts well above zero.
            </>
          )}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(basisCount)} label="harmonic flows found (dimension of the kernel)" tone="emerald" />
          <DemoStat value={String(betti)} label="Betti number b₁ = 2 − (V − E + F), from Euler’s formula" />
          <DemoStat value={n > 0 ? sci(residuals.curl) : '—'} label="largest swirl |dh| (relative)" />
          <DemoStat value={n > 0 ? sci(residuals.divergence) : '—'} label="largest source |δh| (relative)" />
        </div>
        {n > 0 ? (
          <div>
            <div className="mb-1 text-xs text-muted-foreground">
              Periods: the integral of each flow (column) round each loop (row), computed by summing along the loop’s edges. Largest
              difference from the identity matrix: <span className="font-mono">{sci(deviation)}</span>.
            </div>
            <div className="relative overflow-x-auto">
              <table className="text-left text-xs">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-3 font-normal">loop</th>
                    {dual.map((_, j) => (
                      <th key={j} className={`py-1 pr-3 font-normal ${j === index ? 'text-foreground' : ''}`}>
                        flow {j + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {periods.map((row, i) => (
                    <tr key={i} className="border-t border-border/50">
                      <td className="py-1 pr-3 font-sans">
                        <LoopName index={i} />
                      </td>
                      {row.map((x, j) => (
                        <td key={j} className="py-1 pr-3" style={{ color: i === j ? INK.harmonic : undefined, opacity: j === index ? 1 : 0.65 }}>
                          {fmt(x, 6)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
        <SpectrumChart surface={surface} />
        <Legend>
          <Key colour={INK.harmonic}>harmonic flow; zero eigenvalues</Key>
          <Key colour={INK.loopA}>the flow’s own loop, if an a-loop</Key>
          <Key colour={INK.loopB}>the flow’s own loop, if a b-loop</Key>
          <Key colour={DIM}>the other loops</Key>
          <Key colour={INK.measured}>positive eigenvalues</Key>
        </Legend>
        <DemoNote>
          The {n > 0 ? `${n} flows` : 'flows'} come from {basisCount} harmonic forms found as harmonic parts of random flows, then combined
          so that the period matrix is the identity. The eigenvalues are computed separately, by subspace iteration on the same mesh. On
          the mesh the count {2 * genus} and the zeros are exact up to rounding; the shapes of the flows and the positive eigenvalues
          approximate those of the smooth surface. The {mesh.vertexCount.toLocaleString('en-GB')}-vertex mesh is lighter than in the first
          demo, to keep the spectrum quick.
        </DemoNote>
      </DemoControls>
    </>
  );
}
