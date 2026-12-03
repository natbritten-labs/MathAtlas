'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { erdosBound, firstMomentThreshold, formatFromLog2, superscript } from './expectation';
import { LabeledSlider } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * What the coin flip proves against what anyone can actually build.
 *
 * Two of the three curves here are concrete and are plotted honestly: the exact
 * first moment, and the quadratic-residue construction, whose clique number is
 * at most the square root of the number of vertices. The modern explicit
 * constructions are asymptotic statements with unspecified constants, so they
 * are tabulated rather than drawn — plotting a curve for them would be an
 * invention.
 */

const K_MIN = 4;
const K_MAX = 80;

interface Record_ {
  year: string;
  who: string;
  clique: string;
  shape: string;
  explicit: boolean;
  note: string;
}

const RECORDS: Record_[] = [
  {
    year: '1947',
    who: 'A coin flip (Erdős)',
    clique: 'K ≈ 2 log₂ N',
    shape: 'N = 2^(K/2)',
    explicit: false,
    note: 'Proves a colouring exists. Produces nothing you could write down or check.',
  },
  {
    year: '1955',
    who: 'Quadratic residues (Paley graphs)',
    clique: 'K ≈ √N',
    shape: 'N ≈ K²',
    explicit: true,
    note: 'Join x and y when x − y is a square mod p. Fully explicit, checkable by hand, and at K = 4 it is exactly optimal — the Paley graph on 17 vertices is why R(4,4) is 18.',
  },
  {
    year: '1981',
    who: 'Frankl and Wilson',
    clique: 'K = exp(O(√(log N · log log N)))',
    shape: 'quasi-polynomial in K',
    explicit: true,
    note: 'The first explicit family to beat every polynomial. Built from intersection theorems on set systems, not from graphs at all.',
  },
  {
    year: '2012',
    who: 'Barak, Rao, Shaltiel and Wigderson',
    clique: 'K = N^o(1)',
    shape: 'sub-polynomial',
    explicit: true,
    note: 'Randomness extractors enter the story: a graph that is hard to find becomes a function that is hard to predict.',
  },
  {
    year: '2016',
    who: 'Chattopadhyay and Zuckerman',
    clique: 'K = (log N)^O(1)',
    shape: 'N = 2^(K^Ω(1))',
    explicit: true,
    note: 'A two-source extractor for polylogarithmic entropy. Exponential in a power of K at last — the first explicit construction in the right shape.',
  },
  {
    year: '2023',
    who: 'Li',
    clique: 'K = (log N)^(1+o(1))',
    shape: 'the current record',
    explicit: true,
    note: 'Asymptotically within a lower-order factor of the coin flip. The constants are not written down, and for any k you might actually name, the coin flip still wins.',
  },
];

export function ConstructiveGap() {
  const [k, setK] = useState(30);

  const curves = useMemo(() => {
    const ks: number[] = [];
    for (let value = K_MIN; value <= K_MAX; value++) ks.push(value);
    return ks.map((value) => ({
      k: value,
      firstMoment: Math.log2(firstMomentThreshold(value)),
      erdos: value / 2,
      paley: 2 * Math.log2(value),
    }));
  }, []);

  const width = 660;
  const height = 250;
  const padLeft = 44;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 28;

  const yMax = Math.max(...curves.map((c) => c.firstMoment)) * 1.05;
  const xScale = (value: number) =>
    padLeft + ((value - K_MIN) / (K_MAX - K_MIN)) * (width - padLeft - padRight);
  const yScale = (value: number) =>
    padTop + (1 - value / yMax) * (height - padTop - padBottom);

  const line = (pick: (c: (typeof curves)[number]) => number) =>
    curves
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${xScale(c.k).toFixed(1)},${yScale(pick(c)).toFixed(1)}`)
      .join(' ');

  const at = curves[Math.min(curves.length - 1, Math.max(0, k - K_MIN))];
  const threshold = firstMomentThreshold(k);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-5">
      <div className="rounded-lg bg-muted/50 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          role="img"
          aria-label="Vertices guaranteed by a random colouring versus by an explicit construction"
        >
          {[0, 10, 20, 30, 40].filter((t) => t <= yMax).map((t) => (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={yScale(t)}
                y2={yScale(t)}
                className="stroke-gray-200 dark:stroke-gray-700"
              />
              <text
                x={padLeft - 6}
                y={yScale(t) + 3}
                textAnchor="end"
                fontSize={9}
                className="fill-gray-500 dark:fill-gray-400"
              >
                2<SvgMathText>{superscript(t)}</SvgMathText>
              </text>
            </g>
          ))}

          <path d={line((c) => c.firstMoment)} fill="none" strokeWidth={2.5} className="stroke-rose-500" />
          <path
            d={line((c) => c.erdos)}
            fill="none"
            strokeWidth={2}
            strokeDasharray="5 4"
            className="stroke-rose-400"
          />
          <path d={line((c) => c.paley)} fill="none" strokeWidth={2.5} className="stroke-sky-500" />

          <line
            x1={xScale(k)}
            x2={xScale(k)}
            y1={padTop}
            y2={height - padBottom}
            className="stroke-gray-400 dark:stroke-gray-500"
            strokeWidth={1}
          />
          <circle cx={xScale(k)} cy={yScale(at.firstMoment)} r={4} className="fill-rose-500" />
          <circle cx={xScale(k)} cy={yScale(at.paley)} r={4} className="fill-sky-500" />

          {[K_MIN, 20, 40, 60, K_MAX].map((t) => (
            <text
              key={t}
              x={xScale(t)}
              y={height - 12}
              textAnchor="middle"
              fontSize={9}
              className="fill-gray-500 dark:fill-gray-400"
            >
              {t}
            </text>
          ))}
          <text
            x={width - padRight}
            y={height - 2}
            textAnchor="end"
            fontSize={9}
            className="fill-gray-400 dark:fill-gray-500"
          >
            clique size k
          </text>
        </svg>
      </div>

      <LabeledSlider
        label="Clique size k"
        value={k}
        min={K_MIN}
        max={K_MAX}
        onValueChange={setK}
      />

      <div className="grid sm:grid-cols-3 gap-3">
        <Panel
          tone="rose"
          heading="A coin flip proves"
          value={formatFromLog2(Math.log2(threshold))}
          detail={`vertices can be two-coloured with no monochromatic ${k}-clique — and the proof shows you none of them`}
        />
        <Panel
          tone="rose"
          heading="Erdős published"
          value={formatFromLog2(Math.log2(erdosBound(k)))}
          detail="the closed form 2^(k/2), a deliberately loose reading of the same calculation"
        />
        <Panel
          tone="sky"
          heading="You can write down"
          value={Math.round(Math.pow(2, at.paley)).toLocaleString()}
          detail="vertices, using quadratic residues — a colouring you could check by hand"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted-foreground border-b border-border">
              <th className="py-2 pr-3 font-medium">Year</th>
              <th className="py-2 pr-3 font-medium">Construction</th>
              <th className="py-2 pr-3 font-medium">Clique size it avoids</th>
              <th className="py-2 font-medium">Explicit?</th>
            </tr>
          </thead>
          <tbody>
            {RECORDS.map((record) => (
              <tr
                key={record.year + record.who}
                className="border-b border-gray-100 dark:border-gray-800 align-top"
              >
                <td className="py-2 pr-3 font-mono text-muted-foreground">
                  <MathText>{record.year}</MathText>
                </td>
                <td className="py-2 pr-3">
                  <div className="text-foreground font-medium"><MathText>{record.who}</MathText></div>
                  <div className="text-muted-foreground mt-0.5"><MathText>{record.note}</MathText></div>
                </td>
                <td className="py-2 pr-3 font-mono text-foreground/80 whitespace-nowrap">
                  <MathText>{record.clique}</MathText>
                  <div className="text-[10px] text-muted-foreground"><MathText>{record.shape}</MathText></div>
                </td>
                <td className="py-2">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      record.explicit
                        ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                    }`}
                  >
                    {record.explicit ? 'yes' : 'no'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        Everything from 1981 onward is an asymptotic statement with constants
        nobody has written out, which is why only the two concrete curves are
        drawn. The honest summary is unchanged since 1947: name a k, ask for a
        colouring of a graph on 2<sup>k/2</sup> vertices with no monochromatic k-clique,
        and no one can hand you one — even though almost every colouring works.{' '}
        <span className="text-foreground/80">
          See also:{' '}
          <Link
            href="/sphere-packing/ellipsoid-gambit"
            className="text-violet-600 dark:text-violet-400 hover:underline"
          >
            the ellipsoid gambit
          </Link>
          , where averaging over lattices proves dense packings exist in every
          dimension and no explicit lattice comes close.
        </span>
      </p>
    </div>
  );
}

function Panel({
  tone,
  heading,
  value,
  detail,
}: {
  tone: 'rose' | 'sky';
  heading: string;
  value: string;
  detail: string;
}) {
  return (
    <div
      className={`rounded-lg p-3 ${
        tone === 'rose' ? 'bg-primary/10' : 'bg-sky-50 dark:bg-sky-900/20'
      }`}
    >
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        <MathText>{heading}</MathText>
      </div>
      <div
        className={`text-xl font-bold font-mono truncate ${
          tone === 'rose'
            ? 'text-module'
            : 'text-sky-600 dark:text-sky-400'
        }`}
      >
        <MathText>{value}</MathText>
      </div>
      <div className="text-[11px] text-foreground/80 leading-snug mt-1"><MathText>{detail}</MathText></div>
    </div>
  );
}
