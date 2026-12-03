'use client';

import React, { useState } from 'react';
import Link from 'next/link';

/**
 * Six theorems with one sentence between them.
 *
 * Take a structure. Partition it however you like. Once the structure is big
 * enough, one piece of the partition contains an intact copy of the pattern you
 * were trying to break up. The columns below are deliberately identical from
 * row to row — the repetition is the argument.
 */

interface Instance {
  id: string;
  structure: string;
  partition: string;
  survivor: string;
  threshold: string;
  thresholdNote: string;
  detail: React.ReactNode;
}

const INSTANCES: Instance[] = [
  {
    id: 'graph',
    structure: 'Edges of a complete graph',
    partition: 'Two colours',
    survivor: 'A triangle in one colour',
    threshold: '6',
    thresholdNote: 'vertices',
    detail: (
      <>
        Five people can be arranged so that no three are mutual friends and no
        three mutual strangers — the friendships form a pentagon and the
        non-friendships a pentagram, and neither shape holds a triangle. Add a
        sixth person and all 32,768 arrangements fail. Ramsey proved in 1930 that
        the same thing happens for every clique size, not just triangles.{' '}
        <Link
          href="/ramsey-theory/party-problem"
          className="text-module hover:underline"
        >
          The party problem
        </Link>{' '}
        is this row.
      </>
    ),
  },
  {
    id: 'schur',
    structure: 'The integers 1 to n',
    partition: 'Two colours',
    survivor: 'x + y = z in one colour',
    threshold: '5',
    thresholdNote: 'integers',
    detail: (
      <>
        Split 1, 2, 3, 4 into {'{1, 4}'} and {'{2, 3}'} and no colour class
        contains a sum of two of its own members. Add 5 and every split fails.
        Issai Schur proved this in 1916 while working on Fermat&rsquo;s last
        theorem modulo p — the theorem is a lemma, and it arrived fourteen years before
        Ramsey&rsquo;s.
      </>
    ),
  },
  {
    id: 'waerden',
    structure: 'The integers 1 to n',
    partition: 'Two colours',
    survivor: 'Three evenly spaced numbers in one colour',
    threshold: '9',
    thresholdNote: 'integers',
    detail: (
      <>
        Colour 1 through 8 as rose, rose, sky, sky, rose, rose, sky, sky and no
        arithmetic progression of length three is monochromatic. At 9 there is no
        escape. Van der Waerden proved in 1927 that this holds for any number of
        colours and any progression length; his bound grows faster than any tower
        of exponentials, and barely a handful of the resulting numbers have ever
        been computed.
      </>
    ),
  },
  {
    id: 'pythagoras',
    structure: 'The integers 1 to n',
    partition: 'Two colours',
    survivor: 'x² + y² = z² in one colour',
    threshold: '7,825',
    thresholdNote: 'integers',
    detail: (
      <>
        Pythagorean triples are sparse, so this one holds out for a very long
        time — and then stops, at exactly 7,825. The proof, found by a SAT solver
        in 2016, is a 200-terabyte certificate that no human will read. It is the
        same statement as the two rows above it, and the only one that needed a
        machine.
      </>
    ),
  },
  {
    id: 'geometry',
    structure: 'Points in the plane, no three in a line',
    partition: 'Convex or not, over every four points',
    survivor: 'Five points forming a convex pentagon',
    threshold: '9',
    thresholdNote: 'points',
    detail: (
      <>
        Erdős and Szekeres proved in 1935 that enough points in general position
        always contain a convex polygon of any size you name: 5 points force a
        convex quadrilateral, 9 force a pentagon, 17 force a hexagon — the last
        settled by computer in 2006, and nothing beyond it is known.{' '}
        <Link
          href="/ramsey-theory/happy-ending"
          className="text-module hover:underline"
        >
          The happy ending problem
        </Link>{' '}
        is this row, and it is where Szekeres rediscovered Ramsey&rsquo;s theorem
        without knowing it already existed.
      </>
    ),
  },
  {
    id: 'halesjewett',
    structure: 'Cells of an n-dimensional tic-tac-toe board',
    partition: 'Any number of colours',
    survivor: 'A full line in one colour',
    threshold: 'exists',
    thresholdNote: 'but unknown',
    detail: (
      <>
        Hales and Jewett proved in 1963 that for any board width and any number of
        players, there is a dimension high enough that a drawn game is impossible
        — somebody must complete a line. The theorem is the abstract core of
        everything above it: van der Waerden&rsquo;s theorem drops out as an
        immediate corollary. The dimensions it guarantees are, as usual,
        astronomically larger than anything anyone can compute.
      </>
    ),
  },
];

export function RamseyIsEverywhere() {
  const [open, setOpen] = useState<string | null>('graph');

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="hidden sm:grid grid-cols-12 gap-2 px-4 py-2 bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
        <div className="col-span-3">Structure</div>
        <div className="col-span-3">Partition</div>
        <div className="col-span-4">What survives intact</div>
        <div className="col-span-2 text-right">Big enough at</div>
      </div>

      {INSTANCES.map((instance) => {
        const expanded = open === instance.id;
        return (
          <div
            key={instance.id}
            className="border-t border-gray-100 dark:border-gray-700 first:border-t-0"
          >
            <button
              onClick={() => setOpen(expanded ? null : instance.id)}
              aria-expanded={expanded}
              className={`w-full text-left px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2 transition-colors ${
                expanded
                  ? 'bg-primary/10'
                  : 'hover:bg-muted/50'
              }`}
            >
              <div className="sm:col-span-3 text-xs font-medium text-foreground">
                {instance.structure}
              </div>
              <div className="sm:col-span-3 text-xs text-foreground/80">
                {instance.partition}
              </div>
              <div className="sm:col-span-4 text-xs text-foreground/80">
                {instance.survivor}
              </div>
              <div className="sm:col-span-2 sm:text-right">
                <span className="text-sm font-mono font-bold text-module">
                  {instance.threshold}
                </span>
                <span className="text-[10px] text-muted-foreground ml-1">
                  {instance.thresholdNote}
                </span>
              </div>
            </button>
            {expanded && (
              <div className="px-4 pb-4 -mt-1">
                <p className="text-xs text-foreground/80 leading-relaxed max-w-3xl">
                  {instance.detail}
                </p>
              </div>
            )}
          </div>
        );
      })}

      <div className="px-4 py-3 bg-muted/50 border-t border-gray-100 dark:border-gray-700">
        <p className="text-xs text-muted-foreground">
          Read the first three columns downward and every row says the same
          sentence. The fourth column is where all the difficulty lives: the
          theorems are one paragraph each, and the numbers they promise have
          almost never been found.
        </p>
      </div>
    </div>
  );
}
