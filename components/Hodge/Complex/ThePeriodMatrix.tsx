'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec } from '@/lib/geometry/core';
import { faceVectors } from '@/lib/hodge/dec';
import type { Complex } from '@/lib/hodge/lattice';
import { type PreparedSurface, combine, complexStructure, periodMatrix, torusModulus } from '@/lib/hodge/complex-structure';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK, SERIES, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MatrixBox } from './MatrixBox';
import { fmt, fmtComplex, sci } from './format';
import { type SurfaceSpec, usePreparedSurface } from './surfaces';

/**
 * The period matrix from the mesh. The holomorphic forms ωⱼ = hⱼ + i⋆hⱼ are normalised so that
 * ∫_{aᵢ} ωⱼ = δᵢⱼ, and Ωᵢⱼ = ∫_{bᵢ} ωⱼ is integrated round the b-loops. On a torus of revolution Ω is one
 * number τ, compared with the exact i·√(R² − r²)/r; on genus 2 it is a symmetric 2 × 2 matrix with
 * positive-definite imaginary part (Riemann's relations), both checked from the computed numbers.
 */

type Kind = 'torus' | 'genus2';
type Fineness = 0 | 1 | 2;

const TORUS_GRIDS: [number, number][] = [
  [32, 16],
  [64, 32],
  [128, 64],
];
const GENUS_RESOLUTIONS = [12, 16];

export function ThePeriodMatrix() {
  const [kind, setKind] = useState<Kind>('torus');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[
            { value: 'torus' as Kind, label: 'A doughnut (torus of revolution)' },
            { value: 'genus2' as Kind, label: 'Genus 2' },
          ]}
          value={kind}
          onValueChange={setKind}
          aria-label="Which surface"
        />
      </DemoControls>
      {kind === 'torus' ? <TorusPanel /> : <GenusPanel />}
    </DemoFrame>
  );
}

const roundUp = (x: number) => Math.ceil(x * 100 - 1e-9) / 100;
const roundDown = (x: number) => Math.floor(x * 100 + 1e-9) / 100;

/** The holomorphic forms and period matrix of a prepared surface, or null if any step fails. */
function usePeriods(surface: PreparedSurface | null) {
  return useMemo(() => {
    if (!surface) return null;
    const cs = complexStructure(surface.mesh, surface.stars, surface.basis);
    if (!cs) return null;
    const pm = periodMatrix(surface.basis, cs.J, surface.loops);
    return pm ? { cs, pm } : null;
  }, [surface]);
}

/** Arrows of the real part of ωⱼ (the harmonic form hⱼ whose quarter-turn is its imaginary part). */
function useRealPart(surface: PreparedSurface | null, coefficients: number[] | undefined) {
  return useMemo(() => {
    if (!surface || !coefficients) return null;
    return faceVectors(surface.mesh, combine(surface.basis, coefficients, surface.mesh.edgeCount));
  }, [surface, coefficients]);
}

const Computing = ({ text }: { text: string }) => <div className="flex h-[340px] items-center justify-center text-sm text-muted-foreground">{text}</div>;

function TorusPanel() {
  const [R, setR] = useState(1.6);
  const [r, setr] = useState(0.6);
  const [fine, setFine] = useState<Fineness>(0);
  const [n, m] = TORUS_GRIDS[fine];
  const spec: SurfaceSpec = { kind: 'torus', n, m, R, r };
  const { surface, latest, latestSpec } = usePreparedSurface(spec, 180);
  const result = usePeriods(latest);
  const arrows = useRealPart(latest, result?.pm.coefficients[0]);
  const shown = latestSpec && latestSpec.kind === 'torus' ? latestSpec : null;
  const tau = result?.pm.omega[0][0] ?? null;
  const exact = shown ? torusModulus(shown.R, shown.r) : null;
  const relative = tau && exact ? Math.hypot(tau.re, tau.im - exact) / exact : null;

  const loops: SurfaceLoop[] = useMemo(() => (latest ? latest.drawn.map((points, i) => ({ points, colour: i === 0 ? INK.loopA : INK.loopB })) : []), [latest]);

  const changeR = (v: number) => setR(Math.min(roundDown(5 * r), Math.max(roundUp(1.3 * r), v)));
  const changer = (v: number) => setr(Math.min(roundDown(R / 1.3), Math.max(roundUp(R / 5), v)));

  return (
    <>
      <div className="relative">
        {latest ? (
          <SurfaceView
            mesh={latest.mesh}
            vectors={arrows}
            vectorColour={INK.harmonic}
            loops={loops}
            height={340}
            ariaLabel="A torus of revolution with the loop a round the tube in amber and the loop b round the hole in violet, and the real part of its holomorphic form as emerald arrows. Drag to turn it."
          />
        ) : (
          <Computing text="Computing the doughnut and its holomorphic form…" />
        )}
        {latest && !surface && <div className="absolute right-2 top-2 rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">computing…</div>}
      </div>
      <HalfPlane kind="torus" tau={tau} exact={exact} />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="R, from the centre to the middle of the tube" value={R} min={1} max={3} step={0.01} displayValue={fmt(R, 2)} onValueChange={changeR} />
          <LabeledSlider label="r, the radius of the tube" value={r} min={0.3} max={1} step={0.01} displayValue={fmt(r, 2)} onValueChange={changer} />
        </div>
        <OptionGroup
          options={TORUS_GRIDS.map(([a, b], i) => ({ value: i as Fineness, label: `${a} × ${b} grid` }))}
          value={fine}
          onValueChange={setFine}
          aria-label="How fine a mesh"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmtComplex(tau, 4)} label="τ from the mesh: ∫ round b of the ω with ∫ round a = 1" tone="teal" />
          <DemoStat value={exact !== null ? `${fmt(0, 4)} + ${fmt(exact, 4)}i` : '—'} label="exact: i √(R² − r²) / r" tone="cyan" />
          <DemoStat value={relative !== null ? `${fmt(100 * relative, 2)}%` : '—'} label="gap between the two routes" />
          <DemoStat value={shown ? fmt(shown.R / shown.r, 2) : '—'} label="R / r, all that τ depends on" />
        </div>
        <DemoCallout>
          {!latest ? (
            'Computing…'
          ) : !result || !tau || exact === null ? (
            'The period could not be computed for this mesh.'
          ) : (
            <>
              Two routes, one number: the mesh gives τ ≈ {fmtComplex(tau, 3)} and the formula gives {fmt(exact, 3)}i, {fmt(100 * (relative ?? 0), 2)}%
              apart{fine < 2 ? '; a finer grid brings them closer' : ''}. Scale R and r together and τ stays put: only the shape counts, not
              the size. Fatten the tube and τ moves down towards the real axis.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.loopA}>a, round the tube</Key>
          <Key colour={INK.loopB}>b, round the hole</Key>
          <Key colour={INK.harmonic}>real part of ω</Key>
          <Key colour={INK.holomorphic}>τ from the mesh</Key>
          <Key colour={INK.accent}>exact τ</Key>
        </Legend>
        <DemoNote>
          The ratio R/r is kept between 1.3 and 5. The holomorphic form is ω = h + i⋆h, scaled so that its integral round a is 1;
          τ is then its integral round b (normalisation checked to {sci(result?.pm.normalisationError ?? null)}). The mesh is
          an approximation to the smooth doughnut, so the two routes agree only approximately, and better on finer grids.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function GenusPanel() {
  const [res, setRes] = useState(0);
  const [which, setWhich] = useState(0);
  const { surface, latest } = usePreparedSurface({ kind: 'genus', g: 2, resolution: GENUS_RESOLUTIONS[res] });
  const result = usePeriods(latest);
  const arrows = useRealPart(latest, result?.pm.coefficients[which]);
  const loops: SurfaceLoop[] = useMemo(
    () => (latest ? latest.drawn.map((points, i) => ({ points, colour: i % 2 === 0 ? INK.loopA : INK.loopB })) : []),
    [latest],
  );
  const pm = result?.pm ?? null;
  const positive = pm ? pm.imaginaryEigenvalues.every((y) => y > 0) : false;

  return (
    <>
      <div className="relative">
        {latest ? (
          <SurfaceView
            mesh={latest.mesh}
            vectors={arrows}
            vectorColour={INK.harmonic}
            loops={loops}
            height={340}
            ariaLabel="A surface with two holes, its standard loops in amber and violet, and the real part of a normalised holomorphic form as emerald arrows. Drag to turn it."
          />
        ) : (
          <Computing text="Computing the surface and its holomorphic forms…" />
        )}
        {latest && !surface && <div className="absolute right-2 top-2 rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">computing…</div>}
      </div>
      <HalfPlane kind="genus2" omega={pm?.omega ?? null} />
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            options={[
              { value: 0, label: <>arrows: real part of ω<sub>1</sub></> },
              { value: 1, label: <>real part of ω<sub>2</sub></> },
            ]}
            value={which}
            onValueChange={setWhich}
            aria-label="Which holomorphic form to draw"
          />
          <OptionGroup
            options={GENUS_RESOLUTIONS.map((v, i) => ({ value: i, label: i === 0 ? 'coarser mesh' : 'finer mesh' }))}
            value={res}
            onValueChange={setRes}
            aria-label="How fine a mesh"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <MatrixBox title="Ω, row i = loop bᵢ, column j = form ωⱼ" complex={pm?.omega ?? null} digits={3} colour={INK.holomorphic} />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={pm ? sci(pm.symmetryError) : '—'} label="|Ω₁₂ − Ω₂₁|, the symmetry error" tone="teal" />
            <DemoStat value={pm ? `${fmt((100 * pm.symmetryError) / pm.size, 2)}%` : '—'} label="of the largest entry" />
            <DemoStat value={pm ? pm.imaginaryEigenvalues.map((y) => fmt(y, 3)).join(', ') : '—'} label="eigenvalues of Im Ω" tone="emerald" />
            <DemoStat value={pm ? sci(pm.normalisationError) : '—'} label="largest |∫ round aᵢ of ωⱼ − δᵢⱼ|" />
          </div>
        </div>
        <DemoCallout>
          {!latest ? (
            'Computing…'
          ) : !pm ? (
            'The period matrix could not be computed for this mesh.'
          ) : (
            <>
              Riemann’s relations, read off the computed numbers: Ω is symmetric (Ω<sub>12</sub> and Ω<sub>21</sub> differ by{' '}
              {sci(pm.symmetryError)}, a mesh error) and the eigenvalues of its imaginary part are {positive ? 'both positive' : 'not both positive'}.
              The two holes are alike, so Ω<sub>11</sub> ≈ Ω<sub>22</sub>.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.loopA}>a-loops, round the tubes</Key>
          <Key colour={INK.loopB}>b-loops, round the holes</Key>
          <Key colour={INK.harmonic}>real part of the chosen ω</Key>
        </Legend>
        <DemoNote>
          ω<sub>1</sub> and ω<sub>2</sub> are the holomorphic forms h + i⋆h with integral 1 round their own a-loop and 0 round the other.
          Symmetry and a positive imaginary part are theorems for smooth surfaces; on the mesh they hold up to the discretisation error
          shown, which is smaller on the finer mesh. In the picture, Ω<sub>12</sub> (disc) and Ω<sub>21</sub> (ring) sit on top of each other.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const TORUS_VIEW: View = { xMin: -1.7, xMax: 1.7, yMin: -0.35, yMax: 5.4 };
const GENUS_VIEW: View = { xMin: -1.4, xMax: 1.4, yMin: -0.9, yMax: 3.2 };

function drawHalfPlane(b: Board, view: View) {
  b.grid(0.5);
  // The lower half-plane, shaded: periods of a normalised form live above the real axis.
  b.polygon(
    [vec(view.xMin - 1, 0), vec(view.xMax + 1, 0), vec(view.xMax + 1, view.yMin - 1), vec(view.xMin - 1, view.yMin - 1)],
    { colour: 'rgba(0,0,0,0)', fill: 'rgba(15, 23, 42, 0.55)' },
  );
  b.axes(1);
  b.text(vec(view.xMax, 0), 'Re', { colour: INK.muted, dx: -6, dy: -8, align: 'right' });
  b.text(vec(0, view.yMax), 'Im', { colour: INK.muted, dx: 8, dy: 10 });
}

function HalfPlane(props: { kind: 'torus'; tau: Complex | null; exact: number | null } | { kind: 'genus2'; omega: Complex[][] | null }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      if (props.kind === 'torus') {
        const b = makeBoard(ctx, width, height, TORUS_VIEW);
        drawHalfPlane(b, TORUS_VIEW);
        // Every torus of revolution with R/r between 1.3 and 5 has τ on this stretch of the imaginary axis.
        const lo = torusModulus(1.3, 1) ?? 0;
        const hi = torusModulus(5, 1) ?? 0;
        b.segment(vec(0, lo), vec(0, hi), { colour: 'rgba(34, 211, 238, 0.35)', width: 5 });
        b.text(vec(0, lo), 'R/r = 1.3', { colour: INK.muted, dx: 10, dy: 4 });
        b.text(vec(0, hi), 'R/r = 5', { colour: INK.muted, dx: 10, dy: 4 });
        const { tau, exact } = props;
        if (tau) {
          // The lattice ℤ + ℤτ near the origin.
          for (let k = -2; k <= 2; k++) for (let j = 0; j <= 2; j++) if (!(k === 0 && j === 1)) b.point(vec(k + j * tau.re, j * tau.im), 'rgba(45, 212, 191, 0.45)', 2.5);
          b.point(vec(tau.re, tau.im), INK.holomorphic, 6);
          b.text(vec(tau.re, tau.im), 'τ (mesh)', { colour: INK.holomorphic, dx: -12, align: 'right' });
        }
        if (exact !== null) {
          b.circle(vec(0, exact), 9 / b.scale, { colour: INK.accent, width: 2 });
          b.text(vec(0, exact), 'exact', { colour: INK.accent, dx: 14, dy: -6 });
        }
      } else {
        const b = makeBoard(ctx, width, height, GENUS_VIEW);
        drawHalfPlane(b, GENUS_VIEW);
        const { omega } = props;
        if (omega) {
          const items: [Complex, string, string, boolean][] = [
            [omega[0][0], 'Ω_{11}', INK.holomorphic, true],
            [omega[1][1], 'Ω_{22}', INK.holomorphic, true],
            [omega[0][1], 'Ω_{12}', SERIES[2], true],
            [omega[1][0], 'Ω_{21}', SERIES[2], false],
          ];
          items.forEach(([z, name, colour, filled], i) => {
            if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return;
            if (filled) b.point(vec(z.re, z.im), colour, 6);
            else b.circle(vec(z.re, z.im), 10 / b.scale, { colour, width: 2 });
            const left = i === 0 || i === 2;
            b.text(vec(z.re, z.im), name, { colour, dx: left ? -14 : 14, dy: i >= 2 ? (i === 2 ? -10 : 14) : 0, align: left ? 'right' : 'left' });
          });
        }
      }
    },
    [props.kind, props.kind === 'torus' ? props.tau : props.omega, props.kind === 'torus' ? props.exact : null],
  );
  return (
    <canvas
      ref={ref}
      className="h-[260px] w-full"
      aria-label={
        props.kind === 'torus'
          ? 'The upper half-plane, with τ from the mesh as a teal dot, the exact value as a cyan ring, and the stretch of the imaginary axis where tori of revolution land.'
          : 'The complex plane with the four entries of the period matrix: the diagonal entries in the upper half-plane, the two off-diagonal entries on top of each other.'
      }
    />
  );
}
