'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  type Knowledge,
  type QuadSurd,
  type Status,
  classifyPair,
  constructiveWitness,
  familyWitnesses,
  frac,
  surd,
  surdText,
} from '@/lib/proofs/irrationalPowers';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '../shared/palette';

/**
 * Are there irrational a and b with aᵇ rational? Three ways in. Jarden’s two cases, which prove
 * “yes” without saying which case holds; a family a = 2^(p + q√2), b = r + s√2 where the exponent
 * arithmetic is exact and each number is classified with or without the transcendence theorems;
 * and the constructive witness √2^(log₂ m²) = m, certified by an odd factor of m.
 */

type Mode = 'cases' | 'family' | 'constructive';

const STATUS_COLOUR: Record<Status, string> = { rational: INK.holds, irrational: INK.fails, 'not known': INK.muted };
const half = (k: number) => frac(k, 2);
const halfText = (k: number) => (k % 2 === 0 ? String(k / 2) : `${k < 0 ? '−' : ''}${Math.abs(k)}/2`);
const pow2 = (e: QuadSurd) => `2^(${surdText(e)})`;

function Box({ x, label, value, status }: { x: number; label: string; value: string; status: Status }) {
  return (
    <g>
      <rect x={x} y={44} width={116} height={70} rx={8} fill={INK.panel} stroke={STATUS_COLOUR[status]} strokeWidth={2} />
      <text x={x + 58} y={64} fontSize={11} fill={INK.dim} textAnchor="middle">
        {label}
      </text>
      <text x={x + 58} y={84} fontSize={value.length > 16 ? 9 : 11} fill={INK.text} textAnchor="middle" fontFamily="monospace">
        <SvgMathText>{value}</SvgMathText>
      </text>
      <text x={x + 58} y={104} fontSize={11} fill={STATUS_COLOUR[status]} textAnchor="middle" fontWeight={600}>
        {status}
      </text>
    </g>
  );
}

export function IrrationalPowers() {
  const [mode, setMode] = useState<Mode>('cases');
  const [knowledge, setKnowledge] = useState<Knowledge>('elementary');
  const [followed, setFollowed] = useState<1 | 2 | null>(null);
  // Slider values are numerators over 2.
  const [p, setP] = useState(0);
  const [q, setQ] = useState(1);
  const [r, setR] = useState(0);
  const [s, setS] = useState(2);
  const [m, setM] = useState(3);
  const [listed, setListed] = useState(false);

  const alpha = surd(half(p), half(q));
  const b = surd(half(r), half(s));
  const pair = classifyPair(alpha, b, knowledge);
  const witnesses = useMemo(() => (listed ? familyWitnesses(2, knowledge) : []), [listed, knowledge]);

  // Jarden’s cases: x = √2^√2 = 2^(√2/2).
  const x = classifyPair(surd(half(1), frac(0)), surd(frac(0), frac(1)), knowledge);
  const xKnown = x.power.status !== 'not known';
  const cw = constructiveWitness(m);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        {mode === 'cases' ? (
          <svg viewBox="0 0 400 200" width="100%" role="img" aria-label="Jarden’s proof as two cases, depending on whether the square root of 2 to the power root 2 is rational.">
            <rect x={110} y={10} width={180} height={34} rx={8} fill={INK.panel} stroke={INK.object} strokeWidth={2} />
            <text x={200} y={25} fontSize={11} fill={INK.text} textAnchor="middle">
              <SvgMathText>x = √2^√2 ≈ 1.6325</SvgMathText>
            </text>
            <text x={200} y={38} fontSize={10} fill={xKnown ? INK.fails : INK.muted} textAnchor="middle">
              {xKnown ? 'irrational (transcendental)' : 'rational or irrational?'}
            </text>
            {[1, 2].map((c) => {
              const cx = c === 1 ? 100 : 300;
              const live = !xKnown || c === 2;
              const stroke = followed === c ? INK.highlight : live ? INK.step : INK.muted;
              return (
                <g key={c} opacity={live ? 1 : 0.45}>
                  <line x1={200} y1={44} x2={cx} y2={78} stroke={stroke} strokeWidth={2} />
                  <text x={(200 + cx) / 2 + (c === 1 ? -36 : 36)} y={62} fontSize={10} fill={INK.dim} textAnchor="middle">
                    {c === 1 ? 'if x is rational' : 'if x is irrational'}
                  </text>
                  <rect x={cx - 90} y={78} width={180} height={102} rx={8} fill={INK.panel} stroke={stroke} strokeWidth={followed === c ? 2.5 : 1.5} />
                  <text x={cx} y={98} fontSize={11} fill={INK.text} textAnchor="middle">
                    {c === 1 ? 'a = √2, b = √2' : 'a = x, b = √2'}
                  </text>
                  <text x={cx} y={118} fontSize={11} fill={INK.text} textAnchor="middle" fontFamily="monospace">
                    <SvgMathText>{c === 1 ? 'aᵇ = x' : 'aᵇ = √2^(√2·√2)'}</SvgMathText>
                  </text>
                  <text x={cx} y={136} fontSize={11} fill={INK.text} textAnchor="middle" fontFamily="monospace">
                    {c === 1 ? 'rational in this case' : '= √2² = 2'}
                  </text>
                  <text x={cx} y={162} fontSize={11} fill={live ? INK.holds : INK.fails} textAnchor="middle" fontWeight={600}>
                    {live ? 'a witness, if this case holds' : 'this case does not hold'}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : mode === 'family' ? (
          <svg viewBox="0 0 400 130" width="100%" role="img" aria-label="The numbers a, b and a to the b, each marked rational, irrational or not known.">
            <text x={8} y={20} fontSize={10} fill={INK.dim}>
              emerald: rational · rose: irrational · grey: not known
            </text>
            <Box x={8} label="a" value={pow2(alpha)} status={pair.a.status} />
            <Box x={142} label="b" value={surdText(b)} status={pair.b.status} />
            <Box x={276} label="aᵇ" value={pow2(pair.exponent)} status={pair.power.status} />
          </svg>
        ) : (
          <svg viewBox="0 0 400 130" width="100%" role="img" aria-label={`The square root of 2 to the power log base 2 of ${cw.m} squared equals ${cw.m}.`}>
            <text x={8} y={20} fontSize={10} fill={INK.dim}>
              a constructive witness: nothing is left undecided
            </text>
            <Box x={8} label="a" value="√2" status="irrational" />
            <Box x={142} label="b" value={`log₂ ${cw.m * cw.m}`} status={cw.bIrrational ? 'irrational' : 'rational'} />
            <Box x={276} label="aᵇ" value={String(cw.m)} status="rational" />
          </svg>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Approach"
          options={[
            { value: 'cases', label: 'Jarden’s two cases' },
            { value: 'family', label: 'A family you can decide' },
            { value: 'constructive', label: 'A constructive witness' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode !== 'constructive' && (
          <OptionGroup
            aria-label="What may be used"
            options={[
              { value: 'elementary', label: 'Elementary facts only' },
              { value: 'transcendence', label: 'With Kuzmin and Gelfond–Schneider' },
            ]}
            value={knowledge}
            onValueChange={setKnowledge}
          />
        )}
        {mode === 'cases' && (
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => setFollowed(1)}>Follow case 1</ActionButton>
            <ActionButton onClick={() => setFollowed(2)}>Follow case 2</ActionButton>
          </div>
        )}
        {mode === 'family' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledSlider label="p in a = 2^(p + q√2)" min={-4} max={4} value={p} displayValue={halfText(p)} onValueChange={setP} />
              <LabeledSlider label="q in a = 2^(p + q√2)" min={-4} max={4} value={q} displayValue={halfText(q)} onValueChange={setQ} />
              <LabeledSlider label="r in b = r + s√2" min={-4} max={4} value={r} displayValue={halfText(r)} onValueChange={setR} />
              <LabeledSlider label="s in b = r + s√2" min={-4} max={4} value={s} displayValue={halfText(s)} onValueChange={setS} />
            </div>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setListed(true)}>List every witness in the family</ActionButton>
            </div>
          </>
        )}
        {mode === 'constructive' && <LabeledSlider label="m, the value of aᵇ" min={2} max={64} value={m} onValueChange={setM} />}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {mode === 'cases' && (
            <>
              <DemoStat value={xKnown ? 'case 2' : 'unknown'} label="Which case holds" />
              <DemoStat value="2" label="(√2^√2)^√2, exactly" />
            </>
          )}
          {mode === 'family' && (
            <>
              <DemoStat value={pow2(pair.exponent)} label="aᵇ = 2^(exponents multiplied)" />
              <DemoStat value={listed ? witnesses.length : '—'} label="Certified witnesses with p, q, r, s in [−2, 2]" />
            </>
          )}
          {mode === 'constructive' && (
            <>
              <DemoStat value={`2 log₂ ${cw.m}`} label="b = log₂ m²" />
              <DemoStat value={cw.bIrrational ? cw.oddFactor : '—'} label="Odd factor of m (the certificate)" />
            </>
          )}
        </div>
        {mode === 'family' && listed && (
          <p className="font-mono text-xs [overflow-wrap:anywhere]">
            {witnesses.length
              ? witnesses
                  .slice(0, 8)
                  .map((w) => `a = ${pow2(w.alpha)}, b = ${surdText(w.b)}, aᵇ = 2^${surdText(w.exponent)}`)
                  .join('; ') + (witnesses.length > 8 ? `; and ${witnesses.length - 8} more` : '')
              : 'none certified'}
          </p>
        )}
        <DemoCallout tone={mode === 'family' ? (pair.witness ? 'emerald' : undefined) : mode === 'constructive' ? (cw.bIrrational ? 'emerald' : 'amber') : undefined}>
          {mode === 'cases' ? (
            followed === null ? (
              <>
                Either x = √2^√2 is rational or it is not. Each case hands over irrational a and b with aᵇ rational, so the statement is proved, but the proof never says which case
                holds. Follow each case.
              </>
            ) : followed === 1 ? (
              xKnown ? (
                <>Case 1 assumes x is rational. With Gelfond–Schneider we know x is transcendental, so this case never happens; the proof did not need to know that.</>
              ) : (
                <>Case 1: if x is rational, then a = b = √2 already works, because √2 is irrational. No elementary argument is known that decides whether this case is the real one.</>
              )
            ) : (
              <>
                Case 2: if x is irrational, take a = x and b = √2. Then a<sup>b</sup> = √2<sup>√2·√2</sup> = √2² = 2.{' '}
                {xKnown ? (
                  <>This is the case that holds: x is transcendental, so the witness is a = √2^√2, b = √2.</>
                ) : (
                  <>No elementary argument is known to show that x is irrational, so we cannot point to this pair either. Switch on the transcendence theorems to settle it.</>
                )}
              </>
            )
          ) : mode === 'family' ? (
            pair.witness ? (
              <>
                A witness: a and b are both irrational and aᵇ = {pow2(pair.exponent)} is rational. Certifying that a is irrational needed {pair.a.reason}.
              </>
            ) : knowledge === 'elementary' && (pair.a.status === 'not known' || pair.power.status === 'not known') ? (
              <>
                With elementary facts only, {pair.a.status === 'not known' ? 'a' : 'aᵇ'} is “not known”: it is 2 to an irrational power. In this whole family no witness can be
                certified elementarily, though Jarden’s argument still proves one exists.
              </>
            ) : pair.a.status === 'rational' ? (
              <>a = {pow2(alpha)} is rational ({pair.a.reason}). A witness needs an irrational a.</>
            ) : pair.b.status === 'rational' ? (
              <>b = {surdText(b)} is rational. A witness needs an irrational b: make s nonzero.</>
            ) : (
              <>
                aᵇ = {pow2(pair.exponent)} is irrational ({pair.power.reason}). Look for p, q, r, s making the exponent a whole number: try q = 1/2, s = 1.
              </>
            )
          ) : cw.bIrrational ? (
            <>
              √2<sup>log₂ {cw.m * cw.m}</sup> = 2<sup>log₂ {cw.m}</sup> = {cw.m}. And log₂ {cw.m * cw.m} is irrational: if it were u/v, then 2<sup>u</sup> = {cw.m}<sup>2v</sup>, but {cw.oddFactor} divides the right side
              and not the left. Both numbers are named and both facts are checked: a constructive proof.
            </>
          ) : (
            <>
              {cw.m} is a power of 2, so log₂ {cw.m * cw.m} = {cw.exponentIfRational} is rational and this pair is not a witness. Any m with an odd factor works.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Exponents are multiplied exactly in the numbers p + q√2. A power 2<sup>x + y√2</sup> with y ≠ 0 is transcendental by Kuzmin (1930) and Gelfond–Schneider (1934); without those
          theorems its rationality is marked “not known”. The decimal 1.6325 is √2<sup>√2</sup> to four places.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
