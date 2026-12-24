'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { cellStatus, type CellReason } from '@/lib/hodge/cycles';
import { abelianDiamond, bettiNumbers, projectiveSpaceDiamond } from '@/lib/hodge/hodge-numbers';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Where the Hodge conjecture is known: a grid of cells by dimension n (rows) and codimension p
 * (columns). A cell is known for every smooth projective variety when p is 0, 1, n − 1 or n; the rest
 * is open in general. Clicking a cell explains it, with the room for Hodge classes computed for two
 * sample varieties; an examples switch marks special families known (or claimed) in open cells. Beside
 * the grid, the statement in one line, each piece clickable.
 */

const DIMS = [1, 2, 3, 4, 5, 6];
const LINK = 'text-primary underline underline-offset-2';

const REASONS: Record<CellReason, { short: string; body: string }> = {
  whole: {
    short: 'trivial: the variety itself',
    body: 'Codimension 0 is H⁰: the only classes are multiples of the class of X itself, and X is a subvariety of itself.',
  },
  points: {
    short: 'trivial: points',
    body: 'Codimension n is the top degree H²ⁿ, one-dimensional and spanned by the class of a single point. A point is a subvariety, so every class here is a multiple of an algebraic one.',
  },
  lefschetz: {
    short: 'Lefschetz (1,1) theorem, 1924',
    body: 'Codimension 1 is divisors. Lefschetz proved in 1924 that every integral class of type (1, 1) in H² is the class of a divisor, a combination of hypersurfaces of X. So here even the integral version holds.',
  },
  'hard-lefschetz': {
    short: 'hard Lefschetz, from divisors',
    body: 'Codimension n − 1 is curves. The hard Lefschetz theorem says cutting n − 2 times by a hyperplane gives an isomorphism from H² onto H²ⁿ⁻² that respects types and rational classes, and it carries the class of a divisor to the class of a curve (the divisor cut by n − 2 hyperplanes). With the divisor case, every rational (n − 1, n − 1) class is a rational combination of curves.',
  },
  open: {
    short: 'open in general',
    body: 'Neither Lefschetz theorem reaches this degree, and no general method is known that builds a subvariety from a rational class of type (p, p). The conjecture predicts that the subvarieties are always there; it is proved only for special families.',
  },
};

type Status = 'proved' | 'preprint' | 'claimed' | 'withdrawn';
const STATUS_LABEL: Record<Status, string> = {
  proved: 'proved',
  preprint: 'preprint, not yet refereed',
  claimed: 'claimed, with a Lean proof',
  withdrawn: 'withdrawn',
};
const STATUS_COLOUR: Record<Status, string> = {
  proved: INK.algebraic,
  preprint: INK.accent,
  claimed: INK.hodge,
  withdrawn: INK.muted,
};

interface Family {
  name: string;
  who: string;
  status: Status;
  /** which open cells (n, p) the family touches, within the grid */
  cells: (n: number, p: number) => boolean;
  detail: string;
}

const FAMILIES: Family[] = [
  {
    name: 'Cubic fourfolds',
    who: 'Zucker, 1977',
    status: 'proved',
    cells: (n, p) => n === 4 && p === 2,
    detail: 'Smooth cubic hypersurfaces in ℙ⁵: every rational (2, 2) class is algebraic.',
  },
  {
    name: 'Fourfolds covered by rational curves',
    who: 'Conte and Murre, 1978',
    status: 'proved',
    cells: (n, p) => n === 4 && p === 2,
    detail: 'Uniruled fourfolds, those swept out by rational curves.',
  },
  {
    name: 'All abelian fourfolds',
    who: 'Markman, 2025 (arXiv)',
    status: 'proved',
    cells: (n, p) => n === 4 && p === 2,
    detail:
      'Markman showed the Weil classes on abelian fourfolds of Weil type are algebraic, the last case needed for every abelian fourfold. Described as major progress by Voisin; see Where It Stands for its status.',
  },
  {
    name: 'Weil-type abelian fourfolds of discriminant 1, and their powers',
    who: 'Floccari and Fu, 2025 (published 2026)',
    status: 'proved',
    cells: (n, p) => n === 4 && p === 2,
    detail: 'A second, independent proof for these fourfolds, through hyper-Kähler varieties.',
  },
  {
    name: 'Hyper-Kähler varieties of generalised Kummer type',
    who: 'Floccari and Fu; Wen and Wen, 2026',
    status: 'preprint',
    cells: (n, p) => (n === 4 || n === 6) && p >= 2 && p <= n - 2,
    detail: 'Dimensions divisible by 4 in a preprint of October 2026, the remaining dimensions in two preprints of December 2026.',
  },
  {
    name: 'Abelian varieties with complex multiplication, every codimension',
    who: 'OpenAI, October 2026',
    status: 'claimed',
    cells: (n, p) => n >= 4 && p >= 2 && p <= n - 2,
    detail: 'A preprint released in October 2026, with a Lean formalisation of the main statement. Van Hoften and Sempliner have written their own version of the proof. None of it is refereed yet, and we found no completed outside re-run of the Lean proof.',
  },
  {
    name: 'Products of K3 surfaces',
    who: 'OpenAI, October 2026',
    status: 'withdrawn',
    cells: (n, p) => (n === 4 || n === 6) && p >= 2 && p <= n - 2,
    detail: 'Withdrawn on 6 October 2026, after a sign error in a supporting argument; the withdrawal notice does not assert that the statement is false.',
  },
];

type PieceId = 'variety' | 'every' | 'rational' | 'type' | 'combination' | 'subvarieties';

const PIECES: { id: PieceId; text: React.ReactNode }[] = [
  { id: 'variety', text: 'On a smooth projective variety,' },
  { id: 'every', text: 'every' },
  { id: 'rational', text: 'rational class' },
  { id: 'type', text: 'of type (p, p)' },
  { id: 'combination', text: 'is a rational combination' },
  { id: 'subvarieties', text: 'of classes of subvarieties.' },
];

const PIECE_TEXT: Record<PieceId, React.ReactNode> = {
  variety: (
    <>
      <strong>Smooth projective.</strong> X is cut out by polynomial equations in some projective space ℙ<sup>N</sup>, with no
      singular points. “Projective” is essential: for compact complex manifolds that are not algebraic the analogue fails (Zucker
      found complex tori where it does, in 1977), see{' '}
      <Link href="/hodge-conjecture/why-integers-fail" className={LINK}>
        Why Integers Are Not Enough
      </Link>
      .
    </>
  ),
  every: (
    <>
      <strong>Every.</strong> Not “many” or “the ones we can find”: every Hodge class of every smooth projective variety, in every
      codimension p. Divisors (p = 1) are done; the open cases begin at dimension 4 with p = 2.
    </>
  ),
  rational: (
    <>
      <strong>Rational class.</strong> A class in H<sup>2p</sup>(X, ℚ): a combination of holes with rational coefficients, so that
      its integrals over integer cycles are rational. Hodge first asked for integer coefficients, and that version is false (Atiyah
      and Hirzebruch, 1962), see{' '}
      <Link href="/hodge-conjecture/why-integers-fail" className={LINK}>
        Why Integers Are Not Enough
      </Link>
      .
    </>
  ),
  type: (
    <>
      <strong>Of type (p, p).</strong> Balanced: every form of type other than (p, p) integrates to zero over it. The second demo
      checks this for curves on E × E, where the only other types are (2, 0) and (0, 2). See{' '}
      <Link href="/hodge-conjecture/the-hodge-diamond" className={LINK}>
        The Hodge Diamond
      </Link>{' '}
      for where these classes live.
    </>
  ),
  combination: (
    <>
      <strong>A rational combination.</strong> A sum Σ q<sub>i</sub>[Z<sub>i</sub>] with rational numbers q<sub>i</sub>, possibly
      negative. One subvariety is not enough in general, and negative coefficients are allowed: the conjecture asks for the class,
      not for a single shape that traces it.
    </>
  ),
  subvarieties: (
    <>
      <strong>Classes of subvarieties.</strong> Closed subvarieties Z ⊂ X of codimension p (dimension n − p), themselves cut out by
      polynomial equations, possibly singular. Each traces a class [Z] in H<sup>2p</sup>(X, ℚ), and that class is always rational and
      of type (p, p): this direction is a theorem.
    </>
  ),
};

function GridCell({ n, p, selected, examples, onSelect }: { n: number; p: number; selected: boolean; examples: boolean; onSelect: () => void }) {
  const status = cellStatus(n, p);
  if (!status) return <div aria-hidden className="h-9" />;
  const marked = examples && !status.known && FAMILIES.some((f) => f.cells(n, p));
  const markColour = marked ? STATUS_COLOUR[FAMILIES.find((f) => f.cells(n, p) && f.status === 'proved')?.status ?? FAMILIES.find((f) => f.cells(n, p))!.status] : '';
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Dimension ${n}, codimension ${p}: ${status.known ? 'known for all varieties' : 'open in general'}`}
      className="relative h-9 rounded-md border text-xs font-medium transition-colors"
      style={{
        background: status.known ? 'rgba(232, 121, 249, 0.28)' : 'rgba(250, 204, 21, 0.06)',
        borderColor: selected ? INK.accent : status.known ? 'rgba(232, 121, 249, 0.6)' : 'rgba(250, 204, 21, 0.55)',
        borderWidth: selected ? 2 : 1,
        color: status.known ? INK.text : INK.hodge,
      }}
    >
      {status.known ? 'known' : 'open'}
      {marked && <span aria-hidden className="absolute right-1 top-1 h-2 w-2 rounded-full" style={{ background: markColour }} />}
    </button>
  );
}

export function TheConjectureStated() {
  const [cell, setCell] = useState<[number, number]>([4, 2]);
  const [examples, setExamples] = useState(false);
  const [piece, setPiece] = useState<PieceId>('rational');

  const [n, p] = cell;
  const status = cellStatus(n, p)!;
  const reason = REASONS[status.reason];
  const abelian = abelianDiamond(n);
  const hpp = abelian[p][p];
  const betti = bettiNumbers(abelian)[2 * p];
  const projective = projectiveSpaceDiamond(n)[p][p];
  const families = FAMILIES.filter((f) => f.cells(n, p));

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border lg:grid-cols-[3fr_2fr]">
        <div className="space-y-2 bg-card p-4">
          <div className="text-xs text-muted-foreground">codimension p of the subvarieties (classes in H<sup>2p</sup>) →</div>
          <div className="relative overflow-x-auto">
            <div className="grid min-w-[360px] gap-1" style={{ gridTemplateColumns: 'auto repeat(7, minmax(0, 1fr))' }}>
              <div className="pr-2 text-right text-[10px] leading-tight text-muted-foreground">n ↓ p →</div>
              {[0, 1, 2, 3, 4, 5, 6].map((q) => (
                <div key={q} className="text-center font-mono text-xs text-muted-foreground">
                  {q}
                </div>
              ))}
              {DIMS.map((d) => (
                <React.Fragment key={d}>
                  <div className="pr-2 text-right font-mono text-xs leading-9 text-muted-foreground">{d}</div>
                  {[0, 1, 2, 3, 4, 5, 6].map((q) => (
                    <GridCell key={q} n={d} p={q} selected={d === n && q === p} examples={examples} onSelect={() => setCell([d, q])} />
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="text-xs text-muted-foreground">↑ dimension n of the variety</div>
        </div>
        <div className="space-y-3 bg-card p-4">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">The Hodge conjecture</div>
          <p className="text-base leading-relaxed">
            {PIECES.map((pc, i) => (
              <React.Fragment key={pc.id}>
                <button
                  type="button"
                  onClick={() => setPiece(pc.id)}
                  aria-pressed={piece === pc.id}
                  className="rounded px-0.5 underline decoration-dotted underline-offset-4 transition-colors"
                  style={{
                    background: piece === pc.id ? 'rgba(34, 211, 238, 0.18)' : 'transparent',
                    color: pc.id === 'type' ? INK.hodge : pc.id === 'subvarieties' ? INK.algebraic : undefined,
                  }}
                >
                  {pc.text}
                </button>
                {i < PIECES.length - 1 ? ' ' : ''}
              </React.Fragment>
            ))}
          </p>
          <div className="rounded-lg border border-border/60 p-3 text-sm text-muted-foreground">{PIECE_TEXT[piece]}</div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.algebraic}>known for every smooth projective variety</Key>
          <Key colour={INK.hodge} dashed>
            open in general
          </Key>
          {examples && <span>dot: a special family is known or claimed there (colour by status)</span>}
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={examples} onPressedChange={setExamples} size="sm">
            Show special families
          </ToggleButton>
          <span className="text-xs text-muted-foreground">Click any cell.</span>
        </div>
        <DemoCallout tone={status.known ? 'fuchsia' : 'amber'}>
          <strong>
            Dimension {n}, codimension {p}: {reason.short}.
          </strong>{' '}
          The classes are in H<sup>{2 * p}</sup>, and the subvarieties that should trace them have dimension {n - p}. {reason.body}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(projective)} label={<>h<sup>p,p</sup> of ℙ<sup>{n}</sup> (a linear subspace traces it)</>} />
          <DemoStat value={String(betti)} label={<>b<sub>{2 * p}</sub> of an abelian {n}-fold</>} />
          <DemoStat value={String(hpp)} label={<>h<sup>p,p</sup> of an abelian {n}-fold: room for Hodge classes</>} tone="amber" />
          <DemoStat value={status.known ? 'known' : 'open'} label="for every variety of this dimension" tone={status.known ? 'fuchsia' : 'amber'} />
        </div>
        {examples && (
          <div className="space-y-2">
            {status.known ? (
              <p className="text-xs text-muted-foreground">This cell is known for every variety, so no special families are needed.</p>
            ) : families.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No special family in this list reaches this cell; dimension {n} has few results beyond the general ones above.
              </p>
            ) : (
              <ul className="space-y-2">
                {families.map((f) => (
                  <li key={f.name} className="rounded-lg border border-border/60 p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{f.name}</span>
                      <span className="text-xs text-muted-foreground">{f.who}</span>
                      <span className="rounded-full border px-2 py-0.5 text-[10px]" style={{ borderColor: STATUS_COLOUR[f.status], color: STATUS_COLOUR[f.status] }}>
                        {STATUS_LABEL[f.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{f.detail}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              A selection, not a complete list. See{' '}
              <Link href="/hodge-conjecture/where-it-stands" className={LINK}>
                Where It Stands
              </Link>{' '}
              for the full status with sources.
            </p>
          </div>
        )}
        <DemoNote>
          “Known” means proved for every smooth projective variety of that dimension, in that codimension; “open” means open in general,
          though special families are known. Both “rational” and “projective” are essential: with integer coefficients, or for compact
          complex manifolds that are not projective, the statement is false (see Why Integers Are Not Enough). The numbers
          h<sup>p,p</sup> and b<sub>2p</sub> are computed from the Hodge diamonds of ℙ<sup>n</sup> and of an abelian variety, h<sup>p,q</sup> =
          C(n, p)·C(n, q).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
