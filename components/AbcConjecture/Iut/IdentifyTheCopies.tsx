'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ellStar, isOddPrime, thetaScaleFactor } from '@/lib/abc/iut';
import { INK } from '../shared/canvas';

/**
 * A cartoon of the Scholze–Stix hexagon (Project LANA interim report, §10.2). On the Θ side of the
 * Θ-link the theta values are q^(j²) for j = 1, …, ℓ*. If the copies of the real line on the two
 * sides are identified, going round the diagram one way scales a length by 1 and the other way by
 * (1/ℓ*)(1² + 2² + … + ℓ*²). It is a picture of one reading of the argument, not of IUT itself.
 */

const PRIMES = Array.from({ length: 98 }, (_, i) => i + 3).filter(isOddPrime);

type Reading = 'scholze-stix' | 'mochizuki' | 'lana';

const READINGS = [
  { value: 'scholze-stix' as const, label: 'Scholze–Stix' },
  { value: 'mochizuki' as const, label: 'Mochizuki' },
  { value: 'lana' as const, label: 'LANA (2026)' },
];

export function IdentifyTheCopies() {
  const [pIndex, setPIndex] = useState(3); // ℓ = 11
  const [reading, setReading] = useState<Reading>('scholze-stix');
  const ell = PRIMES[Math.max(1, Math.min(PRIMES.length - 1, pIndex))];
  const s = ellStar(ell);
  const factor = thetaScaleFactor(ell);

  // Bars: one per j, of length j² (scaled to fit), and their average.
  const W = 640;
  const barH = Math.max(3, Math.min(14, 150 / s));
  const maxLen = s * s;
  const scale = (W - 140) / maxLen;
  const H = 40 + s * (barH + 2) + 70;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <LabeledSlider
          label="the prime ℓ"
          value={pIndex}
          min={1}
          max={PRIMES.length - 1}
          step={1}
          displayValue={`ℓ = ${ell}, ℓ* = ${s}`}
          onValueChange={(v) => setPIndex(Math.round(v))}
        />
        <OptionGroup aria-label="Reading" options={READINGS} value={reading} onValueChange={setReading} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[480px]" role="img" aria-label="The theta values scaled by j squared, against a single q value">
            <rect x="0" y="0" width={W} height={H} rx="8" fill={INK.background} />
            <text x="12" y="22" fill={INK.text} fontSize="12">
              Θ side: one copy of q for each j, scaled by j²
            </text>
            {Array.from({ length: s }, (_, k) => k + 1).map((j) => (
              <g key={j}>
                <rect x={110} y={32 + (j - 1) * (barH + 2)} width={Math.max(1, j * j * scale)} height={barH} rx="2" fill={INK.c} opacity={0.35 + (0.6 * j) / s} />
                {(s <= 12 || j === 1 || j === s) && (
                  <text x={100} y={32 + (j - 1) * (barH + 2) + barH - 2} fill={INK.dim} fontSize="10" textAnchor="end">
                    j = {j}
                  </text>
                )}
              </g>
            ))}
            {/* The average of the j², and the single q. */}
            {(() => {
              const y = 40 + s * (barH + 2);
              return (
                <g>
                  <rect x={110} y={y} width={factor * scale} height={10} rx="2" fill={INK.rad} />
                  <text x={100} y={y + 9} fill={INK.rad} fontSize="10" textAnchor="end">
                    average
                  </text>
                  <rect x={110} y={y + 22} width={Math.max(2, scale)} height={10} rx="2" fill={INK.a} />
                  <text x={100} y={y + 31} fill={INK.a} fontSize="10" textAnchor="end">
                    q side
                  </text>
                  <text x={110 + factor * scale + 8} y={y + 9} fill={INK.rad} fontSize="11">
                    × {factor.toFixed(1)}
                  </text>
                  <text x={110 + Math.max(2, scale) + 8} y={y + 31} fill={INK.a} fontSize="11">
                    × 1
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>
        <div className="grid grid-cols-2 gap-3 self-start">
          <DemoStat value={s} label="ℓ* = (ℓ − 1)/2 copies" />
          <DemoStat value={`× ${factor.toFixed(2)}`} label="(1/ℓ*)(1² + … + ℓ*²)" tone="rose" />
          <DemoStat value={`≈ ℓ²/${(ell * ell / factor).toFixed(1)}`} label="growth with ℓ" />
          <DemoStat value="× 1" label="the q side" tone="blue" />
        </div>
      </div>
      <DemoControls>
        <ReadingCallout reading={reading} ell={ell} factor={factor} />
        <DemoNote>
          A cartoon, after the diagram in Scholze and Stix (2018, p. 10) as Project LANA’s interim report (July 2026, §10.2) translates it: one route around the
          diagram scales by (1/ℓ*)(1² + 2² + … + ℓ*²) = (ℓ* + 1)(2ℓ* + 1)/6, the other by 1. In the theory ℓ is a prime chosen for the elliptic curve, and the
          final inequality is only useful if its error terms grow more slowly than this.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ReadingCallout({ reading, ell, factor }: { reading: Reading; ell: number; factor: number }) {
  if (reading === 'scholze-stix') {
    return (
      <DemoCallout tone="blue">
        Scholze and Stix: the copies of the real line on the two sides of the Θ-link are all the same real line, so they may be identified. Then the two routes
        disagree by a factor of {factor.toFixed(1)} at ℓ = {ell}, growing like ℓ². Making the diagram commute costs that factor, and an inequality weakened by a
        factor of order ℓ² is too weak to give abc.
      </DemoCallout>
    );
  }
  if (reading === 'mochizuki') {
    return (
      <DemoCallout tone="amber">
        Mochizuki: the copies must be kept distinct, as the theory’s labels and Hodge theaters demand, and identifying them is a simplification that turns the
        theory into a different one. Corollary 3.12 does not compare the two sides of the Θ-link directly; it computes the log-volume of one object in two ways on the
        same side, and the indeterminacies are accounted for there. On this reading the factor {factor.toFixed(1)} never arises.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      Project LANA (July 2026): all agree this diagram does not commute, and repairing it would cost a factor too large for abc. LANA also finds that Mochizuki’s
      derivation does not pass through this diagram, but through a different compatibility between two constructions, which it calls (9-1) and cannot yet prove.
      LANA calls (9-1) not manifestly false, and leaves open whether the difficulty is a genuine gap or a lack of understanding on its side. So the open question has moved and narrowed, but is not settled.
    </DemoCallout>
  );
}
