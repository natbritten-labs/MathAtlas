'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cx, type Complex } from '@/lib/hodge/lattice';
import {
  FIBRE_1, hodgeResidual, NEGATIVE_CLASS, negativeOmega, periodMatrix, plucker, orientation, searchHodgeClasses, selfIntersection, THETA_CLASS,
  type Class6, type Omega,
} from '@/lib/hodge/complex-tori';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ChainCanvas } from './ChainCanvas';
import { fmt, int, sci } from './format';

/**
 * Complex 2-tori ℂ²/Λ with period matrix (I | Ω). The reader picks a preset, edits the entries of Ω and
 * an integral class E = Σ e_ij T_ij; the chain Σ e_ij p_ij shows whether E is of type (1, 1). The library
 * searches every class with entries up to N for the (1,1) condition and reports the classes found, their
 * rank and squares, and whether a positive one exists (Riemann's condition for the torus to be algebraic).
 */

type PresetId = 'abelian' | 'product' | 'general' | 'negative';
type Link = 'none' | 'symmetric' | 'antisymmetric';

interface Preset {
  id: PresetId;
  name: string;
  omega: Omega;
  link: Link;
  featured: Class6;
}

const T1 = cx(0.2137, 1.1309);
const T2 = cx(-0.1819, 0.9437);
const W = cx(0.3271, 0.2846);

const PRESETS: Preset[] = [
  { id: 'abelian', name: 'Abelian surface (Ω symmetric)', omega: [[T1, W], [W, T2]], link: 'symmetric', featured: THETA_CLASS },
  { id: 'product', name: 'Product E × E′', omega: [[T1, cx(0)], [cx(0), T2]], link: 'symmetric', featured: FIBRE_1 },
  { id: 'general', name: 'General torus', omega: [[cx(0.137, 1.21), cx(0.311, 0.172)], [cx(-0.263, 0.094), cx(0.419, 0.887)]], link: 'none', featured: THETA_CLASS },
  {
    id: 'negative',
    name: 'One negative class',
    omega: negativeOmega(cx(0.271828, 1.1415926), cx(-0.1732, 0.9414213), cx(0.3162277, 0.2236068)),
    link: 'antisymmetric',
    featured: NEGATIVE_CLASS,
  },
];

type Entry = '11' | '12' | '21' | '22';
const ENTRY_INDEX: Record<Entry, [0 | 1, 0 | 1]> = { '11': [0, 0], '12': [0, 1], '21': [1, 0], '22': [1, 1] };
const ENTRY_LABEL: Record<Entry, string> = { '11': 'Ω₁₁', '12': 'Ω₁₂', '21': 'Ω₂₁', '22': 'Ω₂₂' };
const PAIR_LABELS = ['T₁₂', 'T₁₃', 'T₁₄', 'T₂₃', 'T₂₄', 'T₃₄'];
const BOUNDS = [2, 3, 4] as const;

const fmtC = (z: Complex, digits = 3) => {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const im = fmt(Math.abs(z.im), digits);
  return `${fmt(z.re, digits)} ${z.im < 0 && Number(im) !== 0 ? '−' : '+'} ${im}i`;
};

const fmtClass = (e: readonly number[]) => {
  const terms = e.map((c, k) => [c, PAIR_LABELS[k]] as const).filter(([c]) => c !== 0);
  if (!terms.length) return '0';
  return terms
    .map(([c, t], i) => {
      const size = Math.abs(c) === 1 ? '' : `${Math.abs(c)}`;
      return i === 0 ? `${c < 0 ? '−' : ''}${size}${t}` : ` ${c < 0 ? '−' : '+'} ${size}${t}`;
    })
    .join('');
};

const sameClass = (a: readonly number[], b: readonly number[]) => a.every((x, k) => x === b[k]) || a.every((x, k) => x === -b[k]);

function applyLink(o: Omega, link: Link): Omega {
  if (link === 'symmetric') return [[o[0][0], o[0][1]], [o[0][1], o[1][1]]];
  if (link === 'antisymmetric') return [[o[0][0], o[0][1]], [cx(-o[0][1].re || 0, -o[0][1].im || 0), o[1][1]]];
  return o;
}

export function WithoutAlgebra() {
  const [presetId, setPresetId] = useState<PresetId | 'custom'>('negative');
  const start = PRESETS[3];
  const [omega, setOmega] = useState<Omega>(start.omega);
  const [link, setLink] = useState<Link>(start.link);
  const [entry, setEntry] = useState<Entry>('12');
  const [bound, setBound] = useState<number>(3);
  const [e, setE] = useState<number[]>([...start.featured]);

  const P = useMemo(() => periodMatrix(omega), [omega]);
  const s = useMemo(() => orientation(P), [P]);
  const p = useMemo(() => (s === null ? null : plucker(P)), [P, s]);
  const search = useMemo(() => searchHodgeClasses(P, bound), [P, bound]);
  const residual = p ? hodgeResidual(e, p) : null;
  const closes = residual !== null && residual <= 1e-9;
  const square = s === null ? null : selfIntersection(e, s);

  const choose = (pr: Preset) => {
    setPresetId(pr.id);
    setOmega(pr.omega);
    setLink(pr.link);
    setE([...pr.featured]);
    setEntry(pr.link === 'antisymmetric' || pr.link === 'symmetric' ? '12' : '21');
  };

  const [ri, ci] = ENTRY_INDEX[entry];
  const value = omega[ri][ci];
  const linked = link !== 'none' && entry === '21';
  const edit = (part: 're' | 'im', v: number) => {
    const next: Omega = [[omega[0][0], omega[0][1]], [omega[1][0], omega[1][1]]];
    next[ri][ci] = part === 're' ? cx(v, value.im) : cx(value.re, v);
    setOmega(applyLink(next, link));
    setPresetId('custom');
  };
  const diagonal = entry === '11' || entry === '22';
  const detIm = omega[0][0].im * omega[1][1].im - omega[0][1].im * omega[1][0].im;

  const verdict = (() => {
    if (!search) return { tone: 'rose' as const, text: 'det Im Ω = 0: the four columns are dependent over ℝ and do not span a lattice, so there is no torus. Move a slider.' };
    const found = search.basis;
    if (search.positive) {
      const best = search.found.find((c) => c.square > 0);
      return {
        tone: 'fuchsia' as const,
        text: `A (1,1) class of positive square${best ? ` (${fmtClass(best.e)}, square ${best.square})` : ''} exists, so by Riemann’s conditions this torus is algebraic: an abelian surface. Here, as Lefschetz proved, every Hodge class in degree 2 is a combination of curves.`,
      };
    }
    if (found.length === 0)
      return {
        tone: 'amber' as const,
        text: `No (1,1) class with entries up to ${bound}. If there is none at all (true for most Ω), the torus has no curves whatever and no positive class: it is not algebraic, but it has no Hodge classes in degree 2 to explain either.`,
      };
    const negative = found.every((c) => c.square < 0) && search.gram.length === 1;
    const exactBuild = link === 'antisymmetric' && s === -1 && found.length === 1 && sameClass(found[0].e, NEGATIVE_CLASS);
    if (exactBuild)
      return {
        tone: 'amber' as const,
        text: `E = T₁₃ − T₂₄ is a Hodge class by construction (Ω₂₁ = −Ω₁₂ makes it pair to zero with dz₁ ∧ dz₂ exactly) and E·E = −2. The search finds no other with entries up to ${bound}, and for all but a thin set of Ω (a generic choice of the entries) there is no other at all. On such a torus E is the only Hodge class; every curve C on a 2-torus has C·C ≥ 0, so no curve has class kE for k ≠ 0, there are no curves, and E is a Hodge class that no combination of curves, with integer or rational coefficients, can reach: the analogue of the Hodge conjecture fails on this non-algebraic surface. At special values (a real Ω₁₂, say) further classes with larger entries can appear and the torus can even be algebraic; the search up to ${bound} cannot tell those apart.`,
      };
    if (negative)
      return {
        tone: 'amber' as const,
        text: `One (1,1) class found, of negative square, and nothing positive. If it is the only one, the torus is not algebraic and this Hodge class is the class of no curve; the search cannot rule out others with larger entries.`,
      };
    return {
      tone: 'amber' as const,
      text: `Hodge classes found, but no combination of them has positive square, so (if these are all) the torus is not algebraic. Classes of square 0 can be elliptic curves inside the torus; classes of negative square cannot be curves.`,
    };
  })();

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ChainCanvas p={p} e={e} closes={closes} />
        <div className="space-y-3 text-xs">
          <div>
            <p className="mb-1 text-muted-foreground">Period matrix (I | Ω): the columns λ₁, …, λ₄ span the lattice Λ in ℂ²</p>
            <div className="relative overflow-x-auto">
              <table className="font-mono tabular-nums">
                <tbody>
                  {[0, 1].map((r) => (
                    <tr key={r}>
                      {P[r].map((z, c) => (
                        <td key={c} className={`border border-border/40 px-2 py-1 ${c >= 2 && ENTRY_INDEX[entry][0] === r && ENTRY_INDEX[entry][1] === c - 2 ? 'bg-cyan-500/20' : ''}`}>
                          {c < 2 ? int(z.re) : fmtC(z, 3)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <p className="mb-1 text-muted-foreground">The class E = Σ e T (T₁₃ is the real 2-torus spanned by λ₁ and λ₃, and so on)</p>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 md:grid-cols-3 lg:grid-cols-6">
              {PAIR_LABELS.map((name, k) => (
                <div key={name} className="rounded border border-border/50 p-1 text-center">
                  <div style={{ color: SERIES[k % SERIES.length] }}>{name}</div>
                  <div className="flex items-center justify-center gap-1">
                    <button type="button" aria-label={`Decrease the coefficient of ${name}`} className="rounded px-1.5 hover:bg-muted" onClick={() => setE((v) => v.map((x, j) => (j === k ? Math.max(-3, x - 1) : x)))}>
                      −
                    </button>
                    <span className="w-5 font-mono tabular-nums">{int(e[k])}</span>
                    <button type="button" aria-label={`Increase the coefficient of ${name}`} className="rounded px-1.5 hover:bg-muted" onClick={() => setE((v) => v.map((x, j) => (j === k ? Math.min(3, x + 1) : x)))}>
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <DemoStat value={sci(residual)} label="|Σ e p| / (|e| |p|)" tone={closes ? 'amber' : 'rose'} />
            <DemoStat value={square === null ? '—' : int(square)} label="E·E" />
            <DemoStat value={residual === null ? '—' : closes ? 'yes' : 'no'} label="type (1, 1)?" tone={closes ? 'amber' : 'rose'} />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((pr) => (
            <ActionButton key={pr.id} onClick={() => choose(pr)} primary={presetId === pr.id}>
              {pr.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Edit</span>
          <OptionGroup options={(Object.keys(ENTRY_LABEL) as Entry[]).map((k) => ({ value: k, label: ENTRY_LABEL[k] }))} value={entry} onValueChange={setEntry} aria-label="Which entry of Ω to edit" />
          <span>Link:</span>
          <OptionGroup
            options={[
              { value: 'none', label: 'free' },
              { value: 'symmetric', label: 'Ω₂₁ = Ω₁₂' },
              { value: 'antisymmetric', label: 'Ω₂₁ = −Ω₁₂' },
            ]}
            value={link}
            onValueChange={(l: Link) => {
              setLink(l);
              setOmega((o) => applyLink(o, l));
              setPresetId('custom');
            }}
            aria-label="How the off-diagonal entries are tied together"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label={`Re ${ENTRY_LABEL[entry]}`} value={value.re} displayValue={fmt(value.re, 3)} min={-1} max={1} step={0.001} onValueChange={(v) => edit('re', v)} disabled={linked} />
          <LabeledSlider
            label={`Im ${ENTRY_LABEL[entry]}`}
            value={value.im}
            displayValue={fmt(value.im, 3)}
            min={diagonal ? 0.2 : -1}
            max={diagonal ? 2 : 1}
            step={0.001}
            onValueChange={(v) => edit('im', v)}
            disabled={linked}
          />
        </div>
        {linked && <p className="text-xs text-muted-foreground">Ω₂₁ is tied to Ω₁₂ by the link; edit Ω₁₂, or set the link to free.</p>}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Search classes with entries up to N =</span>
          <OptionGroup options={BOUNDS.map((n) => ({ value: n, label: `${n}` }))} value={bound} onValueChange={setBound} aria-label="Largest entry in the search" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={search ? search.rank : '—'} label={`rank of the (1,1) classes found (|e| ≤ ${bound})`} tone="amber" />
          <DemoStat value={search ? (search.positive ? 'yes' : 'no') : '—'} label="a class of positive square?" tone="fuchsia" />
          <DemoStat value={fmt(detIm, 3)} label="det Im Ω" />
          <DemoStat value={search?.nearestMiss ? sci(search.nearestMiss.residual) : '—'} label="closest miss among other classes" />
        </div>

        {search && search.found.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">(1,1) class found</th>
                  <th className="py-1 pr-3 font-normal">residual</th>
                  <th className="py-1 pr-3 font-normal">square E·E</th>
                  <th className="py-1 font-normal" />
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {search.found.slice(0, 8).map((c, k) => (
                  <tr key={k} className="border-t border-border/50">
                    <td className="py-1 pr-3" style={{ color: INK.hodge }}>
                      {fmtClass(c.e)}
                    </td>
                    <td className="py-1 pr-3">{sci(c.residual)}</td>
                    <td className="py-1 pr-3" style={{ color: c.square > 0 ? INK.algebraic : c.square < 0 ? INK.coexact : undefined }}>
                      {int(c.square)}
                    </td>
                    <td className="py-1">
                      <ActionButton onClick={() => setE([...c.e])}>Show</ActionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {search.found.length > 8 && <p className="mt-1 text-xs text-muted-foreground">…and {search.found.length - 8} more.</p>}
          </div>
        )}

        <DemoCallout tone={verdict.tone}>{verdict.text}</DemoCallout>
        <Legend>
          <Key colour="rgba(148, 163, 184, 0.6)">p, the integral of dz₁ ∧ dz₂ over each T</Key>
          <Key colour={SERIES[1]}>the chain e·p, head to tail</Key>
          <Key colour={INK.hodge}>closes: a Hodge class</Key>
          <Key colour={INK.coexact} dashed>
            the gap when it does not
          </Key>
        </Legend>
        <DemoNote>
          A class E = Σ e T is of type (1, 1), a Hodge class, exactly when Σ e p = 0, where p is the integral of dz₁ ∧ dz₂ over T. The search tries every
          class with entries up to N and keeps those with residual below 10⁻⁹: it finds classes with small coefficients and cannot prove that there are no
          others. Squares use the complex orientation (for Im Ω positive definite, E·E = −2(e₁₂e₃₄ − e₁₃e₂₄ + e₁₄e₂₃)). With the link Ω₂₁ = Ω₁₂ the class
          T₁₃ + T₂₄ stays exactly (1, 1) wherever the sliders go; with Ω₂₁ = −Ω₁₂ the class T₁₃ − T₂₄ does.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
