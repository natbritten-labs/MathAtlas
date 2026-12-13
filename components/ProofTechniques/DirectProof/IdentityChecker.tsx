'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type Poly, divideOut, evaluatePoly, formatDivided, formatPoly, parsePoly, reduceModPrime, residueCheck, sub, variablesOf } from '@/lib/proofs/algebra';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

const ZERO = BigInt(0);

/**
 * Is a claimed identity true for all integers? The page answers twice: by substituting a
 * thousand random integers (evidence, and a counterexample if one turns up) and by expanding
 * both sides (a proof either way). Modulo d, an identity can hold that fails exactly.
 */

const PRESETS: { value: string; label: string; left: string; right: string }[] = [
  { value: 'dream', label: '(a + b)² = a² + b²', left: '(a + b)^2', right: 'a^2 + b^2' },
  { value: 'square', label: '(a + b)² = a² + 2ab + b²', left: '(a + b)^2', right: 'a^2 + 2ab + b^2' },
  { value: 'cubes', label: 'a³ − b³ = (a − b)(a² + ab + b²)', left: 'a^3 - b^3', right: '(a - b)(a^2 + ab + b^2)' },
  { value: 'consecutive', label: 'n(n + 1)(n + 2) = n³ + 2n²', left: 'n(n + 1)(n + 2)', right: 'n^3 + 2n^2' },
  { value: 'sum-squares', label: '(a² + b²)(c² + d²) = (ac − bd)² + (ad + bc)²', left: '(a^2 + b^2)(c^2 + d^2)', right: '(ac - bd)^2 + (ad + bc)^2' },
];

const SAMPLES = 1000;

function Side({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block min-w-[160px] flex-1 space-y-1 text-xs text-muted-foreground">
      <span>{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className="w-full rounded-md border bg-background px-3 py-2 font-mono text-sm text-foreground"
      />
    </label>
  );
}

export function IdentityChecker() {
  const [left, setLeft] = useState(PRESETS[0].left);
  const [right, setRight] = useState(PRESETS[0].right);
  const [modulus, setModulus] = useState(0);
  const L = useMemo(() => parsePoly(left), [left]);
  const R = useMemo(() => parsePoly(right), [right]);
  const preset = PRESETS.find((p) => p.left === left && p.right === right)?.value ?? '';

  const result = useMemo(() => {
    if (!L.ok || !R.ok) return null;
    let diff: Poly;
    try {
      diff = sub(L.poly, R.poly);
    } catch {
      return null;
    }
    const vars = [...new Set([...variablesOf(L.poly), ...variablesOf(R.poly)])].sort();
    const rand = seededRandom(2024);
    let counterexample: { values: Record<string, bigint>; left: bigint; right: bigint } | null = null;
    let agreed = 0;
    const D = BigInt(modulus);
    for (let k = 0; k < SAMPLES; k++) {
      const values = Object.fromEntries(vars.map((v) => [v, BigInt(Math.floor(rand() * 2001) - 1000)]));
      const d = evaluatePoly(diff, values);
      const same = modulus ? d % D === ZERO : d === ZERO;
      if (same) agreed++;
      else if (!counterexample) counterexample = { values, left: evaluatePoly(L.poly, values), right: evaluatePoly(R.poly, values) };
    }
    const exact = diff.size === 0;
    const divided = modulus && !exact ? divideOut(diff, modulus) : null;
    // Modulo d, check every residue class of every letter: exact, and it also catches identities
    // such as n² ≡ n (mod 2) whose coefficients are not multiples of d.
    // With many letters there are too many classes to list; then Fermat’s x^d ≡ x (d = 2 or 3 is
    // prime) reduces the difference to a form that is zero exactly when it vanishes mod d.
    const residues = modulus && !exact ? residueCheck(diff, modulus) : null;
    const reduced = modulus && !exact && !residues?.complete ? reduceModPrime(diff, modulus) : null;
    const symbolic = modulus
      ? exact || (residues?.complete ? residues.counterexample === null : reduced !== null && reduced.size === 0)
      : exact;
    return { diff, vars, agreed, counterexample, symbolic, divided, residues };
  }, [L, R, modulus]);

  const pick = (value: string) => {
    const p = PRESETS.find((q) => q.value === value);
    if (!p) return;
    setLeft(p.left);
    setRight(p.right);
  };
  const error = !L.ok ? `Left side: ${L.error}` : !R.ok ? `Right side: ${R.error}` : !result ? 'Those expressions are too large to compare' : null;
  const sameText = modulus ? `≡ (mod ${modulus})` : '=';

  return (
    <DemoFrame>
      <div className="space-y-2 p-3 text-sm" style={{ background: INK.background, color: INK.text }}>
        {error ? (
          <p className="py-4 text-center" style={{ color: INK.fails }}>
            {error}
          </p>
        ) : (
          result &&
          L.ok &&
          R.ok && (
            <>
              <p className="font-mono [overflow-wrap:anywhere]">
                <span style={{ color: INK.object }}>left</span> = {formatPoly(L.poly)}
              </p>
              <p className="font-mono [overflow-wrap:anywhere]">
                <span style={{ color: INK.second }}>right</span> = {formatPoly(R.poly)}
              </p>
              <p className="font-mono [overflow-wrap:anywhere]" style={{ color: result.symbolic ? INK.holds : INK.fails }}>
                left − right = {formatPoly(result.diff)}
                {result.divided && result.divided.r === ZERO ? ` = ${formatDivided(modulus, result.divided.q, ZERO)}` : ''}
              </p>
              {result.counterexample && (
                <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: INK.fails }}>
                  counterexample: {result.vars.map((v) => `${v} = ${result.counterexample!.values[v]}`).join(', ')} gives left = {result.counterexample.left.toString()},
                  right = {result.counterexample.right.toString()}
                </p>
              )}
            </>
          )
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <Side label="Left side" value={left} onChange={setLeft} />
          <Side label="Right side" value={right} onChange={setRight} />
        </div>
        <OptionGroup aria-label="Claims" options={PRESETS.map(({ value, label }) => ({ value, label }))} value={preset} onValueChange={pick} />
        <OptionGroup
          aria-label="Compare"
          options={[
            { value: 0, label: 'exactly' },
            { value: 2, label: 'modulo 2' },
            { value: 3, label: 'modulo 3' },
          ]}
          value={modulus}
          onValueChange={setModulus}
        />
        {result && (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={`${result.agreed} / ${SAMPLES}`} label={`Random integer substitutions where left ${sameText} right`} alarming={result.agreed < SAMPLES} />
            <DemoStat
              value={result.symbolic ? 'identity' : 'not an identity'}
              label={
                result.residues?.complete
                  ? `Exact check: every remainder mod ${modulus} (${result.residues.cases} cases)`
                  : modulus
                    ? `Exact check: expand, then reduce with x^${modulus} ≡ x (mod ${modulus})`
                    : 'Symbolic check (expand both sides)'
              }
             tone={result.symbolic ? 'emerald' : undefined} alarming={!result.symbolic} />
          </div>
        )}
        <DemoCallout tone={result ? (result.symbolic ? 'emerald' : 'rose') : undefined}>
          {!result && <>Fix the expressions to compare them.</>}
          {result && result.symbolic && result.agreed === SAMPLES && (
            <>
              {modulus && result.residues?.complete
                ? `The two sides agree modulo ${modulus} for every remainder of every letter (${result.residues.cases} cases), and since a polynomial’s remainder depends only on the remainders of its letters, that is a proof for every integer.`
                : modulus && !result.residues?.complete && formatPoly(result.diff) !== '0'
                  ? `Expanded, left − right has too many letters to list every remainder, but reducing it with Fermat’s x^${modulus} ≡ x (mod ${modulus}) leaves 0, which proves the two sides agree modulo ${modulus} for every integer.`
                  : 'The two sides are the same polynomial: expanding left − right gives 0. That is a proof for every integer.'} The 1,000 random substitutions agreeing is only evidence; the expansion is what settles it.
              {preset === 'dream' && modulus === 2 ? ' This is the “freshman’s dream”: false as an identity, true modulo 2, because the cross term 2ab is even.' : ''}
            </>
          )}
          {result && !result.symbolic && (
            <>
              Not an identity: left − right expands to {formatPoly(result.diff)}, which is not {modulus ? `always a multiple of ${modulus}` : 'zero'}, and the substitution{' '}
              {result.counterexample ? 'shown in rose is a counterexample' : 'search happened to find no counterexample, which shows why examples cannot decide this'}.
              {preset === 'dream' && !modulus ? ' The difference is 2ab: try comparing modulo 2.' : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Random substitutions use integers from −1000 to 1000, drawn the same way each time. A nonzero polynomial can vanish at many integers, so agreement there is
          evidence, not proof; a counterexample, though, is a disproof. The symbolic check is exact.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
