'use client';

import React, { useMemo, useState } from 'react';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt, matVec, type Matrix } from '@/lib/linear-algebra/dense';
import { eigenvalues } from '@/lib/linear-algebra/decompositions';
import { rank } from '@/lib/linear-algebra/elimination';
import { fFormat, fToNumber } from '@/lib/linear-algebra/fraction';
import { diffMatrix, legendreCoordinates, legendrePicture, nilpotencyIndex, polyDegree, polyEval } from '@/lib/linear-algebra/function-spaces';
import { COEF_COLOURS, LegendreBasisPlot } from './LegendreBasisPlot';

/**
 * Differentiation is a matrix. The reader sets the five coefficients of a polynomial of degree ≤ 4;
 * the polynomial is the coefficient vector p, d/dx is the 5 × 5 matrix D, and Dp is the derivative.
 * "Apply D again" walks the vector down (each press shifts the coefficients up one place and
 * multiplies them by the old powers) until it reaches zero after at most five presses: D is
 * nilpotent. A second view writes the same polynomial in the Legendre basis, where D becomes a
 * different (but still strictly upper-triangular) matrix.
 */

const DEGREE = 4;

const X_RANGE: [number, number] = [-2, 2];
const Y_RANGE: [number, number] = [-6, 6];
const MONOMIALS = ['1', 'x', 'x²', 'x³', 'x⁴'];
const LEGENDRE = ['P₀', 'P₁', 'P₂', 'P₃', 'P₄'];

type Basis = 'powers' | 'legendre';

interface Preset {
  id: string;
  label: string;
  p: number[];
}

const PRESETS: Preset[] = [
  { id: 'quartic', label: 'A quartic', p: [1, 1.5, -1.5, -0.5, 0.3] },
  { id: 'cubic', label: 'A cubic', p: [0, -2, 0, 1, 0] },
  { id: 'taylor', label: 'Taylor polynomial of eˣ', p: [1, 1, 0.5, 0.17, 0.04] },
  { id: 'constant', label: 'A constant', p: [2, 0, 0, 0, 0] },
  { id: 'x4', label: 'x⁴', p: [0, 0, 0, 0, 1] },
];

/** A polynomial as text: "1 + 1.5x − 1.5x² …" with the house minus sign. */
function polyText(p: readonly number[], names = MONOMIALS): string {
  const terms: string[] = [];
  p.forEach((c, k) => {
    const v = Number(c.toFixed(4));
    if (Math.abs(v) < 1e-9) return;
    const size = Math.abs(v);
    const body = k === 0 ? fmt(size, 4) : `${size === 1 ? '' : fmt(size, 4)}${names[k]}`;
    if (terms.length === 0) terms.push(v < 0 ? `−${body}` : body);
    else terms.push(v < 0 ? `− ${body}` : `+ ${body}`);
  });
  return terms.length ? terms.join(' ') : '0';
}

const sliderText = (v: number) => fmt(v, 2);

function samplePoly(p: readonly number[]): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 240; i++) {
    const x = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / 240;
    pts.push([x, polyEval(p, x)]);
  }
  return pts;
}

function GraphPanel({ start, current, image, steps, showExp, legendre }: { start: number[]; current: number[]; image: number[]; steps: number; showExp: boolean; legendre: boolean }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, Y_RANGE, { left: 36, right: 12, top: 14, bottom: 30 });
      if (legendre) {
        // the interval where the Legendre polynomials are orthogonal
        ctx.fillStyle = 'rgba(129, 140, 248, 0.08)';
        ctx.fillRect(plot.x(-1), plot.top, plot.x(1) - plot.x(-1), plot.height);
      }
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2], [-6, -4, -2, 0, 2, 4, 6], { fmtX: (v) => fmt(v, 0), fmtY: (v) => fmt(v, 0) });
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.moveTo(plot.x(0), plot.top);
      ctx.lineTo(plot.x(0), plot.top + plot.height);
      ctx.stroke();
      if (showExp) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 200; i++) {
          const x = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / 200;
          pts.push([x, Math.exp(x)]);
        }
        drawCurve(ctx, plot, pts, INK.eigen, 1.5, [2, 4]);
        label(ctx, 'eˣ = (eˣ)′', plot.x(1.25), plot.y(Math.exp(1.25)) - 10, INK.eigen, 'right');
      }
      if (steps > 0) drawCurve(ctx, plot, samplePoly(start), 'rgba(226, 232, 240, 0.35)', 1.5, [5, 4]);
      drawCurve(ctx, plot, samplePoly(current), INK.vector, 2.5);
      drawCurve(ctx, plot, samplePoly(image), INK.image, 2.5);
      const name = steps === 0 ? 'p' : steps === 1 ? 'Dp' : `D^{${steps}}p`;
      const outName = steps === 0 ? 'Dp' : `D^{${steps + 1}}p`;
      const yAt = (q: number[], x: number) => Math.min(Y_RANGE[1] - 0.4, Math.max(Y_RANGE[0] + 0.4, polyEval(q, x)));
      label(ctx, name, plot.x(-1.85), plot.y(yAt(current, -1.85)) - 12, INK.vector);
      label(ctx, outName, plot.x(1.85), plot.y(yAt(image, 1.85)) - 12, INK.image, 'right');
    },
    [start, current, image, steps, showExp, legendre],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full bg-[#0a0a1a]"
      aria-label="Graphs of the current polynomial (white) and its derivative (lime) for x from −2 to 2"
    />
  );
}

export function DifferentiationMatrix() {
  const [p, setP] = useState<number[]>(PRESETS[0].p);
  const [preset, setPreset] = useState('quartic');
  const [steps, setSteps] = useState(0);
  const [basis, setBasis] = useState<Basis>('powers');
  const [showExp, setShowExp] = useState(false);

  const D = useMemo(() => diffMatrix(DEGREE), []);
  const facts = useMemo(() => ({ rank: rank(D), index: nilpotencyIndex(D), eig: eigenvalues(D) }), [D]);
  const picture = useMemo(() => legendrePicture(DEGREE), []);

  // the current vector Dᵏp and its image
  const current = useMemo(() => {
    let v = p.slice();
    for (let s = 0; s < steps; s++) v = matVec(D, v) as number[];
    return v.map((x) => (Math.abs(x) < 1e-12 ? 0 : x));
  }, [p, steps, D]);
  const image = useMemo(() => matVec(D, current) as number[], [D, current]);
  const degree = polyDegree(current);
  const zero = degree < 0;

  const coordsCurrent = useMemo(() => legendreCoordinates(current, picture.basis), [current, picture]);
  const coordsImage = useMemo(() => legendreCoordinates(image, picture.basis), [image, picture]);

  const setCoef = (k: number, v: number) => {
    setP((old) => old.map((c, i) => (i === k ? v : c)));
    setPreset('');
    setSteps(0);
  };

  const legendre = basis === 'legendre';
  const names = legendre ? LEGENDRE : MONOMIALS;
  const vecCol = (v: readonly (number | string)[]) => v.map((x) => [x]);
  const shownMatrix: (number | string)[][] = legendre ? picture.diffInBasis.map((r) => r.map(fFormat)) : (D as Matrix);
  const shownIn = legendre ? coordsCurrent.map((c) => fmt(fToNumber(c), 3)) : current;
  const shownOut = legendre ? coordsImage.map((c) => fmt(fToNumber(c), 3)) : image;
  const name = steps === 0 ? 'p' : steps === 1 ? 'Dp' : `D${superscript(steps)}p`;
  const outName = steps === 0 ? 'Dp' : `D${superscript(steps + 1)}p`;
  const eigText = facts.eig.map((z) => fmt(Math.hypot(z.re, z.im) < 1e-9 ? 0 : z.re, 3)).join(', ');

  return (
    <DemoFrame>
      <GraphPanel start={p} current={current} image={image} steps={steps} showExp={showExp} legendre={legendre} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setSteps((s) => s + 1)} disabled={zero}>
            Apply D again
          </ActionButton>
          <ActionButton onClick={() => setSteps(0)} disabled={steps === 0}>
            Back to p
          </ActionButton>
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {zero ? `After ${steps} applications the vector is 0 and stays there.` : `Showing ${name} = ${polyText(current)}`}
          </span>
        </div>
        <OptionGroup
          aria-label="Start from a preset polynomial"
          options={PRESETS.map((q) => ({ value: q.id, label: q.label }))}
          value={preset}
          onValueChange={(id) => {
            const q = PRESETS.find((r) => r.id === id);
            if (!q) return;
            setP(q.p.slice());
            setPreset(id);
            setSteps(0);
            if (id === 'taylor') setShowExp(true);
          }}
        />
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
          {p.map((c, k) => (
            <LabeledSlider
              key={k}
              label={k === 0 ? 'constant term' : `coefficient of ${MONOMIALS[k]}`}
              value={c}
              displayValue={<span style={{ color: COEF_COLOURS[k] }}>{sliderText(c)}</span>}
              min={-3}
              max={3}
              step={0.01}
              onValueChange={(v) => setCoef(k, v)}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Coordinates in which basis"
            options={[
              { value: 'powers', label: 'Coordinates in 1, x, x², x³, x⁴' },
              { value: 'legendre', label: 'Coordinates in Legendre polynomials' },
            ]}
            value={basis}
            onValueChange={setBasis}
          />
          <ToggleButton pressed={showExp} onPressedChange={setShowExp}>
            Show eˣ
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300" aria-label="The matrix D times the coordinate vector">
          <MatrixView entries={shownMatrix} size="sm" columnColours={COEF_COLOURS} digits={0} label={legendre ? 'D in Legendre coordinates' : 'D'} />
          <span className="font-mono">×</span>
          <MatrixView entries={vecCol(shownIn)} size="sm" rowColours={COEF_COLOURS} digits={3} label={name} />
          <span className="font-mono">=</span>
          <MatrixView entries={vecCol(shownOut)} size="sm" rowColours={COEF_COLOURS.map(() => INK.image)} digits={3} label={outName} />
          <span className="text-xs text-muted-foreground">rows: {names.join(', ')}</span>
        </div>
        {legendre && (
          <>
            <LegendreBasisPlot coords={coordsCurrent.map(fToNumber)} current={current} />
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
              <MatrixView entries={picture.change.map((r) => r.map(fFormat))} size="sm" columnColours={COEF_COLOURS} label="B (column k is Pₖ in powers of x)" />
              <span className="text-xs text-muted-foreground">
                powers-of-x coordinates = B × Legendre coordinates, and D in Legendre coordinates is B⁻¹DB
              </span>
            </div>
          </>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={`degree of ${name}`} value={zero ? '— (zero)' : String(degree)} />
          <DemoStat label="eigenvalues of D" value={eigText} />
          <DemoStat label="rank of D (5 columns, 1 crushed)" value={String(facts.rank)} />
          <DemoStat label="first power of D that is 0" value={facts.index === null ? '—' : `D${superscript(facts.index)}`} />
        </div>
        <DemoCallout>
          {preset === 'taylor'
            ? 'Dp is p with its top term dropped: close to p, but not a multiple of it, so still not an eigenvector. Among all functions, eˣ is an eigenvector of d/dx with eigenvalue 1 (the dotted yellow curve is its own derivative), but eˣ is not a polynomial: it needs every power of x.'
            : degree === 0
              ? 'A constant is sent to 0 = 0 × p: constants are the eigenvectors of D, all with eigenvalue 0. They are also its null space.'
              : zero
                ? 'The zero vector. D sends it to itself, and you can go back to p.'
                : `Could Dp = λp for some λ ≠ 0? No: Dp has degree ${degree - 1}, one less than p, so it can never be a non-zero multiple of p. Every eigenvalue of D is 0, and only the constants are eigenvectors.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.vector}>the current vector ({name})</Key>
          <Key colour={INK.image}>its image under D ({outName})</Key>
          {steps > 0 && (
            <Key colour="rgba(226, 232, 240, 0.35)" dashed>
              the starting p
            </Key>
          )}
          {showExp && (
            <Key colour={INK.eigen} dashed>
              eˣ, which equals its derivative
            </Key>
          )}
        </Legend>
        <DemoNote>
          A polynomial of degree at most 4 is the column of its five coefficients, and D is the matrix whose column k is the derivative of the k-th basis polynomial. Coloured
          entries match the basis element they multiply. The Legendre view uses the same polynomials on −1 ≤ x ≤ 1 (the shaded band), scaled so Pₖ(1) = 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const SUPERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function superscript(k: number): string {
  return String(k)
    .split('')
    .map((d) => SUPERS[Number(d)])
    .join('');
}
