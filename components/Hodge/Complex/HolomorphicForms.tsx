'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type PreparedSurface, applyMatrix, combine, complexStructure, dualCoefficients, perpendicularity } from '@/lib/hodge/complex-structure';
import { faceVectors, seededRandom } from '@/lib/hodge/dec';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { PairView, type PairField } from './PairView';
import { MatrixBox } from './MatrixBox';
import { fmt, fmtComplex, sci } from './format';
import { type SurfaceSpec, usePreparedSurface } from './surfaces';

/**
 * A surface of genus 1, 2 or 3 with a harmonic flow h and its quarter-turn ⋆h, computed by applying the
 * normalised star J in the harmonic basis (not by turning the arrows). On each face the two arrows come
 * out perpendicular and equally long, measured from the drawn vectors. Readouts: J² before and after
 * normalising, the eigenvalues of J (g near +i, g near −i) and the count 2g = g + g.
 */

type Genus = 1 | 2 | 3;
type Show = 'h' | 'star' | 'both';

const SPECS: Record<Genus, SurfaceSpec> = {
  1: { kind: 'torus', n: 48, m: 24, R: 1.6, r: 0.6 },
  2: { kind: 'genus', g: 2, resolution: 14 },
  3: { kind: 'genus', g: 3, resolution: 12 },
};

export function HolomorphicForms() {
  const [genus, setGenus] = useState<Genus>(2);
  const { surface } = usePreparedSurface(SPECS[genus]);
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
        <FormsPanel key={genus} surface={surface} genus={genus} />
      ) : (
        <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">Computing the surface, its harmonic flows and the star…</div>
      )}
    </DemoFrame>
  );
}

/** Names of the forms dual to the standard loops: "dual to a₁" and so on. */
const loopName = (k: number) => (
  <>
    {k % 2 === 0 ? 'a' : 'b'}
    <sub>{Math.floor(k / 2) + 1}</sub>
  </>
);

function FormsPanel({ surface, genus }: { surface: PreparedSurface; genus: Genus }) {
  const { mesh, stars, basis, loops, drawn } = surface;
  const [choice, setChoice] = useState<number>(0); // a loop index, or −1 for a random mix
  const [seed, setSeed] = useState(1);
  const [show, setShow] = useState<Show>('both');

  const cs = useMemo(() => complexStructure(mesh, stars, basis), [mesh, stars, basis]);
  const coefficients = useMemo(() => {
    if (choice >= 0) return dualCoefficients(basis, loops, choice);
    const r = seededRandom(100 + seed);
    return basis.map(() => 2 * r() - 1);
  }, [basis, loops, choice, seed]);
  const h = useMemo(() => (coefficients ? combine(basis, coefficients, mesh.edgeCount) : null), [basis, coefficients, mesh]);
  const sh = useMemo(() => (coefficients && cs ? combine(basis, applyMatrix(cs.J, coefficients), mesh.edgeCount) : null), [basis, coefficients, cs, mesh]);
  const hv = useMemo(() => (h ? faceVectors(mesh, h) : null), [mesh, h]);
  const shv = useMemo(() => (sh ? faceVectors(mesh, sh) : null), [mesh, sh]);
  const perp = useMemo(() => (h && sh ? perpendicularity(mesh, h, sh) : null), [mesh, h, sh]);

  const fields: PairField[] = useMemo(() => {
    const out: PairField[] = [];
    if (hv && show !== 'star') out.push({ vectors: hv, colour: INK.harmonic });
    if (shv && show !== 'h') out.push({ vectors: shv, colour: INK.holomorphic });
    return out;
  }, [hv, shv, show]);
  const viewLoops = useMemo(
    () => drawn.map((points, i) => ({ points, colour: i % 2 === 0 ? INK.loopA : INK.loopB })).filter((_, i) => choice < 0 || i === choice),
    [drawn, choice],
  );

  const g = genus;
  const eig = cs?.eigenvalues ?? [];
  const plusMean = eig.filter((z) => z.im > 0);
  const minusMean = eig.filter((z) => z.im < 0);

  const formOptions = [
    ...loops.map((_, k) => ({ value: k, label: <>dual to {loopName(k)}</> })),
    { value: -1, label: 'a random mix' },
  ];

  return (
    <>
      <PairView
        mesh={mesh}
        fields={fields}
        loops={viewLoops}
        ariaLabel="A surface with a harmonic flow drawn as emerald arrows and its quarter-turn as teal arrows, each pair making a right angle. Drag to turn it."
      />
      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">The harmonic flow h</div>
          <OptionGroup options={formOptions} value={choice} onValueChange={setChoice} aria-label="Which harmonic flow" />
          {choice < 0 && (
            <ActionButton onClick={() => setSeed((s) => s + 1)} primary>
              Another random mix
            </ActionButton>
          )}
        </div>
        <OptionGroup
          options={[
            { value: 'h' as Show, label: 'h' },
            { value: 'star' as Show, label: '⋆h' },
            { value: 'both' as Show, label: 'h and ⋆h together' },
          ]}
          value={show}
          onValueChange={setShow}
          aria-label="Which arrows to draw"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={perp ? fmt(perp.meanAbsCos, 3) : '—'} label="mean |cos| of the angle between h and ⋆h (0 is a right angle)" tone="teal" />
          <DemoStat value={perp ? fmt(perp.lengthRatio, 3) : '—'} label="mean length of ⋆h ÷ length of h" tone="teal" />
          <DemoStat value={perp ? (perp.turn > 0.9 ? 'anticlockwise' : fmt(perp.turn, 2)) : '—'} label="direction of the turn, seen from outside" />
          <DemoStat value={`${2 * g} = ${g} + ${g}`} label="harmonic flows, b₁ = 2g, split by J" tone="emerald" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border/60 p-3">
            <div className="text-[10px] leading-tight text-muted-foreground">J² as computed on the mesh, before rescaling</div>
            <div className="mt-1 font-mono text-sm tabular-nums">diagonal mean {cs ? fmt(cs.rawSquareDiagonal, 3) : '—'}</div>
            <div className="font-mono text-sm tabular-nums">largest off-diagonal {cs ? sci(cs.rawSquareOffDiagonal) : '—'}</div>
          </div>
          <div className="rounded-lg border border-border/60 p-3">
            <div className="text-[10px] leading-tight text-muted-foreground">after rescaling J so that J² = −1 on average</div>
            <div className="mt-1 font-mono text-sm tabular-nums">largest entry of |J² + 1|: {cs ? sci(cs.squareError) : '—'}</div>
          </div>
          <div className="rounded-lg border border-border/60 p-3">
            <div className="text-[10px] leading-tight text-muted-foreground">eigenvalues of J, computed</div>
            <div className="mt-1 font-mono text-sm tabular-nums" style={{ color: INK.antiholomorphic }}>
              {plusMean.length} near +i: {plusMean.map((z) => fmtComplex(z, 3)).join(', ') || '—'}
            </div>
            <div className="font-mono text-sm tabular-nums" style={{ color: INK.holomorphic }}>
              {minusMean.length} near −i: {minusMean.map((z) => fmtComplex(z, 3)).join(', ') || '—'}
            </div>
          </div>
        </div>
        {g === 1 && cs && <MatrixBox title="J on the two harmonic flows (rescaled)" entries={cs.J} digits={3} />}
        <DemoCallout>
          {!cs || !perp ? (
            'The star could not be computed for this surface.'
          ) : (
            <>
              ⋆h was computed from the {2 * g} × {2 * g} matrix J, not by turning arrows, yet on every face its arrow is h’s arrow turned a
              right angle anticlockwise, of the same length. J has {cs.minus} eigenvalues near −i and {cs.plus} near +i: the {2 * g} harmonic
              flows split into {g} holomorphic forms h + i⋆h and their {g} mirror images h − i⋆h.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.harmonic}>h</Key>
          <Key colour={INK.holomorphic}>⋆h, its quarter-turn</Key>
          <Key colour={INK.loopA}>a-loops</Key>
          <Key colour={INK.loopB}>b-loops</Key>
        </Legend>
        <DemoNote>
          “Dual to a<sub>1</sub>” is the harmonic flow with integral 1 round a<sub>1</sub> and 0 round the other standard loops. The
          discrete star is an approximation: on these meshes J² comes out about −1.1 rather than −1 (closer on the doughnut), so J is
          rescaled, and everything else on this page uses the rescaled J. The angle and length readouts are averages over faces, weighted
          by area and by the strength of the flow, so the few faces near a zero of h count for little.
        </DemoNote>
      </DemoControls>
    </>
  );
}
