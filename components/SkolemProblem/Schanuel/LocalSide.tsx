'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { LOCAL_EXAMPLES, type ModulusTrial, residuesMod, tryModulus } from '@/lib/skolem/certificate';
import { INK } from '../shared/canvas';
import { formatRecurrence } from '../shared/format';

/**
 * The local side of the Skolem conjecture: for a sequence with no zeros, look for a modulus m (coprime
 * to a_k) such that u(n) mod m is never 0. One period of residues then proves there is no zero for
 * any integer n.
 */

const MAX_CELLS = 240;

const VERDICT_INK: Record<ModulusTrial['verdict'], string> = {
  witness: INK.proved,
  zero: INK.zero,
  'not-coprime': 'rgba(148, 163, 184, 0.18)',
  'too-long': INK.open,
};

export function LocalSide() {
  const [id, setId] = useState('lucas');
  const [upTo, setUpTo] = useState(60);
  const [chosen, setChosen] = useState<number | null>(null);
  const ex = LOCAL_EXAMPLES.find((e) => e.id === id) ?? LOCAL_EXAMPLES[0];
  const rec = ex.rec;
  // Try every modulus up to the limit (not stopping at the first witness), for the grid.
  const trials = useMemo(() => {
    const all: ModulusTrial[] = [];
    let witness: ModulusTrial | null = null;
    for (let m = 2; m <= upTo; m++) {
      const r = tryModulus(rec, m);
      all.push(r);
      if (!witness && r.verdict === 'witness') witness = r;
    }
    return { all, witness };
  }, [rec, upTo]);
  const shownM = chosen !== null && chosen <= upTo ? chosen : (trials.witness?.m ?? trials.all.find((t) => t.verdict === 'zero')?.m ?? 2);
  const shown = trials.all.find((t) => t.m === shownM);
  const period = shown?.period ?? null;
  const cells = useMemo(() => (period ? residuesMod(rec, shownM, Math.min(period, MAX_CELLS)) : []), [rec, shownM, period]);
  const witnesses = trials.all.filter((t) => t.verdict === 'witness').length;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-mono text-sm text-foreground">{ex.formula}</span>
          <span className="font-mono text-xs text-muted-foreground">{formatRecurrence(rec.coeffs)}</span>
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">Moduli m = 2 to {upTo} (tap one to see its residues)</div>
          <div className="flex flex-wrap gap-1">
            {trials.all.map((t) => (
              <button
                key={t.m}
                type="button"
                onClick={() => setChosen(t.m)}
                aria-pressed={t.m === shownM}
                title={`m = ${t.m}: ${verdictText(t)}`}
                className={`h-7 min-w-[1.75rem] rounded px-1 font-mono text-[11px] ${t.m === shownM ? 'ring-2 ring-foreground' : ''} ${t.verdict === 'not-coprime' ? 'text-muted-foreground' : 'text-slate-950'}`}
                style={{ backgroundColor: VERDICT_INK[t.verdict] }}
              >
                {t.m}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            u(n) mod {shownM}
            {period ? `, one full period of ${period.toLocaleString('en-US')}${period > MAX_CELLS ? ` (first ${MAX_CELLS} shown)` : ''}` : ''}
          </div>
          {shown?.verdict === 'not-coprime' ? (
            <p className="text-xs text-muted-foreground">
              {shownM} shares a factor with a<sub>k</sub> = {String(rec.coeffs[rec.coeffs.length - 1]).replace('-', '−')}, so the recurrence cannot be run backwards mod {shownM}
              and the residues need not cover the negative indices. Such moduli are not allowed.
            </p>
          ) : (
            <div className="flex flex-wrap gap-0.5" role="img" aria-label={`Residues of u(n) modulo ${shownM}, zeros in rose`}>
              {cells.map((r, n) => (
                <span
                  key={n}
                  className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-sm font-mono text-[10px]"
                  style={{
                    backgroundColor: r === 0 ? INK.zero : `rgba(251, 191, 36, ${0.18 + 0.55 * (r / Math.max(1, shownM - 1))})`,
                    color: r === 0 ? '#0a0a1a' : 'rgba(226, 232, 240, 0.95)',
                  }}
                >
                  {r}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={trials.witness ? trials.witness.m : 'none'} label={`smallest witness up to ${upTo}`} tone={trials.witness ? 'emerald' : 'violet'} />
          <DemoStat value={witnesses} label="witnessing moduli" tone="emerald" />
          <DemoStat value={trials.all.filter((t) => t.verdict === 'zero').length} label="moduli that see a 0" tone="rose" />
          <DemoStat value={period ?? '–'} label={`period mod ${shownM}`} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Sequence"
          options={LOCAL_EXAMPLES.map((e) => ({ value: e.id, label: e.label }))}
          value={id}
          onValueChange={(v) => {
            setId(v);
            setChosen(null);
          }}
        />
        <LabeledSlider label="moduli up to" min={10} max={120} value={upTo} onValueChange={(v) => setUpTo(Math.round(v))} />
        <Legend>
          <Key colour={INK.proved}>witness: never 0 mod m</Key>
          <Key colour={INK.zero}>0 appears mod m</Key>
          <Key colour="rgba(148, 163, 184, 0.45)"><span>m shares a factor with a<sub>k</sub></span></Key>
          <Key colour={INK.open}>period too long to check</Key>
        </Legend>
        <LocalCallout id={id} witness={trials.witness} upTo={upTo} note={ex.note} />
        <DemoNote>
          With gcd(m, a<sub>k</sub>) = 1 the companion matrix is invertible mod m, so the residues are purely periodic in both directions and one period covers every integer
          n. Periods are computed up to 20,000. The Skolem conjecture is proved for simple sequences whose roots generate a multiplicative group of rank one,
          which includes every simple sequence of order 2 (Bartolomé, Bilu and Luca, Acta Arith. 2013).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function verdictText(t: ModulusTrial): string {
  switch (t.verdict) {
    case 'witness':
      return `never 0 over a period of ${t.period}`;
    case 'zero':
      return `0 at n = ${t.zeroAt} (period ${t.period})`;
    case 'not-coprime':
      return 'shares a factor with a_k';
    default:
      return 'period too long';
  }
}

function LocalCallout({ id, witness, upTo, note }: { id: string; witness: ModulusTrial | null; upTo: number; note: string }) {
  if (witness) {
    return (
      <DemoCallout tone="emerald">
        {note} Modulo {witness.m} the residues repeat every {witness.period} steps and 0 never appears, so u(n) ≠ 0 for every integer n. A finite computation has
        proved something about infinitely many terms. A conjecture going back to Skolem (1937), now called the exponential local–global principle, says that a
        simple sequence with no zeros on ℤ always has such a modulus.
      </DemoCallout>
    );
  }
  if (id === 'fib-shifted') {
    return (
      <DemoCallout tone="violet">
        {note} The conjecture is about the sequence on all of ℤ, and on ℤ this one has a zero. So a sequence with no zeros for n ≥ 0 may have no witness, and
        the algorithm of 2022 has to find the negative zeros too.
      </DemoCallout>
    );
  }
  if (id === 'repeated-root') {
    return (
      <DemoCallout tone="violet">
        {note} For odd m, 2n + 1 ≡ 0 (mod m) has solutions, and there u(n) ≡ 0. This is why the conjecture is stated for simple sequences only.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      No modulus up to {upTo} witnesses that there are no zeros. Either there is a zero, which every modulus then sees, or the witness is larger. The conjecture
      says that for a simple sequence without zeros a witness exists, but not how large it is.
    </DemoCallout>
  );
}
