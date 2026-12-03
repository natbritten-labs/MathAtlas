'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ActionButton } from '@/components/shared/DemoControls';
import { useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { cx } from '@/lib/hodge/lattice';
import { applyMatrix, fieldWithPeriods, flatPeriods, flatStar, holomorphicPeriods, matMul, quarterTurn, type FlatField } from '@/lib/hodge/complex-structure';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, fmtComplex } from './format';
import { MatrixBox } from './MatrixBox';

/**
 * The flat torus ℂ/(ℤ + ℤτ) as its lattice parallelogram, with τ dragged by the reader. A constant flow
 * ω (a harmonic form on a flat torus) is set by its periods round a (0 → 1) and b (0 → τ); its arrows
 * turn by a quarter-turn to ⋆ω, and by a half-turn to ⋆⋆ω = −ω. The periods of the turned flows are
 * integrated from the drawn fields and compared with the matrix J(τ) of the star in period
 * coordinates, whose square is computed: −1.
 */

type Mode = 'omega' | 'star' | 'twice';

const VIEW: View = { xMin: -1.75, xMax: 2.75, yMin: -0.45, yMax: 2.7 };
const TAU0 = vec(0.35, 1.1);
const IM_MIN = 0.2;
const IM_MAX = 2.4;
const RE_MAX = 1.5;
const TARGET: Record<Mode, number> = { omega: 0, star: Math.PI / 2, twice: Math.PI };
const SAMPLES = 4;

const constrainTau = (_id: 'T', p: Vec): Vec => vec(Math.max(-RE_MAX, Math.min(RE_MAX, p.x)), Math.max(IM_MIN, Math.min(IM_MAX, p.y)));

const rotate = (f: FlatField, angle: number): FlatField => ({
  p: f.p * Math.cos(angle) - f.q * Math.sin(angle),
  q: f.p * Math.sin(angle) + f.q * Math.cos(angle),
});

function drawFigure(b: Board, tau: Vec, field: FlatField | null, mode: Mode, angle: number) {
  b.grid(0.5);
  b.axes();
  const one = vec(1, 0);
  const corner = vec(1 + tau.x, tau.y);
  // Neighbouring copies of the parallelogram: the lattice ℤ + ℤτ tiles the plane.
  for (let m = -1; m <= 1; m++)
    for (let n = -2; n <= 2; n++) {
      if (m === 0 && n === 0) continue;
      const o = vec(n + m * tau.x, m * tau.y);
      b.polygon([o, vec(o.x + 1, o.y), vec(o.x + 1 + tau.x, o.y + tau.y), vec(o.x + tau.x, o.y + tau.y)], { colour: 'rgba(148, 163, 184, 0.18)', width: 1 });
      b.point(o, 'rgba(148, 163, 184, 0.5)', 2.5);
    }
  b.polygon([vec(0, 0), one, corner, tau], { colour: 'rgba(148, 163, 184, 0.5)', fill: 'rgba(34, 211, 238, 0.06)', width: 1 });
  b.segment(vec(0, 0), one, { colour: INK.loopA, width: 3 });
  b.segment(vec(0, 0), tau, { colour: INK.loopB, width: 3 });
  b.text(vec(0.5, 0), 'a', { colour: INK.loopA, dy: 14, align: 'center' });
  b.text(vec(tau.x / 2, tau.y / 2), 'b', { colour: INK.loopB, dx: -12, align: 'right' });
  b.text(vec(0, 0), '0', { colour: INK.muted, dx: -6, dy: 12, align: 'right' });
  b.text(one, '1', { colour: INK.muted, dx: 6, dy: 12 });

  if (field) {
    const size = Math.hypot(field.p, field.q);
    // The parallelogram's narrower height sets the room for each arrow.
    const width = Math.min(tau.y, tau.y / Math.hypot(tau.x, tau.y));
    const room = Math.max(0.07, Math.min(0.2, (0.85 * width) / SAMPLES));
    const k = size > 0 ? Math.min(0.12, room / size) : 0;
    const turned = rotate(field, angle);
    const showTurned = mode !== 'omega' || angle > 1e-3;
    for (let i = 0; i < SAMPLES; i++)
      for (let j = 0; j < SAMPLES; j++) {
        const u = (i + 0.5) / SAMPLES;
        const w = (j + 0.5) / SAMPLES;
        const P = vec(u + w * tau.x, w * tau.y);
        if (size > 0) {
          b.arrow(P, vec(P.x + k * field.p, P.y + k * field.q), showTurned ? 'rgba(52, 211, 153, 0.45)' : INK.harmonic, 2);
          if (showTurned) b.arrow(P, vec(P.x + k * turned.p, P.y + k * turned.q), INK.holomorphic, 2.2);
        }
        b.point(P, INK.muted, 1.5);
      }
    // Mark the right angle at one sample point once the quarter-turn is complete.
    if (size > 0 && mode === 'star' && Math.abs(angle - Math.PI / 2) < 1e-3) {
      const P = vec(0.5 / SAMPLES + (0.5 / SAMPLES) * tau.x, (0.5 / SAMPLES) * tau.y);
      b.angle(P, vec(P.x + field.p, P.y + field.q), vec(P.x + turned.p, P.y + turned.q), { colour: INK.text, radiusPx: 10, right: true });
    }
  }
  b.handle(tau, 'τ', INK.handle);
}

export function QuarterTurn() {
  const [A, setA] = useState(1);
  const [B, setB] = useState(0.5);
  const [mode, setMode] = useState<Mode>('star');
  const [angle, setAngle] = useState(TARGET.star);

  const target = TARGET[mode];
  const animating = Math.abs(angle - target) > 1e-4;
  useAnimationLoop((dt) => {
    setAngle((a) => {
      const step = 2.4 * dt;
      if (Math.abs(target - a) <= step) return target;
      return a + Math.sign(target - a) * step;
    });
  }, animating);

  const { ref, bind, points, setPoints } = useBoard<'T'>({
    view: VIEW,
    initial: { T: TAU0 },
    constrain: constrainTau,
    draw: (b, pts) => drawFigure(b, pts.T, fieldWithPeriods(A, B, cx(pts.T.x, pts.T.y)), mode, angle),
    deps: [A, B, mode, angle],
  });
  const T = points.T;
  const tau = useMemo(() => cx(T.x, T.y), [T.x, T.y]);
  const field = useMemo(() => fieldWithPeriods(A, B, tau), [A, B, tau]);
  const setTau = (t: Vec) => setPoints({ T: constrainTau('T', t) });

  const J = useMemo(() => flatStar(tau), [tau]);
  const J2 = J ? matMul(J, J) : null;
  const omegaPeriods = field ? flatPeriods(field, tau) : null;
  const starField = field ? quarterTurn(field) : null;
  const starPeriods = starField ? flatPeriods(starField, tau) : null;
  const twicePeriods = starField ? flatPeriods(quarterTurn(starField), tau) : null;
  const predictedStar = J ? applyMatrix(J, [A, B]) : null;
  const predictedTwice = J && predictedStar ? applyMatrix(J, predictedStar) : null;
  const dz = holomorphicPeriods(tau);
  const zero = A === 0 && B === 0;

  const rows: { name: React.ReactNode; colour: string; measured: [number, number] | null; predicted: number[] | null; how: string }[] = [
    { name: 'ω', colour: INK.harmonic, measured: omegaPeriods, predicted: null, how: 'set by the sliders' },
    { name: '⋆ω', colour: INK.holomorphic, measured: starPeriods, predicted: predictedStar, how: 'J × (periods of ω)' },
    { name: '⋆⋆ω', colour: INK.holomorphic, measured: twicePeriods, predicted: predictedTwice, how: 'J² × (periods of ω)' },
  ];

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="The lattice parallelogram of a flat torus with corners 0, 1, τ and 1 + τ. Edge a runs from 0 to 1 in amber, edge b from 0 to τ in violet. Arrows show a constant flow and its quarter-turn. Drag τ, or focus the picture and use the arrow keys."
      />
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'omega' as Mode, label: 'ω' },
            { value: 'star' as Mode, label: 'ω and ⋆ω (a quarter-turn)' },
            { value: 'twice' as Mode, label: '⋆⋆ω (turned twice)' },
          ]}
          value={mode}
          onValueChange={setMode}
          aria-label="Which flows to show"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Period of ω round a" value={A} min={-2} max={2} step={0.1} displayValue={fmt(A, 1)} onValueChange={setA} tone="amber" />
          <LabeledSlider label="Period of ω round b" value={B} min={-2} max={2} step={0.1} displayValue={fmt(B, 1)} onValueChange={setB} tone="violet" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setTau(vec(0, 1))}>Square torus, τ = i</ActionButton>
          <ActionButton onClick={() => setTau(vec(0.5, Math.sqrt(3) / 2))}>Hexagonal torus</ActionButton>
          <ActionButton onClick={() => setTau(vec(1.2, 0.3))}>A long thin torus</ActionButton>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[360px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">flow</th>
                <th className="py-1 pr-3 font-normal">integral round a</th>
                <th className="py-1 pr-3 font-normal">integral round b</th>
                <th className="py-1 font-normal">from the matrix J</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans" style={{ color: row.colour }}>
                    {row.name}
                  </td>
                  <td className="py-1 pr-3">{fmt(row.measured?.[0], 3)}</td>
                  <td className="py-1 pr-3">{fmt(row.measured?.[1], 3)}</td>
                  <td className="py-1">
                    {row.predicted ? `(${fmt(row.predicted[0], 3)}, ${fmt(row.predicted[1], 3)})` : <span className="font-sans text-muted-foreground">{row.how}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <MatrixBox title="J, the quarter-turn on periods (from τ)" entries={J} digits={3} />
          <MatrixBox title="J², computed" entries={J2} digits={3} />
          <div className="rounded-lg border border-border/60 p-3">
            <div className="text-[10px] leading-tight text-muted-foreground">periods of the holomorphic form dz = dx + i dy</div>
            <div className="mt-1 font-mono text-sm tabular-nums" style={{ color: INK.holomorphic }}>
              round a: {fmtComplex(dz[0], 2)}
              <br />
              round b: {fmtComplex(dz[1], 2)}
            </div>
            <div className="mt-1 text-[10px] leading-tight text-muted-foreground">τ is a period of the holomorphic form</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmtComplex(tau, 2)} label="τ, the corner you drag" />
          <DemoStat value={J ? fmt(J[0][0] + J[1][1], 3) : '—'} label="trace of J" />
          <DemoStat value={J ? fmt(J[0][0] * J[1][1] - J[0][1] * J[1][0], 3) : '—'} label="determinant of J" />
          <DemoStat value={J2 ? fmt(J2[0][0], 3) : '—'} label="J² on the diagonal" tone="teal" />
        </div>
        <DemoCallout>
          {zero ? (
            'The zero flow has nothing to turn: ⋆0 = 0. Move a slider to give ω a period.'
          ) : mode === 'twice' ? (
            <>Turning twice reverses every arrow: ⋆⋆ω = −ω, and its periods are minus those of ω. So J² = −1, and J behaves like multiplication by i.</>
          ) : mode === 'star' ? (
            <>
              Each teal arrow is the emerald one turned 90° anticlockwise. Integrating the turned flow along the two edges gives the same
              periods as multiplying the periods of ω by J, a matrix that depends only on τ.
            </>
          ) : (
            <>A constant flow on a flat torus has no swirl and no sources: it is harmonic. Its two periods pin it down. Show its quarter-turn.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.harmonic}>ω, a harmonic flow</Key>
          <Key colour={INK.holomorphic}>its turned copy</Key>
          <Key colour={INK.loopA}>edge a, 0 to 1</Key>
          <Key colour={INK.loopB}>edge b, 0 to τ</Key>
        </Legend>
        <DemoNote>
          Opposite edges of the parallelogram are glued, so the edges a and b are loops on the torus. The integrals in the table are
          sums along the drawn edges of the drawn constant fields; the column beside them comes from the formula for J. The quarter-turn
          is anticlockwise, so with z = x + iy it sends dx to dy and dz to −i dz.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
