'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Poly, add, constant, divideOut, evaluatePoly, formatDivided, formatPoly, parsePoly, scale, substitute, variable, variablesOf } from '@/lib/proofs/algebra';
import { INK, colourOf } from '../shared/palette';

const ZERO = BigInt(0);

/**
 * “Even” means 2a, “odd” means 2a + 1: definitions turn parity into algebra. Type an expression
 * in m and n, pick a modulus d, and the page writes each variable as d·(letter) + r for every
 * remainder r, expands, and reads off the remainder of the whole expression in every case.
 */

const PRESETS = ['mn', 'm + n', 'n² + n', 'n³ − n', 'm² − n²', 'n² + 1'];
const LETTER: Record<string, string> = { m: 'a', n: 'b' };

/** m = d·a + r as a polynomial. */
const form = (v: string, d: number, r: number): Poly => add(scale(variable(LETTER[v]), BigInt(d)), constant(r));
const formText = (v: string, d: number, r: number) => `${d}${LETTER[v]}${r ? ` + ${r}` : ''}`;

export function ParityAlgebra() {
  const [text, setText] = useState('mn');
  const [d, setD] = useState(2);
  const [a, setA] = useState(3);
  const [b, setB] = useState(5);
  const parsed = useMemo(() => parsePoly(text, ['m', 'n']), [text]);
  const poly = parsed.ok ? parsed.poly : null;
  const vars = useMemo(() => (poly ? variablesOf(poly) : []), [poly]);

  const computed = useMemo(() => {
    if (!poly) return { cases: [], error: null };
    try {
    const count = d ** vars.length;
    const cases = Array.from({ length: count }, (_, idx) => {
      const residues: Record<string, number> = {};
      let rest = idx;
      for (const v of vars) {
        residues[v] = rest % d;
        rest = Math.floor(rest / d);
      }
      const map = Object.fromEntries(vars.map((v) => [v, form(v, d, residues[v])]));
      const expanded = substitute(poly, map);
      const divided = divideOut(expanded, d);
      return { residues, expanded, divided };
    });
    return { cases, error: null };
    } catch (e) {
      return { cases: [], error: e instanceof RangeError ? e.message : 'That expression is too large to expand' };
    }
  }, [poly, vars, d]);
  const cases = computed.cases;

  const remainders = [...new Set(cases.map((c) => (c.divided ? Number(c.divided.r) : -1)))].sort((x, y) => x - y);
  const always = remainders.length === 1 ? remainders[0] : null;
  // The spot check: actual numbers m = d·a + r, n = d·b + s for the first case shown.
  const spot = cases.map((c) => {
    const values: Record<string, bigint> = {};
    for (const v of vars) values[v] = BigInt(d) * BigInt(v === 'm' ? a : b) + BigInt(c.residues[v]);
    const value = poly ? evaluatePoly(poly, values) : ZERO;
    const D = BigInt(d);
    return { values, value, mod: Number(((value % D) + D) % D) };
  });
  const residueName = (r: number) => (d === 2 ? (r ? 'odd' : 'even') : `remainder ${r}`);

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        {!poly && (
          <p className="py-6 text-center text-sm" style={{ color: INK.fails }}>
            {parsed.ok ? '' : parsed.error}
          </p>
        )}
        {computed.error && (
          <p className="py-6 text-center text-sm" style={{ color: INK.fails }}>
            {computed.error}
          </p>
        )}
        {poly && vars.length === 0 && <p className="py-6 text-center text-sm">The expression has no m or n in it: it is the constant {formatPoly(poly)}.</p>}
        {poly &&
          vars.length > 0 &&
          cases.map((c, k) => (
            <div key={k} className="rounded-md border p-2 text-sm" style={{ borderColor: colourOf(c.divided ? Number(c.divided.r) : 0), borderLeftWidth: 4 }}>
              <p className="text-xs" style={{ color: INK.dim }}>
                {vars.map((v) => `${v} ${residueName(c.residues[v])}: ${v} = ${formText(v, d, c.residues[v])}`).join(';  ')}
              </p>
              <p className="font-mono [overflow-wrap:anywhere]">
                {formatPoly(poly)} = {formatPoly(c.expanded)}
                {c.divided && <> = <span style={{ color: colourOf(Number(c.divided.r)) }}>{formatDivided(d, c.divided.q, c.divided.r)}</span></>}
              </p>
              <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: INK.dim }}>
                check: {vars.map((v) => `${v} = ${spot[k].values[v]}`).join(', ')} gives {spot[k].value.toString()}, remainder {spot[k].mod}
              </p>
            </div>
          ))}
      </div>
      <DemoControls>
        <label className="block space-y-1 text-xs text-muted-foreground">
          <span>Expression in m and n (× may be left out; powers as <code>n^2</code> or n²)</span>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            className="w-full rounded-md border bg-background px-3 py-2 font-mono text-sm text-foreground"
          />
        </label>
        <OptionGroup aria-label="Presets" options={PRESETS.map((p) => ({ value: p, label: p }))} value={PRESETS.includes(text) ? text : ''} onValueChange={setText} />
        <OptionGroup
          aria-label="Divide by"
          options={[
            { value: 2, label: 'even and odd (d = 2)' },
            { value: 3, label: 'remainders mod 3' },
            { value: 4, label: 'remainders mod 4' },
          ]}
          value={d}
          onValueChange={setD}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Spot check: a =" value={a} min={-20} max={20} onValueChange={(v) => setA(Math.round(v))} />
          <LabeledSlider label="Spot check: b =" value={b} min={-20} max={20} onValueChange={(v) => setB(Math.round(v))} />
        </div>
        {poly && vars.length > 0 && !computed.error && (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={cases.length} label="Cases (every remainder of every letter)" />
            <DemoStat value={always === null ? remainders.join(', ') : always} label={always === null ? 'Remainders that occur' : 'Remainder in every case'} tone={always !== null ? 'emerald' : undefined} />
          </div>
        )}
        <DemoCallout tone={always !== null ? 'emerald' : undefined}>
          {!poly || vars.length === 0 || computed.error ? (
            <>Type an expression using m and n, or pick a preset.</>
          ) : always !== null ? (
            <>
              In every case the expansion has the form {d}(integer){always ? ` + ${always}` : ''}, so {formatPoly(poly)} {d === 2 ? (always ? 'is always odd' : 'is always even') : `always leaves remainder ${always} on division by ${d}`}.
              Because the cases cover every integer, this is a proof, and the bracket is the witness the definition asks for. The spot checks below each case are only
              examples of it.
            </>
          ) : (
            <>
              The remainder depends on the case: {remainders.join(', ')} all occur. So no direct proof can show a single remainder for {formatPoly(poly)}; but the table
              still proves something exact, case by case. {d === 2 && remainders.length > 1 ? 'Try the expression mn: odd only when both are odd.' : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The expansions are exact polynomial algebra. Every non-constant term of a power of (d·a + r) carries a factor d, so dividing out d always leaves the remainder of
          the expression at the remainders r: the computation is the proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
