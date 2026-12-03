'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { equationString, getEntry } from '@/lib/bsd/catalogue';
import { formatQ, q } from '@/lib/bsd/rational';
import {
  analyticRankOf,
  fitLSeries,
  formCurve,
  isogenousForm,
  isSingularForm,
  pointFromQuartic,
  toTwoIsogenyForm,
  twoIsogenyDescent,
  type Descent,
  type DescentRow,
  type DescentSide,
  type PlaceResult,
  type TwoIsogenyForm,
} from '@/lib/bsd/descent';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RankBlocks } from './RankBlocks';
import { fmtInt, PLACE_LABEL, sci } from './shared';

/**
 * Descent via 2-isogeny laid out as a table: for each candidate d, whether the
 * quartic C_d has points over ℝ and each ℚ_p, and whether a rational point was
 * found. The Selmer groups bound the rank from above, the points found bound it
 * from below, and the analytic rank, computed from point counts, sits beside them.
 */

const sha210e8 = toTwoIsogenyForm(getEntry('210e8').curve);

interface Preset {
  id: string;
  label: string;
  form: TwoIsogenyForm;
}

const PRESETS: Preset[] = [
  { id: 'r0', label: 'y² = x³ − x', form: { a: 0, b: -1 } },
  { id: 'r1', label: 'y² = x³ − 25x', form: { a: 0, b: -25 } },
  { id: 'r2', label: 'y² = x³ − 17x', form: { a: 0, b: -17 } },
  { id: 'r3', label: 'y² = x³ − 82x', form: { a: 0, b: -82 } },
  { id: 'sha', label: 'y² = x³ + 17x', form: { a: 0, b: 17 } },
  { id: 'sha1', label: 'y² = x³ − 34x', form: { a: 0, b: -34 } },
  ...(sha210e8 ? [{ id: '210e8', label: '210e8 (Sha 16)', form: sha210e8 }] : []),
];

const A_RANGE = 12;
const B_RANGE = 40;

interface Analysis {
  key: string;
  descent: Descent;
  fit: { conductor: number; rank: number; residual: number } | null;
}

function keyOf(f: TwoIsogenyForm) {
  return `${f.a},${f.b}`;
}

function witnessText(r: PlaceResult): string {
  if (r.soluble !== true) return r.soluble === false ? 'no point' : 'undecided';
  const w = r.witness;
  if ('t' in w) {
    if (w.t === Infinity) return '(M, e) = (1, 0): the quartic is d, positive';
    if (w.t === 0) return '(M, e) = (0, 1): the quartic is b/d, positive';
    return `M/e = ${w.t.toFixed(4)}: the quartic is ${w.value.toFixed(4)} ≥ 0`;
  }
  return `(M, e) = (${fmtInt(w.M)}, ${fmtInt(w.e)}): the quartic is ${formatQ(q(w.value), 16)}, a ${r.place}-adic square`;
}

function Cell({ r }: { r: PlaceResult | undefined }) {
  if (!r) return <td className="px-1.5 py-1 text-center text-slate-700">·</td>;
  const colour = r.soluble === true ? INK.modp : r.soluble === false ? INK.sha : INK.muted;
  return (
    <td className="px-1.5 py-1 text-center font-bold" style={{ color: colour }} title={witnessText(r)}>
      {r.soluble === true ? '✓' : r.soluble === false ? '✗' : '?'}
    </td>
  );
}

const VERDICT: Record<DescentRow['verdict'], { text: string; colour: string }> = {
  point: { text: 'point found: in the image', colour: INK.generator },
  product: { text: 'in the image (product of rows with points)', colour: INK.generator },
  selmer: { text: 'in Selmer, no point found', colour: INK.sha },
  fails: { text: 'not in Selmer', colour: INK.muted },
  undecided: { text: 'local test undecided', colour: INK.muted },
};

function SideTable({
  title,
  side,
  selected,
  onSelect,
}: {
  title: string;
  side: DescentSide;
  selected: number | null;
  onSelect: (d: number) => void;
}) {
  const places: ('R' | number)[] = ['R', ...side.primes];
  return (
    <div className="min-w-0 space-y-1">
      <div className="text-xs text-slate-300">
        {title}: <span className="font-mono" style={{ color: INK.curve }}>{equationString(formCurve(side.form))}</span>
      </div>
      <div className="relative max-h-[340px] overflow-auto">
        <table className="w-full min-w-[440px] text-xs tabular-nums text-slate-200">
          <thead className="sticky top-0 bg-[#050510]">
            <tr className="text-left text-slate-400">
              <th className="px-1.5 py-1 font-normal">d</th>
              {places.map((p) => (
                <th key={String(p)} className="px-1.5 py-1 text-center font-normal">
                  {PLACE_LABEL(p)}
                </th>
              ))}
              <th className="px-1.5 py-1 font-normal">verdict</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {side.rows.map((row) => {
              const v = VERDICT[row.verdict];
              return (
                <tr
                  key={row.d}
                  onClick={() => onSelect(row.d)}
                  aria-selected={selected === row.d}
                  className={cn('cursor-pointer border-t border-slate-800', selected === row.d && 'outline outline-1 outline-amber-400', row.verdict === 'selmer' && 'bg-red-500/10')}
                >
                  <td className="px-1.5 py-1">{fmtInt(row.d)}</td>
                  {places.map((_, i) => (
                    <Cell key={i} r={row.checks[i]} />
                  ))}
                  <td className="whitespace-nowrap px-1.5 py-1 font-sans" style={{ color: v.colour }}>
                    {v.text}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="text-[11px] text-slate-400">
        Selmer group: {side.selmerSize} element{side.selmerSize === 1 ? '' : 's'} · image found: {side.imageSize}
      </div>
    </div>
  );
}

function RowDetail({ side, d }: { side: DescentSide; d: number }) {
  const row = side.rows.find((r) => r.d === d);
  if (!row) return null;
  const c = side.form.b / d;
  const quartic = `N² = ${polynomial([
    [d, 'M⁴'],
    [side.form.a, 'M²e²'],
    [c, 'e⁴'],
  ])}`;
  const P = row.found ? pointFromQuartic(d, row.found.M, row.found.e, row.found.N) : null;
  return (
    <DemoCallout tone={row.verdict === 'selmer' ? 'rose' : 'teal'}>
      <div className="font-mono">
        d = {fmtInt(d)}: {quartic}
      </div>
      <ul className="mt-1 space-y-0.5 text-xs">
        {row.checks.map((r) => (
          <li key={String(r.place)}>
            {r.place === 'R' ? 'over ℝ' : `over ℚ${subscript(r.place)}`}: {witnessText(r)}
          </li>
        ))}
        {row.failsAt !== null && <li>so d is not in the Selmer group, and no later place needs checking.</li>}
        {row.found && (
          <li>
            rational point (M, e, N) = ({row.found.M}, {row.found.e}, {fmtInt(row.found.N)}){' '}
            {row.found.e === 0
              ? '— the point at infinity O'
              : P && row.found.M === 0
                ? '— the point (0, 0)'
                : P
                  ? `— the point (${formatQ(P.x, 14)}, ${formatQ(P.y, 14)}) on the curve`
                  : ''}
          </li>
        )}
        {row.verdict === 'selmer' && <li>No rational point with M and e up to 60 was found. A search cannot show that none exists.</li>}
      </ul>
    </DemoCallout>
  );
}

/** "17M⁴ − e⁴" from coefficients and monomials, skipping zeros and writing 1 as nothing. */
function polynomial(terms: [number, string][]): string {
  let out = '';
  for (const [c, mono] of terms) {
    if (c === 0) continue;
    const size = Math.abs(c) === 1 ? '' : fmtInt(Math.abs(c));
    out += out === '' ? `${c < 0 ? '−' : ''}${size}${mono}` : ` ${c < 0 ? '−' : '+'} ${size}${mono}`;
  }
  return out || '0';
}

const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
function subscript(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUB[c] ?? c)
    .join('');
}

function Stepper({ label, value, onChange, min, max, skip }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; skip?: number }) {
  const move = (dir: number) => {
    let v = Math.max(min, Math.min(max, value)) + dir;
    if (v === skip) v += dir;
    if (v < min || v > max) return;
    onChange(v);
  };
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <ActionButton onClick={() => move(-1)} aria-label={`decrease ${label}`} disabled={value <= min}>
        −
      </ActionButton>
      <span className="w-16 text-center font-mono text-sm tabular-nums">{fmtInt(value)}</span>
      <ActionButton onClick={() => move(1)} aria-label={`increase ${label}`} disabled={value >= max}>
        +
      </ActionButton>
    </div>
  );
}

export function TwoDescent() {
  const [form, setForm] = useState<TwoIsogenyForm>(PRESETS[4].form);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [selected, setSelected] = useState<{ side: 'E' | 'Eprime'; d: number } | null>(null);
  const singular = isSingularForm(form);
  const key = keyOf(form);
  const preset = PRESETS.find((p) => keyOf(p.form) === key)?.id ?? 'custom';

  useEffect(() => {
    if (singular) return;
    let cancelled = false;
    // Let the "computing…" state paint before the work starts.
    const id = window.setTimeout(() => {
      const descent = twoIsogenyDescent(form);
      const f = fitLSeries(formCurve(form));
      if (cancelled || !descent) return;
      setAnalysis({ key: keyOf(form), descent, fit: f ? { conductor: f.conductor, rank: analyticRankOf(f), residual: f.residual } : null });
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [form, singular]);

  const current = analysis && analysis.key === key ? analysis : null;
  const D = current?.descent;
  const fit = current?.fit ?? null;
  const gap = D && fit ? D.upper - fit.rank : 0;

  const choose = (f: TwoIsogenyForm) => {
    setForm(f);
    setSelected(null);
  };

  return (
    <DemoFrame>
      <div className="space-y-4 bg-[#050510] p-4">
        <div className="text-sm text-slate-300">
          E: <span className="font-mono" style={{ color: INK.curve }}>{equationString(formCurve(form))}</span>
          <span className="text-slate-500"> · isogenous curve E′: </span>
          <span className="font-mono" style={{ color: INK.curve }}>{equationString(formCurve(isogenousForm(form)))}</span>
        </div>
        {singular ? (
          <DemoCallout tone="rose">
            Δ = 0: with b = 0 or a² = 4b the cubic x(x² + ax + b) has a repeated root, so the curve is singular, not an elliptic curve. Choose another a or b.
          </DemoCallout>
        ) : !D ? (
          <div className="py-16 text-center text-sm text-slate-400">computing the descent and the L-function…</div>
        ) : (
          <>
            <div className="grid gap-4 xl:grid-cols-2">
              <SideTable title="E" side={D.E} selected={selected?.side === 'E' ? selected.d : null} onSelect={(d) => setSelected({ side: 'E', d })} />
              <SideTable
                title="E′"
                side={D.Eprime}
                selected={selected?.side === 'Eprime' ? selected.d : null}
                onSelect={(d) => setSelected({ side: 'Eprime', d })}
              />
            </div>
            {selected && <RowDetail side={selected.side === 'E' ? D.E : D.Eprime} d={selected.d} />}
            <RankBlocks lower={D.lower} upper={D.upper} analytic={fit?.rank ?? null} />
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), ...(preset === 'custom' ? [{ value: 'custom', label: 'your curve' }] : [])]}
          value={preset}
          onValueChange={(id) => {
            const p = PRESETS.find((x) => x.id === id);
            if (p) choose(p.form);
          }}
        />
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs text-muted-foreground">y² = x(x² + ax + b):</span>
          <Stepper label="a" value={form.a} min={-A_RANGE} max={A_RANGE} onChange={(a) => choose({ a, b: Math.max(-B_RANGE, Math.min(B_RANGE, form.b)) || 1 })} />
          <Stepper label="b" value={form.b} min={-B_RANGE} max={B_RANGE} skip={0} onChange={(b) => choose({ a: Math.max(-A_RANGE, Math.min(A_RANGE, form.a)), b })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={D ? D.lower : '—'} label="rank at least (points found)" tone="emerald" />
          <DemoStat value={D ? D.upper : '—'} label="rank at most (Selmer groups)" tone="teal" />
          <DemoStat value={fit ? fit.rank : '—'} label="analytic rank (order of vanishing of L at 1)" tone="fuchsia" />
          <DemoStat value={fit ? fmtInt(fit.conductor) : '—'} label={fit ? `conductor, found from the functional equation (residual ${sci(fit.residual, 0)})` : 'conductor'} />
        </div>
        {D && !fit && (
          <DemoCallout>The analytic side is not shown: the conductor of this curve is too large to pin down with the functional equation here.</DemoCallout>
        )}
        {D && fit && gap > 0 && (
          <DemoCallout tone="rose">
            The Selmer groups allow rank {D.upper}, but the L-function vanishes to order {fit.rank}. The descent cannot decide; the conjecture says these Selmer
            elements come from Sha.
            {fit.rank <= 1
              ? ` Here more is known: with analytic rank ${fit.rank}, Kolyvagin’s theorem makes the rank exactly ${fit.rank} (granting the numerically computed order of vanishing), so the extra Selmer elements must come from Sha.`
              : ''}
          </DemoCallout>
        )}
        {D && fit && gap === 0 && D.lower === D.upper && (
          <DemoCallout tone="emerald">
            The bounds meet: the descent alone proves the rank is {D.upper}, the same as the order of vanishing of the L-function.
          </DemoCallout>
        )}
        {D && fit && gap === 0 && D.lower < D.upper && (
          <DemoCallout tone="teal">
            The Selmer bound matches the analytic rank, but the search found points for only part of the Selmer group: the missing points have large height, or
            the gap is Sha.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.modp}>✓ a point over ℝ or ℚₚ (hover for the witness)</Key>
          <Key colour={INK.sha}>✗ the first place with no point</Key>
          <Key colour={INK.generator}>in the image of E(ℚ)</Key>
          <Key colour={INK.sha}>in Selmer, no point found</Key>
        </Legend>
        <DemoNote>
          Each d stands for the curve C<sub>d</sub>: N² = dM⁴ + aM²e² + (b/d)e⁴, which has a rational point exactly when d is the x-coordinate, up to squares, of a point of E.
          Local points are certified by an explicit (M, e) at which the quartic is a p-adic square; a ✗ means every residue class was ruled out. Select a row for
          the details.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
