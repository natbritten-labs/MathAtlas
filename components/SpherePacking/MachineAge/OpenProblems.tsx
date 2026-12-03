'use client';

import React, { useMemo, useState } from 'react';
import {
  KISSING_RECORDS,
  LP_CEILING_EXPONENT,
  PACKING_RECORDS,
} from '@/lib/sphere-packing/constants';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// What is still open
// ---------------------------------------------------------------------------
// Six questions, each expandable, each answered with the actual state of the
// record books rather than a gesture at difficulty.
// ---------------------------------------------------------------------------

type Tone = 'open' | 'unknown' | 'central';

const TONE_CLASS: Record<Tone, string> = {
  open: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  unknown: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  central:
    'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
};

interface Problem {
  id: string;
  question: string;
  status: string;
  tone: Tone;
  teaser: string;
  body: React.ReactNode;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/50 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="font-mono text-sm text-foreground">{value}</div>
    </div>
  );
}

export function OpenProblems() {
  const [open, setOpen] = useState<string[]>(['dimension-four']);

  const toggle = (id: string) =>
    setOpen((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  const solvedDimensions = useMemo(
    () => PACKING_RECORDS.filter((r) => r.proven).map((r) => r.dimension),
    [],
  );
  const unsolvedPackings = useMemo(
    () => PACKING_RECORDS.filter((r) => !r.proven),
    [],
  );
  const unsolvedKissing = useMemo(
    () => KISSING_RECORDS.filter((k) => !k.proven),
    [],
  );
  const dimensionFour = PACKING_RECORDS.find((r) => r.dimension === 4);
  const kissingFour = KISSING_RECORDS.find((k) => k.dimension === 4);
  const kissingFive = KISSING_RECORDS.find((k) => k.dimension === 5);

  const problems: Problem[] = [
    {
      id: 'dimension-four',
      question: 'Is dimension 4 solved?',
      status: 'Open',
      tone: 'open',
      teaser:
        'No. The checkerboard lattice D₄ has led since the nineteenth century, and leading is not the same as winning.',
      body: (
        <div className="space-y-3">
          <p>
            D₄ fills{' '}
            <span className="font-mono">
              {dimensionFour ? dimensionFour.formula : 'π²/16'} ≈{' '}
              {dimensionFour ? (dimensionFour.density * 100).toFixed(2) : '61.69'}%
            </span>{' '}
            of four-dimensional space. Korkine and Zolotareff showed in the 1870s
            that no <em>lattice</em> does better, and there the matter has stood.
            A packing does not have to be a lattice, and ruling out every
            irregular arrangement is precisely the step that took Thomas Hales
            six years of computer-assisted work in dimension 3, and another
            twelve to formalise. No comparable programme exists for dimension 4.
          </p>
          <p>
            The strangeness is that the neighbouring question in the same
            dimension is finished. The kissing number in four dimensions is{' '}
            <span className="font-mono">{kissingFour?.lower}</span>, settled by
            Musin in 2003. How many spheres can touch one is known exactly; how
            densely they can be laid out is not known at all.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Stat label="Best known" value="D₄ (checkerboard)" />
            <Stat
              label="Density"
              value={
                dimensionFour
                  ? `${(dimensionFour.density * 100).toFixed(2)}%`
                  : '61.69%'
              }
            />
            <Stat label="Kissing number" value={`${kissingFour?.lower} — proven`} />
          </div>
        </div>
      ),
    },
    {
      id: 'order',
      question: 'Are the best high-dimensional packings ordered or disordered?',
      status: 'Genuinely unknown',
      tone: 'unknown',
      teaser:
        'Every solved dimension is won by a lattice. That may be an artefact of the dimensions being small enough to solve.',
      body: (
        <div className="space-y-3">
          <p>
            In dimensions {solvedDimensions.join(', ')} the optimal packing is a
            lattice, and in 8 and 24 it is a spectacularly symmetric one. It is
            tempting to read that as a law. It may instead be selection bias: the
            dimensions we can solve are the ones with enough structure to give a
            proof a handhold.
          </p>
          <p>
            The case for disorder is that no lattice construction has ever beaten
            the shape poly(n)·2<sup>−n</sup>, while purely random or greedy
            constructions reach essentially the same place with none of the
            symmetry. Torquato and Stillinger went further and conjectured that
            in high dimensions disordered packings are the densest there are.
            Nothing has confirmed or refuted it.
          </p>
          <p>
            Klartag&rsquo;s 2025 construction is evidence for the other side, and
            it is evidence of an unusual kind: the process is random — an
            ellipsoid grown by a stochastic rule — but what it produces at the end
            is a lattice. Order built by chance. Whether the true optimum in
            dimension 1,000 has any symmetry at all is completely open, and the
            answer determines what kind of object anyone should be hunting for.
          </p>
        </div>
      ),
    },
    {
      id: 'exponent-gap',
      question: 'Can the gap between 0.6044 and 1 be closed?',
      status: 'The central problem',
      tone: 'central',
      teaser:
        'The true exponent is known to lie between the 2026 ceiling and 1. Nobody can say which end it is nearer.',
      body: (
        <div className="space-y-3">
          <p>
            Densities are quoted as 2<sup>−c·n</sup>. Constructions give c ≈ 1;
            proofs give c ≥ {LP_CEILING_EXPONENT}. Everything in between is
            unknown, and the window is exponentially wide in n — in dimension
            1,000 it spans a factor of roughly 2<sup>377</sup>. Four centuries of
            work have not narrowed it to anything a physicist would call a range.
          </p>
          <p>
            The 2026 result changes the shape of the difficulty on the upper
            side. Because it pins the <em>exact</em> asymptotic limit of the
            linear programming method, it also proves that no refinement of that
            method — no cleverer test function, no better numerics — can push
            past {LP_CEILING_EXPONENT}. The most productive technique in the
            subject has been measured and found finite. Improving the upper bound
            again requires an idea that is not linear programming.
          </p>
          <p>
            The lower side has its own wall. Minkowski in 1905, Rogers in 1947,
            Ball in 1992, Klartag in 2025: four results, 120 years, and every one
            of them improved the polynomial prefactor while leaving the exponent
            at exactly 1. A construction with exponent below 1 would not be an
            improvement on this line of work. It would be a different subject.
          </p>
        </div>
      ),
    },
    {
      id: 'other-dimensions',
      question: 'What about dimensions 5, 6, 7 and 9 through 23?',
      status: 'All open',
      tone: 'open',
      teaser:
        'Champions exist in every one of them. Not a single champion has been proven optimal.',
      body: (
        <div className="space-y-3">
          <p>
            These are not blank dimensions. Each has a best known packing, most
            of them named after the lattice that achieves it, and several have
            been unbeaten for more than a century. What none of them has is a
            proof.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground text-left">
                  <th className="py-1 pr-3 font-medium">Dimension</th>
                  <th className="py-1 pr-3 font-medium">Best known</th>
                  <th className="py-1 pr-3 font-medium">Density</th>
                  <th className="py-1 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono text-foreground">
                {unsolvedPackings.map((r) => (
                  <tr
                    key={r.dimension}
                    className="border-t border-gray-100 dark:border-gray-800"
                  >
                    <td className="py-1 pr-3">{r.dimension}</td>
                    <td className="py-1 pr-3">{r.packing}</td>
                    <td className="py-1 pr-3">
                      {r.formula} ≈ {(r.density * 100).toFixed(2)}%
                    </td>
                    <td className="py-1 text-amber-600 dark:text-amber-400">
                      unproven
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Above 24 the record books thin out further: for most dimensions the
            best known packing is whatever falls out of a general construction,
            with nothing to recommend it except that nobody has done better.
          </p>
        </div>
      ),
    },
    {
      id: 'kissing',
      question: 'And the kissing numbers?',
      status: 'Open from 5 upward, apart from 8 and 24',
      tone: 'open',
      teaser:
        'How many spheres can touch one sphere. In five dimensions the answer is somewhere between 40 and 44.',
      body: (
        <div className="space-y-3">
          <p>
            This is the easiest question in the subject to state, and it is open
            almost everywhere. In dimension {kissingFive?.dimension} the answer is
            known only to lie between {kissingFive?.lower} and{' '}
            {kissingFive?.upper} — a gap of{' '}
            {(kissingFive?.upper ?? 0) - (kissingFive?.lower ?? 0)}, in a count of
            touching balls.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground text-left">
                  <th className="py-1 pr-3 font-medium">Dimension</th>
                  <th className="py-1 pr-3 font-medium">Constructed</th>
                  <th className="py-1 pr-3 font-medium">Proven ceiling</th>
                  <th className="py-1 font-medium">Gap</th>
                </tr>
              </thead>
              <tbody className="font-mono text-foreground">
                {unsolvedKissing.map((k) => (
                  <tr
                    key={k.dimension}
                    className="border-t border-gray-100 dark:border-gray-800"
                  >
                    <td className="py-1 pr-3">{k.dimension}</td>
                    <td className="py-1 pr-3">{k.lower.toLocaleString()}</td>
                    <td className="py-1 pr-3">{k.upper.toLocaleString()}</td>
                    <td className="py-1 text-rose-600 dark:text-rose-400">
                      {(k.upper - k.lower).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            The gaps widen with dimension exactly as the density gaps do, and for
            the same reason: constructions and proofs are chasing each other
            through a space where neither can see very far.
          </p>
        </div>
      ),
    },
    {
      id: 'magic-functions',
      question: 'Does the method that solved 8 and 24 go anywhere else?',
      status: 'No leads',
      tone: 'unknown',
      teaser:
        'The magic functions exist because of a coincidence in dimensions 8 and 24. No third coincidence is known.',
      body: (
        <div className="space-y-3">
          <p>
            The Cohn–Elkies linear programming bound is not usually sharp. In
            dimensions 8 and 24 it is exactly sharp, because Viazovska and her
            collaborators built the certifying functions out of modular forms
            tied to E₈ and the Leech lattice. Those objects are not generic. No
            other dimension is known to admit a magic function, and there is no
            programme for finding one.
          </p>
          <p>
            The 2026 result adds a sharp edge to this. Since the linear
            programming bound is now known to converge to exponent{' '}
            {LP_CEILING_EXPONENT} while constructions sit near 1, the method
            provably <em>cannot</em> be sharp in high dimensions. Dimensions 8
            and 24 are therefore not the first two entries in a pattern that
            continues. They are exceptions, and the technique that captured them
            has been shown to have a horizon.
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Six questions nobody can answer
        </span>
        <ActionButton
          onClick={() =>
            setOpen((current) =>
              current.length === problems.length
                ? []
                : problems.map((p) => p.id),
            )
          }
        >
          {open.length === problems.length ? 'Collapse all' : 'Expand all'}
        </ActionButton>
      </div>

      <ul className="divide-y divide-border">
        {problems.map((p) => {
          const isOpen = open.includes(p.id);
          return (
            <li key={p.id}>
              <button
                onClick={() => toggle(p.id)}
                aria-expanded={isOpen}
                className="w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 text-gray-400 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                    aria-hidden="true"
                  >
                    ▸
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {p.question}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide ${TONE_CLASS[p.tone]}`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {p.teaser}
                    </p>
                  </div>
                </div>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pl-11 text-sm text-foreground/80 space-y-3">
                  {p.body}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="px-4 py-3 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          Four hundred and fifteen years after Kepler, the densest packing of
          equal spheres is proven in exactly{' '}
          <strong>{solvedDimensions.length} dimensions</strong> —{' '}
          {solvedDimensions.slice(0, -1).join(', ')} and{' '}
          {solvedDimensions[solvedDimensions.length - 1]} — out of infinitely
          many. Every other dimension has a champion and no verdict. That is not
          a gap in the literature waiting to be tidied up; it is the honest state
          of one of the oldest questions in mathematics.
        </p>
      </div>
    </div>
  );
}
