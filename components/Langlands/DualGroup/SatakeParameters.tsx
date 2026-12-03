'use client';

import React, { useMemo, useState } from 'react';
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
  SATAKE_GROUPS,
  cabs,
  characteristicCoefficients,
  formClasses,
  fundamentalRepresentatives,
  getSatakeGroup,
  localLFactor,
  satakeWeylGroup,
  standardEigenvalues,
  torusOrbit,
  traceOf,
  wrapAngle,
  type Complex,
  type SatakeGroupId,
  type Vec2,
} from '@/lib/langlands/dual-group';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { fixed, formatComplex, signed } from './format';

/**
 * A conjugacy class in the dual group. Left: the compact dual torus as a
 * square of two angles, with the Weyl group's mirrors and the orbit of a
 * draggable point. Right: the same class as the eigenvalues of a matrix in the
 * standard representation of Ĝ, and the local L-factor they define.
 */

const HEIGHT = 340;
const TAU = 2 * Math.PI;
const PRIMES = [2, 3, 5, 7, 13, 17, 19];
const START: Record<SatakeGroupId, Vec2> = {
  GL2: [4.1, 1.3],
  PGL3: [4.3, 1.9],
  Sp4: [2.2, 0.8],
  SO5: [2.2, 0.8],
};

function squareLayout(width: number, height: number) {
  const side = Math.min(width - 64, height - 58);
  return { left: (width - side) / 2 + 8, top: 16, side };
}

/** 1 − c₁X + c₂X² − …, with X = p^(−s) written out. */
function LocalFactor({ coefficients, p }: { coefficients: readonly Complex[]; p: number }) {
  return (
    <span className="font-mono text-sm">
      1
      {coefficients.slice(1).map((c, i) => {
        const real = Math.abs(c.im) < 5e-4;
        const negative = real && c.re < 0;
        const size = real ? fixed(Math.abs(c.re), 3) : `(${formatComplex(c, 3)})`;
        const power = i + 1;
        return (
          <React.Fragment key={i}>
            {negative ? ' − ' : ' + '}
            {size === '1.000' ? '' : `${size}·`}
            {p}
            <sup>−{power === 1 ? '' : power}s</sup>
          </React.Fragment>
        );
      })}
    </span>
  );
}

export function SatakeParameters() {
  const [groupId, setGroupId] = useState<SatakeGroupId>('Sp4');
  const [phi, setPhi] = useState<Vec2>(START.Sp4);
  const [onCircle, setOnCircle] = useState(true);
  const [rho, setRho] = useState<Vec2>([0, 0]);
  const [p, setP] = useState(5);
  const [fromCurve, setFromCurve] = useState(false);

  const group = getSatakeGroup(groupId);
  const order = useMemo(() => satakeWeylGroup(group).length, [group]);
  const orbit = useMemo(() => torusOrbit(group, phi), [group, phi]);
  const representative = useMemo(() => fundamentalRepresentatives(group, phi)[0] ?? null, [group, phi]);
  const logA = onCircle ? 0 : rho[0];
  const logB = onCircle ? 0 : rho[1];
  const eigenvalues = useMemo(() => standardEigenvalues(group, phi, [logA, logB]), [group, phi, logA, logB]);
  const coefficients = useMemo(() => characteristicCoefficients(eigenvalues), [eigenvalues]);
  const trace = traceOf(eigenvalues);
  const largest = Math.max(...eigenvalues.map(cabs));
  const smallest = Math.min(...eigenvalues.map(cabs));
  const unitary = largest < 1 + 1e-9 && smallest > 1 - 1e-9;
  const value = localLFactor(eigenvalues, p, 1);

  const curveClasses = useMemo(() => formClasses('11a', 20), []);
  const curveClass = curveClasses.find((c) => c.p === p) ?? null;
  const tracesAgree = fromCurve && curveClass !== null && Math.abs(trace.re - curveClass.trace) < 1e-9;

  const placeCurveClass = (prime: number) => {
    const c = curveClasses.find((entry) => entry.p === prime);
    if (!c || c.theta === null) return;
    setGroupId('GL2');
    setOnCircle(true);
    setPhi([wrapAngle(c.theta), wrapAngle(-c.theta)]);
    setFromCurve(true);
  };

  const chooseGroup = (next: SatakeGroupId) => {
    setGroupId(next);
    setPhi(START[next]);
    setFromCurve(false);
  };

  // ---- the dual torus ------------------------------------------------------
  const torusRef = useCanvas(
    (ctx, width, height) => {
      const g = squareLayout(width, height);
      const px = (v: Vec2): [number, number] => [g.left + (v[0] / TAU) * g.side, g.top + g.side - (v[1] / TAU) * g.side];

      ctx.fillStyle = 'rgba(167, 139, 250, 0.2)';
      ctx.beginPath();
      group.fundamental.forEach((v, i) => (i === 0 ? ctx.moveTo(...px(v)) : ctx.lineTo(...px(v))));
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.rect(g.left, g.top, g.side, g.side);
      ctx.clip();
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      for (const mirror of group.mirrors) {
        const n2 = mirror.m * mirror.m + mirror.n * mirror.n;
        for (let j = -4; j <= 8; j++) {
          const base: Vec2 = [(j * mirror.period * mirror.m) / n2, (j * mirror.period * mirror.n) / n2];
          const a = px([base[0] - 20 * mirror.n, base[1] + 20 * mirror.m]);
          const b = px([base[0] + 20 * mirror.n, base[1] - 20 * mirror.m]);
          ctx.beginPath();
          ctx.moveTo(...a);
          ctx.lineTo(...b);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(g.left, g.top, g.side, g.side);

      for (const [angle, text] of [[0, '0'], [Math.PI, 'π'], [TAU, '2π']] as Array<[number, string]>) {
        label(ctx, text, g.left + (angle / TAU) * g.side, g.top + g.side + 12, INK.dim, 'center');
        label(ctx, text, g.left - 8, g.top + g.side - (angle / TAU) * g.side, INK.dim, 'right');
      }
      label(ctx, 'φ₁ = angle of a', g.left + g.side / 2, g.top + g.side + 30, INK.text, 'center');
      ctx.save();
      ctx.translate(g.left - 34, g.top + g.side / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'φ₂ = angle of b', 0, 0, INK.text, 'center');
      ctx.restore();

      for (const point of orbit) {
        const [x, y] = px(point);
        disc(ctx, x, y, 5.5, INK.automorphic);
      }
      if (representative) {
        const [x, y] = px(representative);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, TAU);
        ctx.stroke();
      }
      const [hx, hy] = px(phi);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy, 13, 0, TAU);
      ctx.stroke();
    },
    [group, orbit, representative, phi],
  );

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const g = squareLayout(e.currentTarget.clientWidth, HEIGHT);
    const clamp = (v: number) => Math.max(0, Math.min(TAU - 1e-6, v));
    setPhi([clamp(((x - g.left) / g.side) * TAU), clamp(((g.top + g.side - y) / g.side) * TAU)]);
    setFromCurve(false);
  };

  // ---- the eigenvalues -----------------------------------------------------
  const circleRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 - 6;
      const reach = Math.max(1.25, largest * 1.12);
      const unit = (Math.min(width, height) / 2 - 30) / reach;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - unit * reach, cy);
      ctx.lineTo(cx + unit * reach, cy);
      ctx.moveTo(cx, cy - unit * reach);
      ctx.lineTo(cx, cy + unit * reach);
      ctx.stroke();
      ctx.strokeStyle = unitary ? INK.axis : INK.truth;
      ctx.lineWidth = 1.5;
      ctx.setLineDash(unitary ? [] : [6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, unit, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      eigenvalues.forEach((z, i) => {
        const off = Math.abs(cabs(z) - 1) > 1e-9;
        const colour = off ? INK.bad : INK.automorphic;
        const x = cx + unit * z.re;
        const y = cy - unit * z.im;
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        disc(ctx, x, y, 6, colour);
        const r = Math.max(cabs(z), 1e-6);
        label(ctx, group.weightLabels[i], x + (z.re / r) * 16, y - (z.im / r) * 15, INK.text, 'center');
      });
      label(ctx, `eigenvalues of the class in Ĝ = ${group.dual}`, 12, 16, INK.automorphic);
      label(ctx, '|λ| = 1', cx + unit * 0.72, cy + unit * 0.86, INK.dim, 'left');
    },
    [group, eigenvalues, largest, unitary],
  );

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <canvas
          ref={torusRef}
          className="block w-full cursor-grab touch-none"
          style={{ height: HEIGHT }}
          aria-label={`The compact dual torus of ${group.group} as a square of two angles, with the mirrors of the Weyl group, one shaded fundamental region, and the ${orbit.length} points of the orbit of the chosen point`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) drag(e);
          }}
        />
        <canvas
          ref={circleRef}
          className="block w-full border-t sm:border-l sm:border-t-0"
          style={{ height: HEIGHT }}
          aria-label={`The ${eigenvalues.length} eigenvalues of the class in the standard representation of ${group.dual}, drawn in the complex plane with the unit circle`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Group G</span>
          <OptionGroup<SatakeGroupId>
            aria-label="Group G"
            value={groupId}
            onValueChange={chooseGroup}
            options={SATAKE_GROUPS.map((entry) => ({ value: entry.id, label: `${entry.group} (Ĝ = ${entry.dual})` }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Prime p</span>
          <OptionGroup<number>
            aria-label="Prime p"
            value={p}
            onValueChange={(next) => {
              setP(next);
              if (fromCurve) placeCurveClass(next);
            }}
            options={PRIMES.map((value) => ({ value, label: String(value) }))}
          />
          <ActionButton tone="amber" onClick={() => placeCurveClass(p)}>
            Place the class of 11a at p = {p}
          </ActionButton>
          <ToggleButton
            pressed={onCircle}
            onPressedChange={(pressed) => {
              setOnCircle(pressed);
              if (!pressed && rho[0] === 0 && rho[1] === 0) setRho([0.25, 0]);
              setFromCurve(false);
            }}
          >
            Keep to the unit circle
          </ToggleButton>
        </div>
        {!onCircle && (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider
              label="Size of a"
              aria-label="Absolute value of a"
              value={rho[0]}
              displayValue={`|a| = ${fixed(Math.exp(rho[0]), 2)}`}
              min={-0.4}
              max={0.4}
              step={0.01}
              tone="rose"
              onValueChange={(v) => setRho([v, rho[1]])}
            />
            <LabeledSlider
              label="Size of b"
              aria-label="Absolute value of b"
              value={rho[1]}
              displayValue={`|b| = ${fixed(Math.exp(rho[1]), 2)}`}
              min={-0.4}
              max={0.4}
              step={0.01}
              tone="rose"
              onValueChange={(v) => setRho([rho[0], v])}
            />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${orbit.length} of ${order}`} label="points in the orbit, of the Weyl group’s order: all one class" tone="cyan" />
          <DemoStat value={`${eigenvalues.length} × ${eigenvalues.length}`} label={`the class as a matrix: ${group.representation}`} tone="violet" />
          <DemoStat
            value={formatComplex(trace, 4)}
            label="trace: the sum of the eigenvalues"
            tone={tracesAgree ? 'emerald' : 'cyan'}
          />
          {fromCurve && curveClass ? (
            <DemoStat
              value={fixed(curveClass.trace, 4)}
              label={`a_p/√p with a_p = ${signed(curveClass.ap)}, counted from 11a modulo ${p}`}
              tone={tracesAgree ? 'emerald' : 'amber'}
            />
          ) : (
            <DemoStat
              value={fixed(largest, 3)}
              label="largest absolute value of an eigenvalue"
              tone={unitary ? 'cyan' : 'rose'}
              alarming={!unitary}
            />
          )}
        </div>
        <div className="overflow-x-auto rounded-lg border p-3">
          <div className="whitespace-nowrap text-sm">
            <span className="text-muted-foreground">Local factor at p = {p}: </span>
            <span className="font-mono">
              L<sub>p</sub>(s)<sup>−1</sup> ={' '}
            </span>
            <LocalFactor coefficients={coefficients} p={p} />
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            The product of (1 − λ·{p}
            <sup>−s</sup>) over the {eigenvalues.length} eigenvalues λ, multiplied out. At s = 1 the factor has the value{' '}
            <span className="font-mono text-foreground">{formatComplex(value, 4)}</span>.
          </div>
        </div>
        {!unitary ? (
          <DemoCallout tone="rose">
            An eigenvalue has left the unit circle. For a cusp form on GL<sub>n</sub> the generalised Ramanujan
            conjecture says this never happens at an unramified prime; a class like this one is what a counterexample
            would look like.
            {groupId !== 'GL2' &&
              ' For groups other than GLₙ the statement needs more care: some cusp forms on Sp₄ are known to break the naive version.'}
          </DemoCallout>
        ) : fromCurve && curveClass ? (
          <DemoCallout tone={tracesAgree ? 'emerald' : 'amber'}>
            The curve 11a has a<sub>{p}</sub> = {signed(curveClass.ap)}, counted from its equation. Its class in GL₂ sits
            at angles (θ, −θ) with 2√{p} cos θ = {signed(curveClass.ap)}, and the trace of that class is a<sub>{p}</sub>/√
            {p} = {fixed(curveClass.trace, 4)}. The second point of the orbit is the same matrix with its two eigenvalues
            listed in the other order.
          </DemoCallout>
        ) : (
          <DemoCallout>
            The {orbit.length} sky points are one conjugacy class of {group.dual}: the Weyl group only reorders
            {groupId === 'GL2' || groupId === 'PGL3' ? ' the eigenvalues' : ' and inverts the eigenvalues'}, and the
            picture on the right does not change. The circled point is the one in the shaded region, which holds exactly
            one point of every class off the mirrors.
          </DemoCallout>
        )}
        <DemoNote>
          Left: a point (a, b) = (e<sup>iφ₁</sup>, e<sup>iφ₂</sup>) of the dual torus; opposite edges of the square are
          glued. Dashed lines are the mirrors of the Weyl group and the shaded region is one fundamental region. Right:
          the eigenvalues of the matching diagonal matrix in {group.dual}. Classes here are normalised to be unitary, so
          a curve’s class has trace a<sub>p</sub>/√p. For PGL₃ the dual is SL₃, whose classes are three numbers with
          product 1. Read the other way round, the dual of SL₃ is PGL₃, where a class is three numbers known only up to
          a common factor; that direction is not drawn.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
