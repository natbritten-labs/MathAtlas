'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { analyseBrieskorn, brieskornPi1, groupDigits, residueCounts, type AlexanderAtOne, type BrieskornAnalysis } from '@/lib/poincare/exotic';
import { enumerateCosets } from '@/lib/poincare/groups';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { GcdGraph, LatticeStrip, ThetaClock } from './BrieskornPictures';

/**
 * Spheres from equations. The link of z₁^a₁ + … + zₘ^aₘ = 0 with a small sphere around the origin is
 * a manifold of dimension 2m − 3. The reader sets the exponents; lib/poincare/exotic.ts applies
 * Brieskorn's graph criterion (cross-checked by the Alexander polynomial at 1), counts lattice points
 * for the signature of the Milnor fibre, and for five exponents names the smooth 7-sphere, σ/8 mod 28.
 */

type Mode = 'seven' | 'three';

const MIN_EXP = 2;
const MAX_EXP = 200;
/** Work cap for the lattice counts in the browser (array size × exponents). */
const UI_MAX_WORK = 4e6;

const PRESETS: Record<Mode, { label: string; exps: number[] }[]> = {
  seven: [
    { label: '(5, 3, 2, 2, 2)', exps: [5, 3, 2, 2, 2] },
    { label: '(3, 5, 7, 2, 2)', exps: [3, 5, 7, 2, 2] },
    { label: '(3, 3, 2, 2, 2)', exps: [3, 3, 2, 2, 2] },
  ],
  three: [
    { label: '(2, 3, 5)', exps: [2, 3, 5] },
    { label: '(2, 3, 7)', exps: [2, 3, 7] },
    { label: '(2, 2, 2)', exps: [2, 2, 2] },
    { label: '(2, 4, 6)', exps: [2, 4, 6] },
  ],
};

function clampExp(v: number): number {
  return Math.min(MAX_EXP, Math.max(MIN_EXP, Math.round(v)));
}

/** Milnor's family (6k − 1, 3, 2, 2, 2): the k it matches, or null. */
function familyK(exps: readonly number[]): number | null {
  if (exps.length !== 5 || exps[1] !== 3 || exps[2] !== 2 || exps[3] !== 2 || exps[4] !== 2) return null;
  const k = (exps[0] + 1) / 6;
  return Number.isInteger(k) && k >= 1 && k <= 28 ? k : null;
}

function ExponentField({ index, value, onChange }: { index: number; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      <span className="w-6 text-right font-mono text-xs text-muted-foreground">
        a<sub>{index + 1}</sub>
      </span>
      <ActionButton onClick={() => onChange(clampExp(value - 1))} disabled={value <= MIN_EXP} aria-label={`Decrease exponent ${index + 1}`} className="h-7 w-7 px-0">
        −
      </ActionButton>
      <input
        key={value}
        type="number"
        inputMode="numeric"
        min={MIN_EXP}
        max={MAX_EXP}
        defaultValue={value}
        aria-label={`Exponent ${index + 1}`}
        className="h-7 w-14 rounded-md border border-border bg-background px-1 text-center font-mono text-sm text-foreground"
        onBlur={(e) => {
          const v = parseInt(e.currentTarget.value, 10);
          const next = Number.isFinite(v) ? clampExp(v) : value;
          e.currentTarget.value = String(next);
          if (next !== value) onChange(next);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
      />
      <ActionButton onClick={() => onChange(clampExp(value + 1))} disabled={value >= MAX_EXP} aria-label={`Increase exponent ${index + 1}`} className="h-7 w-7 px-0">
        +
      </ActionButton>
    </div>
  );
}

function alexanderText(d: AlexanderAtOne | null): string {
  if (!d) return '—';
  if (d.zero) return '0';
  if (d.value === BigInt(1)) return '±1';
  return `±${groupDigits(d.value)}`;
}

function middleHomology(r: BrieskornAnalysis): string {
  const H = r.dimension === 3 ? 'H₁' : 'H₃';
  if (!r.alexander) return `${H}: too many lattice points to count here`;
  if (r.alexander.zero) return `${H} is infinite (Δ(1) = 0)`;
  return `${H} has ${groupDigits(r.alexander.value)} element${r.alexander.value === BigInt(1) ? '' : 's'}`;
}

function Equation({ exps }: { exps: readonly number[] }) {
  return (
    <span className="whitespace-nowrap">
      {exps.map((a, i) => (
        <React.Fragment key={i}>
          {i > 0 && ' + '}z<sub>{i + 1}</sub>
          <sup>{a}</sup>
        </React.Fragment>
      ))}
    </span>
  );
}

function Verdict({ r, pi1Order }: { r: BrieskornAnalysis; pi1Order: number | null }) {
  const eq = <Equation exps={r.exponents} />;
  if (r.dimension === 7) {
    if (!r.topologicalSphere)
      return (
        <DemoCallout tone="rose">
          <strong>Not a sphere.</strong> The graph fails Brieskorn’s test, so the 7-manifold cut out by {eq} = 0 has extra middle-dimensional holes:{' '}
          {middleHomology(r)}.
        </DemoCallout>
      );
    if (r.theta7Class === null)
      return (
        <DemoCallout tone="emerald">
          <strong>A topological 7-sphere.</strong> The graph passes Brieskorn’s test. Which smooth sphere it is needs a lattice-point count too large to run here (—).
        </DemoCallout>
      );
    return (
      <DemoCallout tone="emerald">
        <strong>A topological 7-sphere</strong>, and smoothly it is{' '}
        {r.theta7Class === 0 ? <strong>the standard sphere</strong> : <strong>exotic sphere number {r.theta7Class} of 28</strong>}. The signature of the filling
        is σ = {r.signature!.plus} − {r.signature!.minus} = {r.signature!.signature}, and σ/8 = {r.signature!.signature / 8} ≡ {r.theta7Class} mod 28.
      </DemoCallout>
    );
  }
  if (!r.graph.homologySphere)
    return (
      <DemoCallout tone="rose">
        <strong>Not even a homology sphere.</strong> Two exponents share a factor, so the 3-manifold cut out by {eq} = 0 has loops that do not bound: {middleHomology(r)}.
      </DemoCallout>
    );
  if (r.finiteFundamentalGroup)
    return (
      <DemoCallout tone="amber">
        <strong>A homology sphere, but not a sphere.</strong> The exponents are pairwise coprime, so H₁ = 0, yet π₁ has {pi1Order ?? '—'} elements (found by coset
        enumeration). This is Poincaré’s homology sphere again, the one built from a dodecahedron.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="amber">
      <strong>A homology sphere, but not a sphere.</strong> The exponents are pairwise coprime, so H₁ = 0, but 1/a<sub>1</sub> + 1/a<sub>2</sub> + 1/a<sub>3</sub>{' '}
      &lt; 1, so π₁ is infinite.
    </DemoCallout>
  );
}

export function SpheresFromEquations() {
  const [mode, setMode] = useState<Mode>('seven');
  const [exps, setExps] = useState<number[]>([5, 3, 2, 2, 2]);
  const [lastK, setLastK] = useState(1);

  const analysis = useMemo(() => analyseBrieskorn(exps, UI_MAX_WORK), [exps]);
  const residues = useMemo(() => residueCounts(exps, UI_MAX_WORK), [exps]);
  const pi1Order = useMemo(() => {
    if (!analysis || analysis.finiteFundamentalGroup !== true) return null;
    const p = brieskornPi1(exps);
    return p ? enumerateCosets(p, [], 5000).index : null;
  }, [analysis, exps]);

  const k = familyK(exps);
  const switchMode = (m: Mode) => {
    setMode(m);
    setExps(m === 'seven' ? [6 * lastK - 1, 3, 2, 2, 2] : [2, 3, 5]);
  };
  const setOne = (i: number, v: number) => setExps((prev) => prev.map((x, j) => (j === i ? v : x)));

  if (!analysis) return null;
  const sig = analysis.signature;

  return (
    <DemoFrame>
      <div className="space-y-4 p-3 sm:p-4">
        <DemoControls>
          <OptionGroup
            aria-label="Dimension of the link"
            value={mode}
            onValueChange={switchMode}
            options={[
              { value: 'seven', label: 'Five exponents: a 7-manifold' },
              { value: 'three', label: 'Three exponents: a 3-manifold' },
            ]}
          />
        </DemoControls>

        <div className="overflow-x-auto rounded-lg border border-border bg-muted/20 p-3 text-center font-mono text-sm text-foreground">
          <Equation exps={exps} /> = 0, cut by a small sphere S<sup>{2 * exps.length - 1}</sup>
        </div>

        <DemoControls>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {exps.map((a, i) => (
              <ExponentField key={i} index={i} value={a} onChange={(v) => setOne(i, v)} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Presets:</span>
            {PRESETS[mode].map((p) => (
              <ActionButton key={p.label} onClick={() => setExps(p.exps)}>
                {p.label}
              </ActionButton>
            ))}
          </div>
          {mode === 'seven' && (
            <LabeledSlider
              className="w-full"
              label="Brieskorn’s family (6k − 1, 3, 2, 2, 2)"
              value={k ?? lastK}
              min={1}
              max={28}
              displayValue={k === null ? 'k = — (exponents edited)' : `k = ${k}`}
              onValueChange={(v) => {
                setLastK(v);
                setExps([6 * v - 1, 3, 2, 2, 2]);
              }}
            />
          )}
        </DemoControls>

        <Verdict r={analysis} pi1Order={pi1Order} />

        <div className="grid gap-3 md:grid-cols-2">
          <div className="overflow-hidden rounded-lg border border-border">
            <GcdGraph exponents={exps} graph={analysis.graph} />
          </div>
          <div className="space-y-2">
            {mode === 'seven' ? (
              <div className="overflow-hidden rounded-lg border border-border">
                <ThetaClock
                  active={analysis.theta7Class}
                  caption={!analysis.topologicalSphere ? 'not a sphere' : analysis.theta7Class === null ? 'too large to count' : analysis.theta7Class === 0 ? 'the standard S⁷' : 'of 28 in Θ₇'}
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3">
                <DemoStat value={analysis.graph.homologySphere ? '0' : analysis.alexander?.zero ? 'infinite' : analysis.alexander ? `order ${groupDigits(analysis.alexander.value)}` : '—'} label="H₁ of the link" />
                <DemoStat
                  value={!analysis.graph.homologySphere ? '—' : analysis.finiteFundamentalGroup ? (pi1Order ?? '—') : 'infinite'}
                  label="elements of π₁"
                />
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {analysis.graph.clause === 'two-isolated'
                ? `Passes: ${analysis.graph.isolated.length} exponents share no factor with any other (at least two are needed).`
                : analysis.graph.clause === 'odd-two-component'
                  ? 'Passes: one exponent stands alone, and an odd group of exponents meet only in the factor 2.'
                  : analysis.graph.isolated.length === 1
                    ? 'Fails: only one exponent stands alone, and no odd group meets only in the factor 2.'
                    : 'Fails: fewer than two exponents stand alone.'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-foreground">The signature count</h4>
          {residues ? (
            <div className="overflow-hidden rounded-lg border border-border">
              <LatticeStrip residues={residues} />
            </div>
          ) : (
            <p className="rounded-lg border border-border p-3 text-sm text-muted-foreground">— Too many lattice points to lay out here: try smaller exponents.</p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={sig ? groupDigits(BigInt(sig.total)) : '—'} label="lattice points, ∏(a_j − 1)" />
            <DemoStat value={sig ? `${sig.plus} − ${sig.minus}` : '—'} label="σ⁺ − σ⁻" />
            <DemoStat value={sig ? sig.signature : '—'} label="signature σ of the filling" />
            <DemoStat value={alexanderText(analysis.alexander)} label="Δ(1), Alexander polynomial at 1" />
          </div>
        </div>

        <Legend>
          <Key colour={INK.good}>passes the test</Key>
          <Key colour={INK.bad}>fails it</Key>
          <Key colour={INK.positive}>lattice point counting +1</Key>
          <Key colour={INK.negative}>counting −1</Key>
        </Legend>
        <DemoNote>
          Each lattice point (i<sub>1</sub>, …, i<sub>m</sub>) with 0 &lt; i<sub>j</sub> &lt; a<sub>j</sub> is placed at Σ i<sub>j</sub>/a<sub>j</sub> mod 2. A red bar at
          0 or 1 means a point landed on a whole number, so Δ(1) = 0. Exponents run from 2 to 200; signatures are oriented so that x² + y³ + z⁵ gives σ = −8.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
