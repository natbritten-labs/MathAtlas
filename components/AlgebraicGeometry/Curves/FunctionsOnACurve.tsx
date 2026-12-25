'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { coefficient, compile, isZero, mul, poly, scale, sub, terms, text, type Poly } from '@/lib/algebraic-geometry/poly';
import { bdivide, fromBPoly, toBPoly } from '@/lib/algebraic-geometry/bivariate';
import { qdiv } from '@/lib/algebraic-geometry/rational';
import { normalForm } from '@/lib/algebraic-geometry/groebner';
import { DemoCallout, Examples, INK, Key, label, Legend, line, PolyInput, polyline, usePoly } from '../shared/kit';
import { inkCurve, mark, Plane } from '../shared/Plane';
import { useCurve } from '../shared/curves';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';

const BASES = {
  circle: { name: 'Circle', f: 'x^2 + y^2 - 1', at: (t: number) => [Math.cos(t), Math.sin(t)], range: [0, 2 * Math.PI], span: 1.5 },
  parabola: { name: 'Parabola', f: 'y - x^2', at: (t: number) => [t, t * t], range: [-1.6, 1.6], span: 1.9 },
  cusp: { name: 'Cusp', f: 'y^2 - x^3', at: (t: number) => [t * t, t ** 3], range: [-1.25, 1.25], span: 1.9 },
} as const;
type Base = keyof typeof BASES;
const PAIRS: Record<Base, { name: string; value: string }[]> = {
  circle: [
    { name: 'x² and 1 − y²', value: 'x^2|1 - y^2' },
    { name: 'x⁴ − y⁴ and x² − y²', value: 'x^4 - y^4|x^2 - y^2' },
    { name: 'x and x³', value: 'x|x^3' },
  ],
  parabola: [
    { name: 'y² and x⁴', value: 'y^2|x^4' },
    { name: 'xy and x³', value: 'x*y|x^3' },
    { name: 'y and x', value: 'y|x' },
  ],
  cusp: [
    { name: 'y² and x³', value: 'y^2|x^3' },
    { name: 'y³ and x³y', value: 'y^3|x^3*y' },
    { name: 'x and y', value: 'x|y' },
  ],
};

export function FunctionsOnACurve() {
  const [base, setBase] = useState<Base>('circle');
  const g = usePoly('x^2', 'xy', { maxDegree: 6 });
  const h = usePoly('1 - y^2', 'xy', { maxDegree: 6 });
  const [u, setU] = useState(0.13);
  const B = BASES[base];
  const f = useMemo(() => poly(B.f, 'xy'), [B]);
  const { c } = useCurve(f);
  const t = B.range[0] + u * (B.range[1] - B.range[0]);
  const [px, py] = B.at(t);
  const [G, H] = useMemo(() => [compile(g.poly), compile(h.poly)], [g.poly, h.poly]);
  const verdict = useMemo(() => {
    const d = sub(g.poly, h.poly);
    if (isZero(d)) return { same: true, quotient: null, rest: null };
    // f has a constant leading coefficient in one of the variables, so division leaves a unique remainder
    const rest = normalForm(d, [f], 'lex');
    if (!isZero(rest)) return { same: false, quotient: null, rest: text(rest, 'xy') };
    return { same: true, quotient: quotientText(d, f), rest: null };
  }, [g.poly, h.poly, f]);
  const plot = useCanvas(
    (ctx, w, hh) => {
      const N = 240;
      const at = Array.from({ length: N + 1 }, (_, i) => B.at(B.range[0] + (i / N) * (B.range[1] - B.range[0])));
      const [a, b] = [at.map(([x, y]) => G(x, y)), at.map(([x, y]) => H(x, y))];
      const all = [...a, ...b, 0].filter(Number.isFinite);
      let [lo, hi] = [Math.min(...all), Math.max(...all)];
      if (hi - lo < 1e-6) [lo, hi] = [lo - 1, hi + 1];
      const X = (i: number) => 14 + ((w - 28) * i) / N;
      const Y = (v: number) => hh - 26 - ((hh - 62) * (v - lo)) / (hi - lo);
      line(ctx, 14, Y(0), w - 14, Y(0), INK.axis);
      label(ctx, 'value of the function', 14, 16, INK.muted);
      label(ctx, 'once along the curve →', w - 14, hh - 10, INK.muted, 'right');
      polyline(ctx, a.map((v, i) => [X(i), Y(v)] as [number, number]), INK.curve, 6);
      polyline(ctx, b.map((v, i) => [X(i), Y(v)] as [number, number]), INK.other, 2.2, [8, 6]);
      const i = u * N;
      line(ctx, X(i), 26, X(i), hh - 26, INK.guide, 1, [3, 4]);
      mark(ctx, X(i), Y(G(px, py)), 'ring', '#ffffff', 7);
      mark(ctx, X(i), Y(H(px, py)), 'disc', INK.other, 4);
    },
    [G, H, B, u, px, py],
  );
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: base === 'circle' ? 0 : base === 'cusp' ? 0.75 : 0, cy: base === 'parabola' ? 1.2 : 0, span: B.span }}
          label={`${B.name}, with a point to move along it`}
          className="aspect-square"
          deps={[c, px, py]}
          draw={(ctx, fr) => inkCurve(ctx, fr, c, '#e2e8f0')}
          handles={[{ id: 'p', x: px, y: py, label: 'Point on the curve', colour: INK.curve }]}
          onMove={(_, x, y) => {
            let [best, at] = [Infinity, u];
            for (let i = 0; i <= 720; i++) {
              const q = B.at(B.range[0] + (i / 720) * (B.range[1] - B.range[0]));
              const d = Math.hypot(q[0] - x, q[1] - y);
              if (d < best) [best, at] = [d, i / 720];
            }
            setU(at);
          }}
        />
        <div className="relative aspect-[4/3] border-t border-white/10 sm:aspect-auto sm:border-l sm:border-t-0" style={{ background: INK.background }}>
          <canvas ref={plot} role="img" aria-label="The two functions plotted along the curve" className="absolute inset-0 h-full w-full" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          options={(Object.keys(BASES) as Base[]).map((k) => ({ value: k, label: BASES[k].name }))}
          value={base}
          onValueChange={(k) => {
            setBase(k);
            const [a, b] = PAIRS[k][0].value.split('|');
            g.setText(a);
            h.setText(b);
          }}
        />
        <LabeledSlider label="Position along the curve" value={u} min={0} max={1} step={0.002} displayValue={`(${px.toFixed(2)}, ${py.toFixed(2)})`} onValueChange={setU} />
        <div className="grid gap-3 sm:grid-cols-2">
          <PolyInput state={g} label="First function, g" suffix="= g" />
          <PolyInput state={h} label="Second function, h" suffix="= h" colour={INK.other} />
        </div>
        <Examples
          label="Try the pair"
          items={PAIRS[base]}
          onPick={(v) => {
            const [a, b] = v.split('|');
            g.setText(a);
            h.setText(b);
          }}
        />
        <Legend>
          <Key colour={INK.curve}>g along the curve</Key>
          <Key colour={INK.other} dashed>h along the curve</Key>
        </Legend>
        <DemoCallout>
          {verdict.same ? (
            verdict.quotient ? (
              <p>
                <strong>Two formulas, one function.</strong> On this curve g and h are equal at every point, because g − h is a multiple of the curve’s equation: <MathText>{`g − h = ${verdict.quotient === '1' ? '' : `(${verdict.quotient}) · `}${verdict.quotient === '1' ? text(f, 'xy') : `(${text(f, 'xy')})`}`}</MathText>. Off the curve they differ.
              </p>
            ) : (
              <p><strong>The same polynomial.</strong> Change one formula by adding any multiple of <MathText>{text(f, 'xy')}</MathText> and the two will still agree on the curve.</p>
            )
          ) : (
            <p>
              <strong>Different functions.</strong> Divide g − h by the curve’s equation and <MathText>{verdict.rest ?? ''}</MathText> is left over, so somewhere on the curve the two disagree. They can still agree at single points, where the two graphs cross.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** d ÷ f for a multiple d of f, written out. */
function quotientText(d: Poly, f: Poly): string {
  const q = fromBPoly(bdivide(toBPoly(d), toBPoly(f)));
  // the division works up to a constant factor: put it back
  const p = mul(q, f);
  const first = terms(d)[0];
  return text(scale(q, qdiv(first.c, coefficient(p, first.e))), 'xy');
}
