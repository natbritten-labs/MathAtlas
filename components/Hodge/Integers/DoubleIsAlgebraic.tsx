'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { classStatus, countStatuses, formatFactorisation, kollarCondition, LINES_UP_TO_DEGREE, type ClassStatus } from '@/lib/hodge/torsion';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { int } from './format';

/**
 * Kollár's examples as a number line. X is a very general hypersurface of degree d in ℙ⁴; H⁴(X, ℤ) = ℤ·α
 * with α of degree 1, every class is a Hodge class, and h² = d·α is the class of a plane section. The
 * library factors d, applies Kollár's condition (a prime p ≥ 5 with p³ | d) and classifies each class
 * k·α for |k| ≤ 2d. The overview strip shows the whole range; drag the lens or tap a class to inspect it.
 */

const DEGREES = [3, 5, 27, 64, 100, 125, 250, 343, 375, 1000, 1331] as const;
const HALF = 12; // the lens shows k − HALF … k + HALF

const STATUS_COLOUR: Record<ClassStatus, string> = { algebraic: INK.algebraic, 'not-algebraic': INK.hodge, undecided: INK.hodge };

interface Layout {
  left: number;
  right: number;
  stripY: number;
  lineY: number;
  xStrip: (k: number) => number;
  kStrip: (x: number) => number;
  xLens: (k: number) => number;
  kLens: (x: number) => number;
}

function layout(width: number, d: number, centre: number): Layout {
  const left = 24;
  const right = width - 24;
  const span = Math.max(1, right - left);
  const R = 2 * d;
  const step = span / (2 * HALF);
  return {
    left,
    right,
    stripY: 46,
    lineY: 170,
    xStrip: (k) => left + ((k + R) / (2 * R)) * span,
    kStrip: (x) => Math.round(((x - left) / span) * 2 * R - R),
    xLens: (k) => left + (k - centre + HALF) * step,
    kLens: (x) => Math.round((x - left) / step + centre - HALF),
  };
}

const clampK = (k: number, d: number) => Math.max(-2 * d, Math.min(2 * d, k));

/** k·x written as a reader would: x, −x, 3·x. */
const times = (k: number, x: string) => (k === 1 ? x : k === -1 ? `−${x}` : `${int(k)}·${x}`);

function describe(d: number, k: number, rational: boolean): string {
  const kText = int(k);
  const ka = times(k, 'α');
  if (rational) {
    if (k === 0) return 'The zero class: the empty cycle.';
    return `Over ℚ: ${ka} = (${kText}/${d})·h², a rational multiple of the class of a plane section. Every Hodge class here is algebraic with rational coefficients.`;
  }
  const status = classStatus(d, k);
  if (k === 0) return 'The zero class: the empty cycle, algebraic.';
  if (status === 'algebraic') {
    if (d <= LINES_UP_TO_DEGREE) return `Every hypersurface of degree at most 5 in ℙ⁴ contains a line, whose class is α; so ${ka} is ${kText} times a line. Every class is algebraic.`;
    return `${ka} = ${times(k / d, 'h²')}: ${Math.abs(k / d)} copies of a curve cut by two hyperplanes (taken with a minus sign if negative). Algebraic with integer coefficients.`;
  }
  const kollar = kollarCondition(d);
  if (status === 'not-algebraic' && kollar)
    return `Kollár: every curve on X has degree divisible by ${kollar.modulus}, and ${ka} has degree ${kText}, which is not. So no combination of curves with integer coefficients has this class, although it is a Hodge class and ${d} times it, ${times(k, 'h²')}, is algebraic.`;
  if (kollar) return `Degree ${kText} is divisible by ${kollar.modulus}, so Kollár’s theorem allows it; whether a curve of this class exists is not decided by this theorem.`;
  return `Degree ${d} has no prime p ≥ 5 with p³ dividing it, so Kollár’s theorem says nothing here: not decided by this theorem.`;
}

export function DoubleIsAlgebraic() {
  const [d, setD] = useState<number>(125);
  const [rational, setRational] = useState(false);
  const [k, setK] = useState(1);
  const dragging = useRef<'strip' | null>(null);

  const kollar = kollarCondition(d);
  const counts = useMemo(() => countStatuses(d, 2 * d), [d]);
  const centre = clampK(k, d);

  const ref = useCanvas(
    (ctx, w) => {
      const L = layout(w, d, centre);
      const R = 2 * d;
      // ---- overview strip: every class k·α with |k| ≤ 2d
      label(ctx, `all classes k·α with |k| ≤ ${R}: drag to move the lens`, L.left, 16, INK.dim);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
      ctx.fillRect(L.left, L.stripY - 12, L.right - L.left, 24);
      if (rational) {
        ctx.fillStyle = 'rgba(232, 121, 249, 0.55)';
        ctx.fillRect(L.left, L.stripY - 12, L.right - L.left, 24);
      } else {
        const m = kollar?.modulus ?? 0;
        if (m && d > LINES_UP_TO_DEGREE) {
          // Classes Kollár allows (multiples of the modulus): thin gold marks.
          ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
          for (let j = Math.ceil(-R / m) * m; j <= R; j += m) ctx.fillRect(L.xStrip(j) - 0.5, L.stripY - 8, 1, 16);
        }
        ctx.fillStyle = INK.algebraic;
        const stepA = d <= LINES_UP_TO_DEGREE ? 1 : d;
        for (let j = -R; j <= R; j += stepA) ctx.fillRect(L.xStrip(j) - 1.5, L.stripY - 14, 3, 28);
      }
      // the lens
      const a = L.xStrip(clampK(centre - HALF, d));
      const b = L.xStrip(clampK(centre + HALF, d));
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(a - 2, L.stripY - 17, Math.max(4, b - a + 4), 34);
      label(ctx, int(-R), L.left, L.stripY + 28, INK.muted, 'left');
      label(ctx, '0', L.xStrip(0), L.stripY + 28, INK.muted, 'center');
      label(ctx, int(R), L.right, L.stripY + 28, INK.muted, 'right');
      // connector from the lens to the zoomed line
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a, L.stripY + 17);
      ctx.lineTo(L.left, L.lineY - 34);
      ctx.moveTo(b, L.stripY + 17);
      ctx.lineTo(L.right, L.lineY - 34);
      ctx.stroke();

      // ---- the zoomed number line
      ctx.strokeStyle = rational ? INK.algebraic : INK.axis;
      ctx.lineWidth = rational ? 5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(L.left - 10, L.lineY);
      ctx.lineTo(L.right + 10, L.lineY);
      ctx.stroke();
      const step = (L.right - L.left) / (2 * HALF);
      const r = Math.max(3.5, Math.min(9, step * 0.36));
      for (let j = centre - HALF; j <= centre + HALF; j++) {
        if (j < -R || j > R) continue;
        const x = L.xLens(j);
        const status: ClassStatus = rational ? 'algebraic' : classStatus(d, j);
        ctx.beginPath();
        ctx.arc(x, L.lineY, r, 0, 2 * Math.PI);
        if (status === 'algebraic') {
          ctx.fillStyle = INK.algebraic;
          ctx.fill();
          ctx.strokeStyle = INK.hodge;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (status === 'not-algebraic') {
          ctx.fillStyle = INK.background;
          ctx.fill();
          ctx.strokeStyle = INK.hodge;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x - r * 0.55, L.lineY - r * 0.55);
          ctx.lineTo(x + r * 0.55, L.lineY + r * 0.55);
          ctx.moveTo(x + r * 0.55, L.lineY - r * 0.55);
          ctx.lineTo(x - r * 0.55, L.lineY + r * 0.55);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = INK.hodgeSoft;
          ctx.fill();
          ctx.strokeStyle = INK.hodge;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([2, 2]);
          ctx.stroke();
          ctx.setLineDash([]);
          if (r >= 6) label(ctx, '?', x, L.lineY + 4, INK.hodge, 'center');
        }
        const marked = j === centre || j % 5 === 0;
        if (marked && (j === centre || step > 9 || j % 10 === 0)) label(ctx, int(j), x, L.lineY + r + 16, j === centre ? INK.accent : INK.muted, 'center');
      }
      // the selected class
      const xs = L.xLens(centre);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xs, L.lineY, r + 5, 0, 2 * Math.PI);
      ctx.stroke();
      const status = rational ? 'algebraic' : classStatus(d, centre);
      const word = centre === 0 ? 'the zero class' : status === 'algebraic' ? 'algebraic' : status === 'not-algebraic' ? 'Hodge, not algebraic over ℤ' : 'Hodge, not decided';
      label(ctx, `${times(centre, 'α')}: ${word}`, xs, L.lineY - r - 14, STATUS_COLOUR[status], 'center');
      label(ctx, 'α generates H^4(X, ℤ); h² = d·α is a plane section', L.left, 236, INK.dim);
    },
    [d, rational, centre, kollar],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>, start: boolean) => {
    const [x, y] = pointerPos(e);
    const L = layout(e.currentTarget.clientWidth, d, centre);
    if (start) dragging.current = y < 100 ? 'strip' : null;
    if (dragging.current === 'strip') setK(clampK(L.kStrip(x), d));
    else if (start && Math.abs(y - L.lineY) < 40) setK(clampK(L.kLens(x), d));
  };

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        tabIndex={0}
        className="h-[250px] w-full touch-none rounded-t-md outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        aria-label={`Classes k times alpha on a very general hypersurface of degree ${d} in projective 4-space. The strip shows all classes with k between minus ${2 * d} and ${2 * d}; the lens below shows 25 of them. Drag on the strip, tap a class, or use the left and right arrow keys to choose one. Selected: ${centre}.`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e, true);
        }}
        onPointerMove={(e) => {
          if (dragging.current) pick(e, false);
        }}
        onPointerUp={() => (dragging.current = null)}
        onPointerCancel={() => (dragging.current = null)}
        onKeyDown={(e) => {
          const by = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowRight') setK((v) => clampK(v + by, d));
          else if (e.key === 'ArrowLeft') setK((v) => clampK(v - by, d));
          else return;
          e.preventDefault();
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Degree d =</span>
          <OptionGroup
            options={DEGREES.map((n) => ({ value: n, label: `${n}`, tone: kollarCondition(n) ? ('fuchsia' as const) : undefined }))}
            value={d}
            onValueChange={(n) => {
              setD(n);
              setK(1);
            }}
            aria-label="Degree of the hypersurface"
          />
        </div>
        <ToggleButton pressed={rational} onPressedChange={setRational} tone="fuchsia">
          Rational coefficients
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatFactorisation(d)} label={`d = ${d}, factorised`} />
          <DemoStat value={kollar ? kollar.primes.join(', ') : '—'} label={kollar ? 'primes p ≥ 5 with p³ | d (Kollár applies)' : 'no prime p ≥ 5 with p³ | d'} tone="fuchsia" />
          <DemoStat value={rational ? 4 * d + 1 : counts.algebraic} label={`classes known algebraic${rational ? ' over ℚ' : ' over ℤ'} (of ${4 * d + 1} Hodge classes)`} tone="fuchsia" />
          <DemoStat
            value={rational ? 0 : kollar && d > LINES_UP_TO_DEGREE ? counts['not-algebraic'] : '—'}
            label={rational ? 'not algebraic over ℚ' : kollar && d > LINES_UP_TO_DEGREE ? 'Hodge classes proved not algebraic over ℤ' : 'none proved non-algebraic by this theorem'}
            tone="amber"
          />
        </div>
        <DemoCallout tone={rational || classStatus(d, centre) === 'algebraic' ? 'fuchsia' : 'amber'}>{describe(d, centre, rational)}</DemoCallout>
        <Legend>
          <Key colour={INK.algebraic}>algebraic (filled)</Key>
          <Key colour={INK.hodge}>Hodge class, proved not algebraic over ℤ (hollow, crossed)</Key>
          <Key colour={INK.hodge} dashed>
            Hodge class, not decided (dashed, ?)
          </Key>
        </Legend>
        <DemoNote>
          Every class in H<sup>4</sup>(X, ℤ) has type (2, 2), so all of them are Hodge classes (gold). The class of a curve is its degree times α. Kollár’s
          theorem is for a very general hypersurface, one outside countably many special families, and it is used here in the form of Voisin’s survey: a prime
          p coprime to 6 with p³ dividing d. Between the multiples of d and the classes Kollár rules out lie classes these results do not decide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
