'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { belowOmegaOmega, degree, layout, ordinalText, picOf, plusPic, timesPic, type Pic } from '@/lib/set-theory/well-orders';
import { add, equals, isSuccessor, isZero, mul, nat, OMEGA, omegaPow, ONE_ORD, ZERO_ORD, type Ordinal } from '@/lib/set-theory/ordinals';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawRuler } from './drawRuler';

/**
 * Demo 2, first tab: ordinal arithmetic as arrangement. α and β are built with buttons (each button
 * adds a term on the right, so "1 then +ω" already shows 1 + ω = ω). α + β is α's picture followed by
 * β's; α·β is β's picture with every point replaced by a copy of α. Each result is computed by
 * `ordinals.ts` and its picture is drawn from `plusPic` / `timesPic`, whose order types are tested to
 * agree. α's points are sky, β's amber; brackets mark the copies in a product.
 */

const ROW = 56;
const MARGIN = 18;
const MAX_DEGREE = 3;
const MAX_COEFF = 6;

const W2 = omegaPow(nat(2));
const W3 = omegaPow(nat(3));

const PRESETS: { name: string; a: Ordinal; b: Ordinal }[] = [
  { name: '1 and ω', a: ONE_ORD, b: OMEGA },
  { name: '2 and ω', a: nat(2), b: OMEGA },
  { name: 'ω and ω + 1', a: OMEGA, b: add(OMEGA, ONE_ORD) },
  { name: 'ω and ω^2', a: OMEGA, b: W2 },
  { name: 'ω + 1 and 2', a: add(OMEGA, ONE_ORD), b: nat(2) },
];

function allowed(x: Ordinal): boolean {
  return belowOmegaOmega(x) && (degree(x) ?? Infinity) <= MAX_DEGREE && x.every((t) => t.coeff <= MAX_COEFF);
}

function Builder({ name, value, onChange, colour }: { name: string; value: Ordinal; onChange: (x: Ordinal) => void; colour: string }) {
  const moves: { text: string; aria: string; f: (x: Ordinal) => Ordinal }[] = [
    { text: '+ 1', aria: 'add 1 on the right', f: (x) => add(x, ONE_ORD) },
    { text: '+ ω', aria: 'add omega on the right', f: (x) => add(x, OMEGA) },
    { text: '+ ω^2', aria: 'add omega squared on the right', f: (x) => add(x, W2) },
    { text: '+ ω^3', aria: 'add omega cubed on the right', f: (x) => add(x, W3) },
    { text: '· 2', aria: 'multiply by 2 on the right', f: (x) => mul(x, nat(2)) },
    { text: '· ω', aria: 'multiply by omega on the right', f: (x) => mul(x, OMEGA) },
  ];
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline gap-2 text-sm">
        <span className="font-semibold" style={{ color: colour }}>
          {name} =
        </span>
        <span className="font-mono text-base">
          <MathText>{ordinalText(value)}</MathText>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Build ${name}`}>
        {moves.map((m) => {
          const next = m.f(value);
          const ok = allowed(next);
          return (
            <ActionButton
              key={m.text}
              onClick={() => onChange(next)}
              disabled={!ok}
              aria-label={`${name}: ${m.aria}`}
              title={ok ? undefined : 'Kept below ω⁴ with small coefficients so the pictures stay readable'}
            >
              <MathText>{m.text}</MathText>
            </ActionButton>
          );
        })}
        <ActionButton onClick={() => onChange(ZERO_ORD)} aria-label={`${name}: set to 0`}>
          0
        </ActionButton>
      </div>
    </div>
  );
}

interface Row {
  title: string;
  value: Ordinal;
  pic: Pic;
  bracket?: string;
}

export function ArithmeticPanel() {
  const [a, setA] = useState<Ordinal>(ONE_ORD);
  const [b, setB] = useState<Ordinal>(OMEGA);

  const rows = useMemo<Row[]>(() => {
    const pa = picOf(a, 1)!;
    const pb = picOf(b, 2)!;
    return [
      { title: 'α', value: a, pic: pa },
      { title: 'β', value: b, pic: pb },
      { title: 'α + β', value: add(a, b), pic: plusPic(pa, pb) },
      { title: 'β + α', value: add(b, a), pic: plusPic(pb, pa) },
      { title: 'α·β', value: mul(a, b), pic: timesPic(pa, pb), bracket: INK.b },
      { title: 'β·α', value: mul(b, a), pic: timesPic(pb, pa), bracket: INK.a },
    ];
  }, [a, b]);

  const ref = useCanvas(
    (ctx, width) => {
      const x0 = MARGIN;
      const x1 = width - MARGIN;
      rows.forEach((row, i) => {
        const top = i * ROW + (i >= 2 ? 10 : 0);
        const y = top + ROW - 14;
        if (i === 2) {
          ctx.strokeStyle = INK.grid;
          ctx.beginPath();
          ctx.moveTo(x0, top - 4);
          ctx.lineTo(x1, top - 4);
          ctx.stroke();
        }
        const ending = isZero(row.value) ? 'empty' : isSuccessor(row.value) ? 'has a last point' : 'no last point';
        label(ctx, `${row.title} = ${ordinalText(row.value, 4)}`, x0, top + 12, INK.text, 'left');
        label(ctx, ending, x1, top + 12, isSuccessor(row.value) ? INK.good : INK.muted, 'right');
        if (isZero(row.value)) {
          label(ctx, 'nothing to draw: 0 has no points', x0, y - 6, INK.muted, 'left');
          return;
        }
        const lay = layout(row.pic, x0, x1, 1);
        drawRuler(ctx, lay, x0, x1, {
          y,
          height: 22,
          colour: (t) => (t.tone === 1 ? INK.a : t.tone === 2 ? INK.b : INK.ordinal),
          bracketColour: row.bracket,
        });
      });
    },
    [rows],
  );

  const sum1 = rows[2].value;
  const sum2 = rows[3].value;
  const prod1 = rows[4].value;
  const prod2 = rows[5].value;
  const A = ordinalText(a);
  const B = ordinalText(b);

  return (
    <>
      <div className="space-y-3 border-b p-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Builder name="α" value={a} onChange={setA} colour={INK.a} />
          <Builder name="β" value={b} onChange={setB} colour={INK.b} />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Presets for α and β">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.name}
              onClick={() => {
                setA(p.a);
                setB(p.b);
              }}
            >
              <MathText>{p.name}</MathText>
            </ActionButton>
          ))}
        </div>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full"
          style={{ height: rows.length * ROW + 14 }}
          role="img"
          aria-label={`α = ${A} and β = ${B} drawn as arrangements of points, with α + β = ${ordinalText(sum1)}, β + α = ${ordinalText(sum2)}, α·β = ${ordinalText(prod1)} and β·α = ${ordinalText(prod2)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={<MathText>{ordinalText(sum1, 3)}</MathText>} label="α + β" />
          <DemoStat value={<MathText>{ordinalText(sum2, 3)}</MathText>} label="β + α" />
          <DemoStat value={<MathText>{ordinalText(prod1, 3)}</MathText>} label="α·β (β copies of α)" />
          <DemoStat value={<MathText>{ordinalText(prod2, 3)}</MathText>} label="β·α (α copies of β)" />
        </div>
        <DemoCallout tone={equals(sum1, sum2) && equals(prod1, prod2) ? 'emerald' : 'rose'}>
          {`${equals(sum1, sum2) ? `Here α + β = β + α = ${ordinalText(sum1)}.` : `α + β = ${ordinalText(sum1)} but β + α = ${ordinalText(sum2)}: order matters.`} ${
            equals(prod1, prod2) ? `And α·β = β·α = ${ordinalText(prod1)}.` : `α·β = ${ordinalText(prod1)} but β·α = ${ordinalText(prod2)}.`
          }${
            equals(add(a, b), b) && !isZero(a) && !equals(a, b)
              ? ` Putting α in front of β changes nothing: β’s infinite run swallows α, since you cannot tell where the join was.`
              : ''
          }`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.a}>points of α</Key>
          <Key colour={INK.b}>points of β</Key>
          <Key colour={INK.good}>a result with a last point (a successor)</Key>
        </Legend>
        <DemoNote>
          A sum is one arrangement followed by the other. A product α·β takes β’s arrangement and puts a whole copy of α at each of its points; the brackets under
          the line mark the copies. Two arrangements are the same ordinal when one can be matched point by point to the other, keeping the order. Each button adds a
          term on the right or multiplies on the right, and the builders stop below ω⁴ so the pictures stay readable.
        </DemoNote>
      </DemoControls>
    </>
  );
}
