'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { FAMILY_BASES, familyMember, MAX_K, type FamilyBase } from '@/lib/abc/construction';
import { INK } from '../shared/canvas';
import { useFamilyTree } from './useFamilyTree';

/**
 * The triple 1 + (x^(2^k) − 1) = x^(2^k). Double the exponent with the slider: b gains one more
 * factor of 2 each time, so rad(abc) stays below c for ever, by a margin that grows.
 */

function sci(lnValue: number): React.ReactNode {
  const l = lnValue / Math.LN10;
  if (l < 12) return grouped(Math.round(Math.exp(lnValue)));
  const e = Math.floor(l);
  return (
    <>
      {Math.pow(10, l - e).toFixed(2)} × 10<sup>{e}</sup>
    </>
  );
}

export function DoubleTheExponent() {
  const [x, setX] = useState<FamilyBase>(3);
  const [k, setK] = useState(4);
  const m = familyMember(x, k);
  const { result, pending } = useFamilyTree(x, k);
  const exactC = k <= 4 ? BigInt(x) ** BigInt(2 ** k) : null;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Base" options={FAMILY_BASES.map((b) => ({ value: b, label: `base ${b}` }))} value={x} onValueChange={setX} />
        <LabeledSlider label="k, so the exponent is 2^k" min={1} max={MAX_K} value={k} displayValue={`2^${k} = ${grouped(2 ** k)}`} onValueChange={(v) => setK(Math.round(v))} />
      </DemoControls>
      <div className="space-y-4 p-4">
        <div className="space-y-1 font-mono text-sm">
          <div>
            <span style={{ color: INK.a }}>1</span> + <span style={{ color: INK.b }}>({x}<sup>{2 ** k}</sup> − 1)</span> ={' '}
            <span style={{ color: INK.c }}>
              {x}
              <sup>{2 ** k}</sup>
            </span>
          </div>
          {exactC !== null && (
            <div className="break-all text-xs text-muted-foreground">
              1 + {grouped(exactC - BigInt(1))} = {grouped(exactC)}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(m.digitsC)} label="digits of c" tone="violet" />
          <DemoStat value={`2^${m.v2}`} label={`divides b exactly (v₂(b) = ${m.v2})`} />
          <DemoStat value={m.qualityLowerBound.toFixed(6)} label={`quality at least (from rad ≤ ${x}·2·b/2^${m.v2})`} tone="emerald" />
          <DemoStat
            value={result.exact ? result.quality.toFixed(6) : `≥ ${result.quality.toFixed(6)}`}
            label={result.exact ? 'exact quality (b fully factored)' : 'quality from the factors found'}
          />
        </div>
        <div className="space-y-2 text-xs">
          <Bar label="c" colour={INK.c} fraction={1} text={sci(m.lnC)} />
          <Bar label="rad(abc) ≤" colour={INK.rad} fraction={m.lnRadBound / m.lnC} text={sci(m.lnRadBound)} />
          <p className="text-[11px] text-muted-foreground">Logarithmic bars: rad(abc) falls short of c by a factor of at least 2<sup>{m.v2 - 1}</sup>/{x}.</p>
        </div>
      </div>
      <DemoControls>
        <FamilyCallout x={x} k={k} exact={result.exact} quality={result.quality} pending={pending} v2={m.v2} />
        <DemoNote>
          b = (x − 1)(x + 1)(x² + 1)(x⁴ + 1)···(x<sup>2<sup>k−1</sup></sup> + 1), and each factor after x + 1 is even but not divisible by 4. That gives the power of 2
          exactly. The exact radical needs every factor split into primes, which stops being feasible around k = 7: beyond that the quality shown is a
          lower bound.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Bar({ label, colour, fraction, text }: { label: string; colour: string; fraction: number; text: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
      <div className="h-3 flex-1 rounded bg-muted">
        <div className="h-3 rounded" style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, backgroundColor: colour }} />
      </div>
      <span className="w-32 shrink-0 text-right font-mono">{text}</span>
    </div>
  );
}

function FamilyCallout({ x, k, exact, quality, pending, v2 }: { x: number; k: number; exact: boolean; quality: number; pending: number | null; v2: number }) {
  if (pending !== null) {
    return <DemoCallout>{`Factoring ${x}^(2^${pending}) + 1…`} the quality shown meanwhile counts the unfactored part at full size, so it can only go up.</DemoCallout>;
  }
  if (x === 3 && k === 1) {
    return (
      <DemoCallout tone="emerald">
        k = 1 is 1 + 8 = 9: rad(1·8·9) = 6 &lt; 9, quality {quality.toFixed(4)}. Each step of the slider squares c, and the power of 2 in b goes up by one.
      </DemoCallout>
    );
  }
  if (exact && quality <= 1) {
    return (
      <DemoCallout>
        {`k = ${k} for base ${x}: 1 + ${grouped(x ** (2 ** k) - 1)} = ${grouped(x ** (2 ** k))}, and rad(abc) is larger than c, so this one is not a hit. Only 2^${v2} divides b, which is not yet enough to beat the factor ${x}; from the next k on, the powers of 2 in b win every time.`}
      </DemoCallout>
    );
  }
  const guaranteed = 2 ** (v2 - 1) > x;
  return (
    <DemoCallout tone="emerald">
      {guaranteed
        ? `A hit: 2^${v2} divides b, so rad(abc) is at most ${x}·2·b/2^${v2}, smaller than c by a factor ${grouped(2 ** (v2 - 1))}/${x} or more.`
        : `A hit, though the power 2^${v2} in b does not guarantee it on its own: the rest of b happens to have small primes too.`}
      {exact ? ` b factors completely here, and the exact quality is ${quality.toFixed(6)}.` : ` b has factors too big to split here; the quality is at least ${quality.toFixed(6)}.`}{' '}
      Infinitely many hits, then, but the guaranteed quality creeps down towards 1 as c grows much faster than the saving.
    </DemoCallout>
  );
}
