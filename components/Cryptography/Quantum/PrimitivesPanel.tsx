'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { PRIMITIVES, type QuantumFate } from '@/lib/crypto/quantum-threat';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark } from './shared';

/**
 * A grid of today's primitives: classical security in bits, and what is left against a large quantum
 * computer, as a pair of bars. Choosing a row shows the attack and the reason; switching on the
 * quantum attacker animates the bars from their classical length to their quantum one.
 */

const FATE: Record<QuantumFate, { colour: string; word: string }> = {
  broken: { colour: INK.attack, word: 'broken by Shor' },
  halved: { colour: INK.key, word: 'halved by Grover' },
  holds: { colour: INK.lattice, word: 'holds' },
};

const MAX_BITS = 256;

export function PrimitivesPanel() {
  const [selected, setSelected] = useState(3);
  const [quantum, setQuantum] = useState(true);
  const p = PRIMITIVES[selected];
  const fate = FATE[p.fate];
  return (
    <>
      <Dark>
        <div className="grid gap-1.5">
          {PRIMITIVES.map((row, i) => {
            const f = FATE[row.fate];
            const bits = quantum ? row.quantumBits : row.classicalBits;
            const active = i === selected;
            return (
              <button
                key={row.name}
                type="button"
                onClick={() => setSelected(i)}
                aria-pressed={active}
                className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors sm:grid-cols-[9rem_8rem_1fr_4rem]"
                style={{ borderColor: active ? INK.accent : 'rgba(148, 163, 184, 0.2)', background: active ? 'rgba(52, 211, 153, 0.08)' : undefined }}
              >
                <span className="font-semibold text-slate-200">{row.name}</span>
                <span className="hidden text-slate-400 sm:inline">{row.kind}</span>
                <span className="relative h-3 overflow-hidden rounded-sm" style={{ background: INK.bitOff }}>
                  {/* The classical level, faint, behind the quantum one. */}
                  <span
                    className="absolute inset-y-0 left-0 rounded-sm"
                    style={{ width: `${(row.classicalBits / MAX_BITS) * 100}%`, background: 'rgba(203, 213, 225, 0.18)' }}
                  />
                  <span
                    className="absolute inset-y-0 left-0 rounded-sm transition-[width] duration-700 ease-out"
                    style={{ width: `${(bits / MAX_BITS) * 100}%`, background: quantum ? f.colour : INK.measured }}
                  />
                </span>
                <span className="text-right font-mono tabular-nums" style={{ color: quantum ? f.colour : INK.measured }}>
                  {quantum && row.fate === 'broken' ? 'none' : bits}
                </span>
              </button>
            );
          })}
        </div>
        <Legend>
          <Key colour={INK.measured}>bits of security against classical computers</Key>
          <Key colour={INK.attack}>broken outright (Shor)</Key>
          <Key colour={INK.key}>halved (Grover)</Key>
          <Key colour={INK.lattice}>no quantum attack beyond generic search</Key>
        </Legend>
      </Dark>
      <DemoControls>
        <ToggleButton pressed={quantum} onPressedChange={setQuantum} tone="fuchsia">
          {quantum ? 'Quantum attacker: on' : 'Quantum attacker: off'}
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={p.name} label={p.kind} />
          <DemoStat value={`${p.classicalBits} bits`} label="security now (classical)" />
          <DemoStat value={p.fate === 'broken' ? 'none' : `${p.quantumBits} bits`} label="against a large quantum computer" tone={p.fate === 'broken' ? 'rose' : p.fate === 'halved' ? 'amber' : 'teal'} />
          <DemoStat value={p.attack} label={fate.word} />
        </div>
        <DemoCallout tone={p.fate === 'broken' ? 'rose' : p.fate === 'halved' ? 'amber' : 'teal'}>{p.note}</DemoCallout>
        <DemoNote>
          Classical levels are NIST’s security strengths: RSA-2048 and 2048-bit Diffie–Hellman rate 112 bits, 256-bit curves 128. For hashes the bar is collision
          resistance. For ML-KEM, ML-DSA and SLH-DSA the quantum bar is the Grover cost of the AES key search their NIST category is pegged to. “Halved” counts
          Grover steps; it ignores how slow and serial those steps are (next tab).
        </DemoNote>
      </DemoControls>
    </>
  );
}
