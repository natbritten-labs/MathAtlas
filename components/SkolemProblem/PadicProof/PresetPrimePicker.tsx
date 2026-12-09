'use client';

import React from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';
import { exampleById } from '@/lib/skolem/data';
import { type UsablePrime, PROOF_PRESETS } from '@/lib/skolem/padic-proof';

/** Choose one of the p-adic presets and a prime that does not divide a_k (with its period). */
export function PresetPrimePicker({
  preset,
  onPreset,
  p,
  onPrime,
  primes,
}: {
  preset: string;
  onPreset: (id: string) => void;
  p: number;
  onPrime: (p: number) => void;
  primes: readonly UsablePrime[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Sequence</span>
        <OptionGroup
          aria-label="Sequence"
          options={PROOF_PRESETS.map((id) => ({ value: id, label: exampleById(id).label }))}
          value={preset}
          onValueChange={onPreset}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Prime p (period T)</span>
        <OptionGroup
          aria-label="Prime"
          options={primes.map((u) => ({ value: u.p, label: `${u.p} (${u.T})`, tone: 'teal' as const }))}
          value={p}
          onValueChange={onPrime}
        />
      </div>
    </div>
  );
}

/** The first usable prime if the current one is not usable for this sequence. */
export function keepPrime(p: number, primes: readonly UsablePrime[]): number {
  return primes.some((u) => u.p === p) ? p : (primes[0]?.p ?? 3);
}
