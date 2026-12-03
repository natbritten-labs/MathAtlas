'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';
import {
  buildFactor,
  type FactorSpec,
  kunnethBetti,
  kunnethSteps,
  noetherCheck,
  productOfCurvesKSquared,
  sumSteps,
} from '@/lib/hodge/diamond-extras';
import { bettiNumbers, eulerCharacteristicOf, productDiamond } from '@/lib/hodge/hodge-numbers';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { DiamondCells, cellCentre, useCellFocus } from './DiamondView';
import { type Cell, hpq, inDiamond, num, sameCell } from './format';

/**
 * Diamonds of products. Each nonzero cell h^{a,b}(X) times each nonzero cell h^{c,d}(Y) slides to
 * position (a + c, b + d) of the product diamond and adds in (the Künneth formula, compatible with the
 * Hodge decomposition). The product's Betti numbers are then checked against the Künneth sum of the
 * factors' Betti numbers alone, and χ(X × Y) against χ(X)·χ(Y).
 */

type FactorKind = FactorSpec['kind'];

const KINDS: { value: FactorKind; label: string }[] = [
  { value: 'elliptic', label: 'Elliptic curve' },
  { value: 'curve', label: 'Curve of genus g' },
  { value: 'p1', label: 'ℙ¹' },
  { value: 'p2', label: 'ℙ²' },
  { value: 'k3', label: 'K3 surface' },
];

/** Seconds per contribution. */
const STEP_TIME = 0.9;
/** Fraction of a step spent bringing the two factors together. */
const MERGE = 0.35;

// Layout of the composite picture, in SVG units.
const S_SMALL = 15;
const S_BIG = 21;
const X_CENTRE = -95;
const Y_CENTRE = 95;
const SMALL_TOP = 40;
const MERGE_POINT: [number, number] = [0, 124];
const BIG_TOP = 166;
const VIEW = { x: -150, y: 0, w: 300, h: 362 };

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function specFor(kind: FactorKind, genus: number): FactorSpec {
  return kind === 'curve' ? { kind, genus } : { kind };
}

export function DiamondsOfProducts() {
  const [kindX, setKindX] = useState<FactorKind>('elliptic');
  const [kindY, setKindY] = useState<FactorKind>('elliptic');
  const [genusX, setGenusX] = useState(2);
  const [genusY, setGenusY] = useState(3);

  const X = useMemo(() => buildFactor(specFor(kindX, genusX)), [kindX, genusX]);
  const Ybase = useMemo(() => buildFactor(specFor(kindY, genusY)), [kindY, genusY]);
  const Y = useMemo(() => (X.name === Ybase.name ? { ...Ybase, name: `${Ybase.name}′` } : Ybase), [X, Ybase]);
  const product = useMemo(() => productDiamond(X.diamond, Y.diamond), [X, Y]);
  const steps = useMemo(() => kunnethSteps(X.diamond, Y.diamond), [X, Y]);
  const n = product.length - 1;
  const total = steps.length;

  // Animation state: `done` contributions added, `t` the progress of the next one; null means all done.
  const [anim, setAnim] = useState<{ done: number; t: number } | null>(null);
  const [running, setRunning] = useState(false);
  const done = anim === null ? total : Math.min(anim.done, total);
  const t = anim === null ? 0 : anim.t;

  const resetAll = () => {
    setAnim(null);
    setRunning(false);
  };

  useAnimationLoop((dt) => {
    setAnim((a) => {
      const cur = a ?? { done: 0, t: 0 };
      if (cur.done >= total) return cur;
      const nt = cur.t + Math.min(dt, 0.1) / STEP_TIME;
      return nt >= 1 ? { done: cur.done + 1, t: 0 } : { done: cur.done, t: nt };
    });
  }, running);
  useEffect(() => {
    if (running && done >= total) setRunning(false);
  }, [running, done, total]);

  const partial = useMemo(() => sumSteps(steps, n, done), [steps, n, done]);
  const values = useMemo(
    () => partial.map((row, p) => row.map((v, q) => (v === 0 && product[p][q] !== 0 ? null : v))),
    [partial, product],
  );

  const inFlight = done < total && (running || t > 0) ? steps[done] : null;
  const justAdded = done > 0 && done <= total && anim !== null && t < 0.3 ? steps[done - 1] : null;
  const nextStep = done < total ? steps[done] : null;

  const focus = useCellFocus(null);
  const productFocus = inDiamond(focus.active, n);

  // Two routes to the Betti numbers and χ.
  const bettiProduct = bettiNumbers(product);
  const bettiKunneth = kunnethBetti(bettiNumbers(X.diamond), bettiNumbers(Y.diamond));
  const bettiAgree = bettiProduct.every((b, k) => b === bettiKunneth[k]);
  const chiX = eulerCharacteristicOf(X.diamond);
  const chiY = eulerCharacteristicOf(Y.diamond);
  const chiProduct = eulerCharacteristicOf(product);
  const noether =
    X.curveGenus !== null && Y.curveGenus !== null ? noetherCheck(product, productOfCurvesKSquared(X.curveGenus, Y.curveGenus)) : null;
  const bothElliptic = X.curveGenus === 1 && Y.curveGenus === 1;
  const productName = `${X.name} × ${Y.name}`;

  // Chips in flight.
  let chips: React.ReactNode = null;
  if (inFlight) {
    const sx = cellCentre(inFlight.a, inFlight.b, X_CENTRE, SMALL_TOP, S_SMALL);
    const sy = cellCentre(inFlight.c, inFlight.d, Y_CENTRE, SMALL_TOP, S_SMALL);
    const target = cellCentre(inFlight.p, inFlight.q, 0, BIG_TOP, S_BIG);
    if (t < MERGE) {
      const u = ease(t / MERGE);
      chips = (
        <>
          <Chip at={lerp(sx, MERGE_POINT, u)} text={num(X.diamond[inFlight.a][inFlight.b])} />
          <Chip at={lerp(sy, MERGE_POINT, u)} text={num(Y.diamond[inFlight.c][inFlight.d])} />
        </>
      );
    } else {
      const u = ease((t - MERGE) / (1 - MERGE));
      chips = <Chip at={lerp(MERGE_POINT, target, u)} text={num(inFlight.value)} strong />;
    }
  }

  const sourceX: Cell | null = nextStep ? { p: nextStep.a, q: nextStep.b } : null;
  const sourceY: Cell | null = nextStep ? { p: nextStep.c, q: nextStep.d } : null;

  const changeFactor = (fn: () => void) => {
    fn();
    resetAll();
    focus.setPinned(null);
  };

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="grid gap-4 md:grid-cols-2">
          <FactorPicker
            title="X"
            kind={kindX}
            genus={genusX}
            onKind={(k) => changeFactor(() => setKindX(k))}
            onGenus={(g) => changeFactor(() => setGenusX(g))}
          />
          <FactorPicker
            title="Y"
            kind={kindY}
            genus={genusY}
            onKind={(k) => changeFactor(() => setKindY(k))}
            onGenus={(g) => changeFactor(() => setGenusY(g))}
          />
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
        <svg
          viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
          className="mx-auto block h-auto max-h-[480px] w-full"
          role="group"
          aria-label={`The Hodge diamonds of ${X.name.replace(/\^/g, ' ')} and ${Y.name.replace(/\^/g, ' ')}, and of their product, built cell by cell. Hover over or tap a cell of the product to see the sum that makes it.`}
          onPointerLeave={() => focus.setHover(null)}
        >
          <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill={INK.background} />
          <text x={X_CENTRE} y={14} textAnchor="middle" fontSize={12} fill={INK.text}>
            <SvgMathText>{`X = ${X.name}`}</SvgMathText>
          </text>
          <text x={Y_CENTRE} y={14} textAnchor="middle" fontSize={12} fill={INK.text}>
            <SvgMathText>{`Y = ${Y.name}`}</SvgMathText>
          </text>
          <text x={0} y={SMALL_TOP + 2 * S_SMALL} textAnchor="middle" dominantBaseline="central" fontSize={20} fill={INK.dim}>
            ×
          </text>
          <DiamondCells h={X.diamond} cx={X_CENTRE} cy={SMALL_TOP} s={S_SMALL} active={sourceX} mirrors={false} />
          <DiamondCells h={Y.diamond} cx={Y_CENTRE} cy={SMALL_TOP} s={S_SMALL} active={sourceY} mirrors={false} />
          <text x={0} y={BIG_TOP - S_BIG - 10} textAnchor="middle" fontSize={12} fill={INK.text}>
            <SvgMathText>{productName}</SvgMathText>
          </text>
          <DiamondCells
            h={product}
            values={values}
            cx={0}
            cy={BIG_TOP}
            s={S_BIG}
            active={productFocus}
            mirrors={false}
            flash={justAdded ? { p: justAdded.p, q: justAdded.q } : null}
            onHover={focus.setHover}
            onPick={(cell) => focus.setPinned((old) => (sameCell(old, cell) ? null : cell))}
            name="X × Y"
          />
          {chips}
        </svg>
        <div className="space-y-3 text-sm">
          <StepPanel
            done={done}
            total={total}
            next={nextStep}
            partial={partial}
            X={X.name}
            Y={Y.name}
            xValue={nextStep ? X.diamond[nextStep.a][nextStep.b] : 0}
            yValue={nextStep ? Y.diamond[nextStep.c][nextStep.d] : 0}
          />
          {productFocus && <CellSum cell={productFocus} steps={steps} value={product[productFocus.p][productFocus.q]} />}
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (running) setRunning(false);
            else {
              if (done >= total) setAnim({ done: 0, t: 0 });
              setRunning(true);
            }
          }}
          onStep={() =>
            setAnim((a) => {
              const cur = a ?? { done: total, t: 0 };
              return cur.done >= total ? { done: 0, t: 0 } : { done: cur.done + 1, t: 0 };
            })
          }
          onReset={() => {
            setAnim({ done: 0, t: 0 });
            setRunning(false);
          }}
          resetLabel="Empty the product"
        >
          <ActionButton onClick={resetAll} disabled={done >= total && !running}>
            Fill the rest
          </ActionButton>
        </SimButtons>
        <Legend>
          <Key colour={INK.accent}>
            <MathText>{'a contribution h^{a,b}(X)·h^{c,d}(Y) on its way to (a + c, b + d)'}</MathText>
          </Key>
          <Key colour={INK.hodge}>middle column of the product</Key>
        </Legend>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[340px] text-center font-mono text-xs tabular-nums">
            <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">
              <MathText>{`Betti numbers of ${productName}, two routes`}</MathText>
            </caption>
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-1 py-1 text-left font-sans font-normal">degree k</th>
                {bettiProduct.map((_, k) => (
                  <th key={k} className="px-1 py-1 font-normal">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-1 py-1 text-left font-sans text-muted-foreground">rows of the product diamond</td>
                {bettiProduct.map((b, k) => (
                  <td key={k} className="px-1 py-1 font-bold">
                    {b}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-1 py-1 text-left font-sans text-muted-foreground">
                  Σ b<sub>i</sub>(X)·b<sub>k−i</sub>(Y)
                </td>
                {bettiKunneth.map((b, k) => (
                  <td key={k} className="px-1 py-1 font-bold" style={{ color: b === bettiProduct[k] ? INK.harmonic : INK.coexact }}>
                    {b}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${num(chiX)} × ${num(chiY)} = ${num(chiX * chiY)}`} label="χ(X)·χ(Y)" />
          <DemoStat value={num(chiProduct)} label="χ(X × Y) from the product diamond" alarming={chiProduct !== chiX * chiY} />
          <DemoStat value={n >= 1 ? num(product[1][1]) : '—'} label="h^{1,1}(X × Y)" tone="amber" />
          <DemoStat value={bettiAgree ? 'agree' : 'differ'} label="Betti numbers, both routes" tone="emerald" alarming={!bettiAgree} />
        </div>
        {noether && (
          <DemoCallout tone={noether.fromDiamond === noether.fromFormula ? 'emerald' : 'rose'}>
            <strong>A product of two curves is a surface</strong>, so Noether’s formula applies: χ(𝒪) = {num(noether.fromDiamond)} from
            the top row, and with K² = 8(1 − g<sub>1</sub>)(1 − g<sub>2</sub>) = {num(productOfCurvesKSquared(X.curveGenus ?? 0, Y.curveGenus ?? 0))}{' '}
            and e = {num(noether.e)}, (K² + e)/12 = {num(noether.fromFormula)}.
          </DemoCallout>
        )}
        {bothElliptic && (
          <DemoCallout tone="amber">
            For E × E′ the middle entry is h<sup>1,1</sup> = {product[1][1]}: room for four independent Hodge classes in H<sup>2</sup>. Two
            are always there (E × point and point × E′); how many of the other two are present depends on the shapes τ and τ′. The
            lesson{' '}
            <Link href="/hodge-conjecture/the-lefschetz-theorem" className="text-primary underline underline-offset-2">
              The Case Lefschetz Proved
            </Link>{' '}
            counts them as you move the two lattices.
          </DemoCallout>
        )}
        <DemoNote>
          {`Play sends each pair of nonzero cells, one from X and one from Y, to its place in the product, where the products add up; Step adds one at a time. The cells of type (p, q) of X × Y collect exactly the pairs whose types add up to (p, q), which is why the Künneth formula respects the Hodge decomposition.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Chip({ at, text, strong = false }: { at: [number, number]; text: string; strong?: boolean }) {
  const r = text.length > 2 ? 12 : 9;
  return (
    <g style={{ pointerEvents: 'none' }}>
      <circle cx={at[0]} cy={at[1]} r={r} fill={strong ? INK.accent : INK.accentSoft} stroke={INK.accent} strokeWidth={1.5} />
      <text
        x={at[0]}
        y={at[1]}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={text.length > 2 ? 8 : 10}
        fontWeight={700}
        fill={strong ? INK.background : INK.text}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {text}
      </text>
    </g>
  );
}

function FactorPicker({
  title,
  kind,
  genus,
  onKind,
  onGenus,
}: {
  title: string;
  kind: FactorKind;
  genus: number;
  onKind: (k: FactorKind) => void;
  onGenus: (g: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-muted-foreground">Factor {title}</div>
      <OptionGroup options={KINDS} value={kind} onValueChange={onKind} aria-label={`Factor ${title}`} />
      {kind === 'curve' && (
        <LabeledSlider
          label={`Genus of ${title}`}
          value={genus}
          displayValue={genus === 0 ? '0 (ℙ¹)' : String(genus)}
          min={0}
          max={4}
          onValueChange={onGenus}
        />
      )}
    </div>
  );
}

function StepPanel({
  done,
  total,
  next,
  partial,
  X,
  Y,
  xValue,
  yValue,
}: {
  done: number;
  total: number;
  next: { a: number; b: number; c: number; d: number; p: number; q: number; value: number } | null;
  partial: number[][];
  X: string;
  Y: string;
  xValue: number;
  yValue: number;
}) {
  if (!next) {
    return (
      <DemoCallout tone="emerald">
        All {total} nonzero contributions are in: the product diamond is complete. Press Play to build it again, or hover over a cell of
        the product to see its sum.
      </DemoCallout>
    );
  }
  const after = partial[next.p][next.q] + next.value;
  return (
    <DemoCallout>
      <div className="text-xs text-muted-foreground">
        Contribution {done + 1} of {total}
      </div>
      <MathText>{`${hpq(next.a, next.b)}(${X}) · ${hpq(next.c, next.d)}(${Y}) = ${xValue} · ${yValue} = ${next.value}`}</MathText>
      <div className="mt-1">
        <MathText>{`goes to ${hpq(next.p, next.q)}, whose running sum becomes ${partial[next.p][next.q]} + ${next.value} = ${after}`}</MathText>
      </div>
    </DemoCallout>
  );
}

function CellSum({ cell, steps, value }: { cell: Cell; steps: ReturnType<typeof kunnethSteps>; value: number }) {
  const parts = steps.filter((s) => s.p === cell.p && s.q === cell.q);
  const sum = parts.length === 0 ? '0 (no pair of types adds up to this one)' : `${parts.map((s) => `${s.value}`).join(' + ')} = ${value}`;
  const pairs = parts.map((s) => `(${s.a},${s.b}) + (${s.c},${s.d})`).join(', ');
  return (
    <DemoCallout tone={cell.p === cell.q ? 'amber' : 'cyan'}>
      <MathText>{`${hpq(cell.p, cell.q)}(X × Y) = ${sum}`}</MathText>
      {parts.length > 0 && <div className="mt-1 text-xs text-muted-foreground">from the pairs of types {pairs}</div>}
    </DemoCallout>
  );
}
