'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { degree, MAX_INPUT_DEGREE, masonStothers, parsePoly, rootMultiplicities, type Poly } from '@/lib/abc/poly';
import { INK } from '../shared/canvas';
import { PolyInput, PolyText, PRESETS, RootPlane, type PresetId } from './shared';

/**
 * Build a polynomial triple a + b = c and test the Mason–Stothers inequality
 * max(deg a, deg b, deg c) ≤ n₀(abc) − 1, all in exact arithmetic.
 */
export function PolynomialTriples() {
  const [preset, setPreset] = useState<PresetId | 'custom'>('davenport');
  const [aText, setAText] = useState<string>(PRESETS[0].a);
  const [bText, setBText] = useState<string>(PRESETS[0].b);

  const choose = (id: PresetId) => {
    const p = PRESETS.find((x) => x.id === id)!;
    setPreset(id);
    setAText(p.a);
    setBText(p.b);
  };

  const parsedA = useMemo(() => parsePoly(aText), [aText]);
  const parsedB = useMemo(() => parsePoly(bText), [bText]);
  const tooBig = parsedA.ok && parsedB.ok && Math.max(degree(parsedA.poly), degree(parsedB.poly)) > MAX_INPUT_DEGREE;
  const result = useMemo(() => {
    if (!parsedA.ok || !parsedB.ok || tooBig) return null;
    try {
      return masonStothers(parsedA.poly, parsedB.poly);
    } catch {
      return null;
    }
  }, [parsedA, parsedB, tooBig]);

  const sets = useMemo(
    () =>
      result
        ? [
            { poly: result.a, colour: INK.a },
            { poly: result.b, colour: INK.b },
            { poly: result.c, colour: INK.c },
          ]
        : [],
    [result],
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Example triples"
          options={[...PRESETS.map((p) => ({ value: p.id as PresetId | 'custom', label: p.label })), { value: 'custom' as const, label: 'your own' }]}
          value={preset}
          onValueChange={(v) => (v === 'custom' ? setPreset('custom') : choose(v))}
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <PolyInput label="a(t)" value={aText} onChange={(v) => { setAText(v); setPreset('custom'); }} error={parsedA.ok ? null : parsedA.error} colour={INK.a} />
          <PolyInput label="b(t)" value={bText} onChange={(v) => { setBText(v); setPreset('custom'); }} error={parsedB.ok ? null : parsedB.error} colour={INK.b} />
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="min-w-0 space-y-3">
          <RootPlane sets={sets} />
          <Legend>
            <Key colour={INK.a}>roots of a</Key>
            <Key colour={INK.b}>roots of b</Key>
            <Key colour={INK.c}>roots of c = a + b</Key>
          </Legend>
        </div>
        <div className="min-w-0 space-y-3">
          {result ? (
            <>
              <div className="space-y-1 rounded-lg border p-3">
                <PolyText p={result.a} prefix="a =" colour={INK.a} />
                <PolyText p={result.b} prefix="b =" colour={INK.b} />
                <PolyText p={result.c} prefix="c =" colour={INK.c} />
              </div>
              <RootTable label="a" p={result.a} n0={result.n0a} deg={result.degA} colour={INK.a} />
              <RootTable label="b" p={result.b} n0={result.n0b} deg={result.degB} colour={INK.b} />
              <RootTable label="c" p={result.c} n0={result.n0c} deg={result.degC} colour={INK.c} />
              <div className="grid grid-cols-2 gap-3">
                <DemoStat value={result.maxDeg < 0 ? '—' : result.maxDeg} label="largest degree" />
                <DemoStat value={result.n0abc - 1} label="n₀(abc) − 1" tone={result.holds ? 'emerald' : 'rose'} />
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {tooBig ? `Keep both degrees at most ${MAX_INPUT_DEGREE}: the exact arithmetic gets too slow beyond that.` : 'Type two polynomials in t to see their sum.'}
            </p>
          )}
        </div>
      </div>
      <DemoControls>
        {result && <TriplesCallout r={result} />}
        <DemoNote>
          n₀(f) counts the distinct complex roots of f. It is computed exactly as the degree of f / gcd(f, f′) with fraction
          arithmetic; the positions in the picture come from a numerical root finder and only show where the roots lie. Type
          polynomials with t, whole numbers, +, −, *, ^ and brackets, for example <code>2(t+1)^3</code>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RootTable({ label, p, n0, deg, colour }: { label: string; p: Poly; n0: number; deg: number; colour: string }) {
  const mults = rootMultiplicities(p);
  return (
    <div className="text-xs text-muted-foreground">
      <span className="font-semibold" style={{ color: colour }}>
        {label}
      </span>
      : degree {Math.max(deg, 0)}, {n0} distinct root{n0 === 1 ? '' : 's'}
      {mults.some((m) => m.multiplicity > 1) &&
        ` (${mults.map((m) => `${m.count} of multiplicity ${m.multiplicity}`).join(', ')})`}
    </div>
  );
}

function TriplesCallout({ r }: { r: ReturnType<typeof masonStothers> }) {
  if (r.allConstant) {
    return <DemoCallout tone="blue">All three are constants. The theorem needs at least one of them to vary, and says nothing here.</DemoCallout>;
  }
  if (!r.coprime) {
    return (
      <DemoCallout tone="rose">
        {r.holds ? (
          <>a and b share a factor, so they are not coprime and the theorem does not apply, although the inequality happens to hold here ({r.maxDeg} ≤ {r.n0abc - 1}).</>
        ) : (
          <>a and b share a factor, so they are not coprime. Then the inequality can fail, and here it does: the largest degree is {r.maxDeg} but n₀(abc) − 1 is only {r.n0abc - 1}.</>
        )}{' '}
        A common factor lets you multiply any triple by a high power of t and
        raise the degrees without adding roots, which is why abc asks for coprime numbers too.
      </DemoCallout>
    );
  }
  if (r.sharp) {
    return (
      <DemoCallout tone="emerald">
        Equality: the largest degree is {r.maxDeg}, exactly n₀(abc) − 1 = {r.n0abc - 1}. This triple packs as many repeated
        roots into a, b and c as the theorem allows, the polynomial version of a top-quality abc triple. Its quality, max
        degree over (n₀ − 1), is exactly 1: for polynomials nothing ever exceeds 1.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      The largest degree is {r.maxDeg} and a, b, c have {r.n0abc} distinct roots between them, so the inequality {r.maxDeg} ≤{' '}
      {r.n0abc - 1} holds with room to spare. Repeated roots are what bring n₀ down: try the first example, where a and c are
      a square and a cube.
    </DemoCallout>
  );
}
