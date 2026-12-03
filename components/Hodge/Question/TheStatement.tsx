'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';
import {
  NAMED_DIAMONDS,
  bettiNumbers,
  curveDiamond,
  diamondRow,
  dimension,
  productDiamond,
  type Diamond,
} from '@/lib/hodge/hodge-numbers';
import { INK } from '../shared/canvas';

/**
 * The Hodge conjecture as a chain of five boxes: a variety, its holes of dimension 2p, their split by
 * type, the Hodge classes (rational and of type (p, p)), the algebraic classes. A variety selector fills
 * in the numbers from the Hodge diamond; clicking a box explains it and points to the lesson that builds
 * it. Below, the two inclusions: algebraic ⊆ Hodge (proved) and Hodge ⊆ algebraic (the conjecture).
 */

type VarietyId = 'elliptic' | 'product' | 'k3' | 'quintic';

interface Variety {
  id: VarietyId;
  name: string;
  short: string;
  diamond: Diamond;
  defaultP: number;
  /** a subvariety of dimension n − p for each p, whose class is algebraic */
  examples: string[];
}

const VARIETIES: Variety[] = [
  {
    id: 'elliptic',
    name: 'an elliptic curve E',
    short: 'Elliptic curve',
    diamond: curveDiamond(1),
    defaultP: 1,
    examples: ['the whole curve E', 'a single point of E'],
  },
  {
    id: 'product',
    name: 'a product E₁ × E₂ of two elliptic curves',
    short: 'E₁ × E₂',
    diamond: productDiamond(curveDiamond(1), curveDiamond(1)),
    defaultP: 1,
    examples: [
      'the whole surface',
      'the curves E₁ × point and point × E₂, the diagonal when E₁ = E₂, and graphs of maps between the curves',
      'a single point',
    ],
  },
  {
    id: 'k3',
    name: 'a quartic K3 surface in ℙ³',
    short: 'Quartic K3',
    diamond: NAMED_DIAMONDS.k3(),
    defaultP: 1,
    examples: ['the whole surface', 'a plane section (a curve of degree 4), and any lines or conics the surface contains', 'a single point'],
  },
  {
    id: 'quintic',
    name: 'the quintic threefold in ℙ⁴',
    short: 'Quintic threefold',
    diamond: NAMED_DIAMONDS.quinticThreefold(),
    defaultP: 2,
    examples: ['the whole threefold', 'a hyperplane section (a surface)', 'a line on the threefold (a general quintic has 2,875 of them)', 'a single point'],
  },
];

type BoxId = 'variety' | 'holes' | 'split' | 'hodge' | 'algebraic';

interface Explanation {
  title: string;
  body: string;
  lessons: { slug: string; title: string }[];
}

const EXPLAIN: Record<BoxId, Explanation> = {
  variety: {
    title: 'A shape cut out by equations',
    body: 'X is the set of common solutions of some polynomial equations in complex projective space, with no sharp points or crossings (smooth). Its complex dimension n means it looks, close up, like ℂⁿ, which is 2n real dimensions. Example: y² = x³ − x, completed at infinity, is a curve (n = 1) and a doughnut.',
    lessons: [
      { slug: 'the-question', title: 'Shapes Made of Equations (the first demo above)' },
      { slug: 'the-hodge-diamond', title: 'The Hodge Diamond' },
    ],
  },
  holes: {
    title: 'Holes of real dimension 2p',
    body: 'The cohomology group H^{2p}(X, ℚ) records the holes of real dimension 2p that X has, as a space of rational combinations; its dimension is the Betti number b_{2p}. Example: on a doughnut, b₁ = 2 (the loop round the tube and the loop round the hole) and b₂ = 1 (the whole surface).',
    lessons: [
      { slug: 'counting-holes', title: 'Counting Holes' },
      { slug: 'integrals-that-see-holes', title: 'Integrals That See Holes' },
    ],
  },
  split: {
    title: 'Each hole splits by type',
    body: 'Represent each class by its smoothest form (the harmonic one); then, because X is complex, the forms split into types (a, b) with a + b = 2p: a complex directions and b conjugate ones. The numbers h^{a,b} of each type add up to b_{2p}. This is the Hodge decomposition. Example: on a doughnut, the 2 loops give one form of type (1, 0) and one of type (0, 1).',
    lessons: [
      { slug: 'splitting-a-flow', title: 'Splitting a Flow in Three' },
      { slug: 'turning-by-a-right-angle', title: 'Turning by a Right Angle' },
      { slug: 'the-hodge-diamond', title: 'The Hodge Diamond' },
    ],
  },
  hodge: {
    title: 'Hodge classes: rational and balanced',
    body: 'A Hodge class is a rational class (a combination of holes with rational coefficients) that lies entirely in the balanced part, of type (p, p). The number h^{p,p} is the size of the room they can live in, not the number of Hodge classes: a rational class landing exactly in that room is a special event, and how many independent ones there are depends on the particular X.',
    lessons: [
      { slug: 'the-hodge-diamond', title: 'The Hodge Diamond' },
      { slug: 'hodge-classes-are-rare', title: 'Hodge Classes Are Rare' },
    ],
  },
  algebraic: {
    title: 'Algebraic classes: cut out by equations',
    body: 'A subvariety Z of X of dimension n − p, itself cut out by equations, fills out a hole of real dimension 2(n − p) and so defines a class in H^{2p}(X, ℚ). Rational combinations of such classes are the algebraic classes. They are always Hodge classes, an easy theorem.',
    lessons: [
      { slug: 'algebraic-cycles', title: 'Cycles Cut Out by Equations' },
      { slug: 'the-lefschetz-theorem', title: 'The Case Lefschetz Proved' },
    ],
  },
};

const BOX_ORDER: BoxId[] = ['variety', 'holes', 'split', 'hodge', 'algebraic'];

const LINK = 'text-primary underline underline-offset-2';

/** What is known for this variety and this p. */
function status(n: number, p: number): string {
  if (p === 0 || p === n)
    return `For p = ${p} the statement is easy: H^{${2 * p}} is spanned by the class of ${p === 0 ? 'X itself' : 'a point'}, which is algebraic.`;
  if (p === 1) return 'For p = 1 the conjecture is a theorem: Lefschetz’s (1, 1) theorem (1924).';
  if (p === n - 1) return `For p = n − 1 = ${p} it follows from the case p = 1 by the hard Lefschetz theorem.`;
  return 'This case is open in general.';
}

export function TheStatement() {
  const [vid, setVid] = useState<VarietyId>('product');
  const variety = VARIETIES.find((v) => v.id === vid)!;
  const n = dimension(variety.diamond);
  const [pByVariety, setPByVariety] = useState<Record<VarietyId, number>>(
    () => Object.fromEntries(VARIETIES.map((v) => [v.id, v.defaultP])) as Record<VarietyId, number>,
  );
  const p = pByVariety[vid];
  const [open, setOpen] = useState<BoxId>('hodge');

  const betti = useMemo(() => bettiNumbers(variety.diamond), [variety]);
  const row = useMemo(() => diamondRow(variety.diamond, 2 * p), [variety, p]);
  const hpp = variety.diamond[p][p];
  const b2p = betti[2 * p];

  const values: Record<BoxId, { headline: string; detail: string }> = {
    variety: { headline: `n = ${n}`, detail: `${variety.short}: complex dimension ${n}, real dimension ${2 * n}` },
    holes: { headline: `b_{${2 * p}} = ${b2p}`, detail: `H^{${2 * p}}(X, ℚ) has dimension ${b2p}` },
    split: {
      headline: row.map((e) => String(e.value)).join(' + ') + ` = ${b2p}`,
      detail: row.map((e) => `h^{${e.p},${e.q}}`).join(' + '),
    },
    hodge: { headline: `room h^{${p},${p}} = ${hpp}`, detail: `rational classes of type (${p}, ${p})` },
    algebraic: { headline: `dimension ${n - p}`, detail: `e.g. ${variety.examples[p]}` },
  };

  const pOptions = Array.from({ length: n + 1 }, (_, k) => ({ value: k, label: `p = ${k}` }));
  const ex = EXPLAIN[open];

  return (
    <DemoFrame>
      <div className="space-y-4 bg-[#0a0a1a] p-4">
        <ol className="grid gap-2 md:grid-cols-5" aria-label="The Hodge conjecture in five steps">
          {BOX_ORDER.map((id, i) => {
            const active = open === id;
            const colour = id === 'hodge' ? INK.hodge : id === 'algebraic' ? INK.algebraic : INK.accent;
            return (
              <li key={id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpen(id)}
                  aria-pressed={active}
                  className="flex h-full w-full flex-col gap-1 rounded-lg border p-3 text-left transition-colors"
                  style={{
                    borderColor: active ? colour : 'rgba(148, 163, 184, 0.3)',
                    background: active ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.6)',
                  }}
                >
                  <span className="text-[10px] uppercase tracking-wide" style={{ color: colour }}>
                    {i + 1}. {EXPLAIN[id].title}
                  </span>
                  <span className="font-mono text-base font-bold text-slate-100">
                    <MathText>{values[id].headline}</MathText>
                  </span>
                  <span className="text-xs text-slate-400">
                    <MathText>{values[id].detail}</MathText>
                  </span>
                </button>
                {i < BOX_ORDER.length - 1 && (
                  <span aria-hidden className="pointer-events-none absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 text-slate-500 md:-right-2 md:bottom-auto md:left-auto md:top-1/2 md:translate-x-0 md:-translate-y-1/2">
                    <span className="md:hidden">↓</span>
                    <span className="hidden md:inline">→</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <Inclusions p={p} b2p={b2p} hpp={hpp} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={VARIETIES.map((v) => ({ value: v.id, label: v.short }))}
            value={vid}
            onValueChange={setVid}
            aria-label="Variety"
          />
          <OptionGroup
            options={pOptions}
            value={p}
            onValueChange={(k) => setPByVariety((old) => ({ ...old, [vid]: k }))}
            aria-label="Which p"
          />
        </div>
        <div className="rounded-lg border p-3 text-sm">
          <div className="font-semibold">{ex.title}</div>
          <p className="mt-1 text-muted-foreground">
            <MathText>{ex.body}</MathText>
          </p>
          <p className="mt-2 text-xs">
            Built in:{' '}
            {ex.lessons.map((l, i) => (
              <React.Fragment key={l.slug}>
                {i > 0 && ', '}
                <Link href={`/hodge-conjecture/${l.slug}`} className={LINK}>
                  {l.title}
                </Link>
              </React.Fragment>
            ))}
          </p>
        </div>
        <DemoCallout tone="amber">
          {`For ${variety.name} and p = ${p}: H^{${2 * p}}(X, ℚ) has dimension ${b2p}, of which the balanced part has dimension h^{${p},${p}} = ${hpp}. Hodge classes are the rational classes inside that part. ${status(n, p)}`}
        </DemoCallout>
        <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <StatusCell tone="proved" title="p = 1">
            Proved: Lefschetz, 1924
          </StatusCell>
          <StatusCell tone="proved" title="p = n − 1, so every X of dimension ≤ 3">
            Proved, from p = 1 by hard Lefschetz
          </StatusCell>
          <StatusCell tone="proved" title="All abelian fourfolds">
            Proved, 2025
          </StatusCell>
          <StatusCell tone="open" title="In general">
            Open: a Clay Millennium Prize problem since 2000
          </StatusCell>
        </div>
        <DemoNote>
          The numbers come from the Hodge diamond of each variety, computed in the module’s library (Künneth’s formula for the
          product, Griffiths’ count for the hypersurfaces). All four varieties here have dimension at most 3, where the
          conjecture is a theorem; the open cases begin in dimension 4. h<sup>p,p</sup> is the room, not a count of Hodge
          classes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function StatusCell({ tone, title, children }: { tone: 'proved' | 'open'; title: string; children: React.ReactNode }) {
  const colour = tone === 'proved' ? INK.harmonic : INK.hodge;
  return (
    <div className="rounded-md border p-2" style={{ borderColor: colour }}>
      <div className="font-semibold" style={{ color: colour }}>
        {title}
      </div>
      <div className="text-muted-foreground">{children}</div>
    </div>
  );
}

/** Nested regions: all rational classes ⊇ Hodge classes ⊇ algebraic classes, with the two inclusions labelled. */
function Inclusions({ p, b2p, hpp }: { p: number; b2p: number; hpp: number }) {
  return (
    <svg
      viewBox="0 0 440 262"
      className="mx-auto h-auto w-full max-w-[560px]"
      role="img"
      aria-label="Algebraic classes sit inside the Hodge classes, which sit inside all rational classes. That algebraic classes are Hodge classes is proved; that every Hodge class is algebraic is the conjecture, and open."
    >
      <defs>
        <marker id="q-arrow-proved" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={INK.harmonic} />
        </marker>
        <marker id="q-arrow-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={INK.hodge} />
        </marker>
      </defs>
      <rect x="6" y="6" width="428" height="250" rx="14" fill="rgba(34, 211, 238, 0.06)" stroke={INK.accent} strokeWidth="1.5" />
      <text x="18" y="28" fill={INK.accent} fontSize="13">
        <SvgMathText>{`H^{${2 * p}}(X, ℚ): all rational classes, dimension ${b2p}`}</SvgMathText>
      </text>
      <rect x="18" y="42" width="262" height="202" rx="12" fill="rgba(250, 204, 21, 0.08)" stroke={INK.hodge} strokeWidth="1.5" />
      <text x="30" y="64" fill={INK.hodge} fontSize="13">
        <SvgMathText>{`Hodge classes, inside h^{${p},${p}} = ${hpp}`}</SvgMathText>
      </text>
      <rect x="34" y="96" width="122" height="88" rx="10" fill="rgba(232, 121, 249, 0.14)" stroke={INK.algebraic} strokeWidth="1.5" />
      <text x="95" y="136" fill={INK.algebraic} fontSize="13" textAnchor="middle">
        algebraic
      </text>
      <text x="95" y="153" fill={INK.algebraic} fontSize="13" textAnchor="middle">
        classes
      </text>
      {/* algebraic ⊆ Hodge: proved */}
      <path d="M 158 120 C 190 110, 214 104, 246 100" fill="none" stroke={INK.harmonic} strokeWidth="2" markerEnd="url(#q-arrow-proved)" />
      <text x="170" y="94" fill={INK.harmonic} fontSize="12">
        ⊆ proved
      </text>
      {/* Hodge ⊆ algebraic: the conjecture */}
      <path d="M 262 218 C 232 232, 190 216, 150 186" fill="none" stroke={INK.hodge} strokeWidth="2" strokeDasharray="6 5" markerEnd="url(#q-arrow-open)" />
      <text x="292" y="112" fill={INK.hodge} fontSize="12.5">
        the conjecture:
      </text>
      <text x="292" y="130" fill={INK.hodge} fontSize="12.5">
        every Hodge class
      </text>
      <text x="292" y="148" fill={INK.hodge} fontSize="12.5">
        is algebraic?
      </text>
      <text x="292" y="170" fill={INK.hodge} fontSize="12.5" fontWeight="bold">
        open
      </text>
    </svg>
  );
}
