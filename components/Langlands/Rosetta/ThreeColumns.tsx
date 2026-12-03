'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/langlands/arith';
import { getCurve, listPoints } from '@/lib/langlands/elliptic';
import { padicDigits, powerSeriesMod } from '@/lib/langlands/function-fields';
import { FONT, INK, disc, label, useCanvas } from '../shared/canvas';
import { MonodromyToy } from './MonodromyToy';
import { COLUMN, IDLE_CELL, panels, power } from './shared';

/**
 * Weil's Rosetta stone as a table of three columns that the reader steps
 * through row by row, with an illustration for the row in hand: places in
 * each column, local expansions, and a monodromy representation to play with.
 */

type Illustration = 'places' | 'local' | 'monodromy' | 'automorphic' | 'status';

interface Row {
  title: string;
  number: React.ReactNode;
  curve: React.ReactNode;
  surface: React.ReactNode;
  illustration: Illustration;
  /** Shown beside the monodromy toy. */
  caption?: React.ReactNode;
}

const ROWS: Row[] = [
  {
    title: 'The basic field',
    number: <>The rational numbers Q</>,
    curve: (
      <>
        F<sub>q</sub>(t): fractions of polynomials over a finite field
      </>
    ),
    surface: <>Meromorphic functions on a Riemann surface X</>,
    illustration: 'places',
  },
  {
    title: 'A place',
    number: <>A prime number p</>,
    curve: <>A point of the curve (on the line: an irreducible polynomial)</>,
    surface: <>A point of X</>,
    illustration: 'places',
  },
  {
    title: 'The local field',
    number: (
      <>
        The p-adic numbers Q<sub>p</sub>
      </>
    ),
    curve: (
      <>
        Laurent series F<sub>q</sub>((t))
      </>
    ),
    surface: <>Laurent series C((t))</>,
    illustration: 'local',
  },
  {
    title: 'The symmetry group',
    number: <>The Galois group of Q</>,
    curve: <>The Galois group of the function field: the arithmetic fundamental group of the curve</>,
    surface: (
      <>
        The fundamental group π<sub>1</sub>(X) of loops on the surface
      </>
    ),
    illustration: 'monodromy',
    caption: (
      <>
        Every loop that starts and ends at the base point is an element of the fundamental group; loops that can be
        deformed into each other count as the same element. Here the surface is a sphere with three points removed.
      </>
    ),
  },
  {
    title: 'Its local generator',
    number: <>Frobenius at p</>,
    curve: <>Frobenius at the point</>,
    surface: <>The loop running once around a point</>,
    illustration: 'monodromy',
    caption: (
      <>
        The loop running once around a puncture plays the part that Frobenius plays at a prime. The three punctures are
        the analogue of the ramified primes.
      </>
    ),
  },
  {
    title: 'The Galois side',
    number: <>A Galois representation</>,
    curve: <>An ℓ-adic local system on the curve</>,
    surface: <>A local system (a flat bundle) on X for the dual group</>,
    illustration: 'monodromy',
    caption: (
      <>
        A local system gives every loop a matrix, and composing loops multiplies the matrices. That is what a
        representation of the fundamental group is: the exact analogue of one matrix for every prime.
      </>
    ),
  },
  {
    title: 'The automorphic side',
    number: <>An automorphic form: a function on G(Q)\G(A)</>,
    curve: (
      <>
        A function on the F<sub>q</sub>-points of Bun<sub>G</sub>, the moduli space of G-bundles on the curve
      </>
    ),
    surface: (
      <>
        A D-module (or sheaf) on Bun<sub>G</sub> that is a Hecke eigensheaf
      </>
    ),
    illustration: 'automorphic',
  },
  {
    title: 'Status of the correspondence',
    number: <>Open in general; known in many cases</>,
    curve: (
      <>
        A theorem for GL<sub>n</sub>
      </>
    ),
    surface: <>The unramified geometric conjecture: proved in 2024</>,
    illustration: 'status',
  },
];

const HEADINGS = [
  { key: 'number' as const, title: 'Number fields', colour: COLUMN.number, soft: 'rgba(251, 191, 36, 0.12)' },
  { key: 'curve' as const, title: 'Curves over finite fields', colour: COLUMN.curve, soft: 'rgba(167, 139, 250, 0.14)' },
  { key: 'surface' as const, title: 'Riemann surfaces', colour: COLUMN.surface, soft: 'rgba(56, 189, 248, 0.12)' },
];

const BOLD = `700 ${FONT}`;

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

const PLACE_PRIMES = primesUpTo(53);
const PLACE_P = 13;
const PLACE_CURVE = getCurve('11a');
const LINE_MAX = 56;

function torusPoint(k: number): [number, number] {
  return [2 * Math.PI * ((k * 0.618034) % 1), 2 * Math.PI * ((k * 0.414214 + 0.1) % 1)];
}

function Places() {
  const [k, setK] = useState(5);
  const points = useMemo(
    () => listPoints(PLACE_CURVE.curve, PLACE_P).filter((P): P is { x: number; y: number } => P !== null),
    [],
  );
  const prime = PLACE_PRIMES[k];
  const point = points[k % points.length];

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const [a, b, c] = panels(width, height, 3, 3);

      // The primes on the number line.
      label(ctx, 'Primes', a.x + 12, a.y + 16, COLUMN.number, 'left', BOLD);
      const x = (n: number) => a.x + 14 + ((a.w - 28) * n) / LINE_MAX;
      const y = a.y + a.h / 2 + 6;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x(0), y);
      ctx.lineTo(x(LINE_MAX), y);
      ctx.stroke();
      for (let n = 1; n <= LINE_MAX; n++) disc(ctx, x(n), y, 1.2, INK.muted);
      for (const q of PLACE_PRIMES) {
        disc(ctx, x(q), y, q === prime ? 6.5 : 3.5, COLUMN.number);
        if (q <= 7 && q !== prime) label(ctx, String(q), x(q), y + 15, INK.dim, 'center');
      }
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x(prime), y, 10, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, `the prime ${prime}`, Math.min(Math.max(x(prime), a.x + 44), a.x + a.w - 44), y - 24, COLUMN.number, 'center', BOLD);

      // The points of a curve modulo 13.
      label(ctx, `${PLACE_CURVE.equation} modulo ${PLACE_P}`, b.x + 12, b.y + 16, COLUMN.curve, 'left', BOLD);
      const cell = Math.min((b.w - 28) / PLACE_P, (b.h - 50) / PLACE_P);
      const ox = b.x + (b.w - PLACE_P * cell) / 2;
      const oy = b.y + 32 + (b.h - 44 - PLACE_P * cell) / 2;
      ctx.fillStyle = IDLE_CELL;
      for (let i = 0; i < PLACE_P; i++) {
        for (let j = 0; j < PLACE_P; j++) ctx.fillRect(ox + i * cell + cell / 2 - 1, oy + j * cell + cell / 2 - 1, 2, 2);
      }
      const centre = (P: { x: number; y: number }): [number, number] => [
        ox + P.x * cell + cell / 2,
        oy + (PLACE_P - 1 - P.y) * cell + cell / 2,
      ];
      for (const P of points) disc(ctx, ...centre(P), P === point ? 6.5 : 3.5, COLUMN.curve);
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(...centre(point), 10, 0, 2 * Math.PI);
      ctx.stroke();

      // Points of a torus.
      label(ctx, 'A Riemann surface: a torus', c.x + 12, c.y + 16, COLUMN.surface, 'left', BOLD);
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2 + 10;
      const R = Math.min((c.w - 30) / 2.9, (c.h - 60) / 1.5);
      const r = 0.42 * R;
      const project = (u: number, v: number): [number, number] => {
        const ring = R + r * Math.cos(v);
        return [cx + ring * Math.cos(u), cy + 0.45 * ring * Math.sin(u) - 0.9 * r * Math.sin(v)];
      };
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        for (let j = 0; j <= 32; j++) {
          const [px, py] = project((2 * Math.PI * i) / 24, (2 * Math.PI * j) / 32);
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      for (let j = 0; j < 10; j++) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const [px, py] = project((2 * Math.PI * i) / 64, (2 * Math.PI * j) / 10);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      for (let i = 0; i < PLACE_PRIMES.length; i++) {
        disc(ctx, ...project(...torusPoint(i)), i === k ? 6.5 : 3, COLUMN.surface);
      }
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(...project(...torusPoint(k)), 10, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [k, points],
  );

  return (
    <div>
      <canvas
        ref={canvasRef}
        className="block h-[620px] w-full sm:h-[270px]"
        aria-label={`Three pictures of a place: the prime ${prime} on the number line, the point (${point.x}, ${point.y}) among the points of an elliptic curve modulo ${PLACE_P}, and a point on a torus.`}
      />
      <div className="space-y-4 border-t p-4">
        <LabeledSlider
          label="Choose a place in each column"
          value={k}
          displayValue={`place ${k + 1} of ${PLACE_PRIMES.length}`}
          min={0}
          max={PLACE_PRIMES.length - 1}
          onValueChange={(v) => setK(Math.round(v))}
        />
        <DemoCallout>
          The prime {prime}; the point ({point.x}, {point.y}) of the curve modulo {PLACE_P}; a point of the torus. In
          each column a place is somewhere an element of the field can be evaluated, can vanish, or can have a pole:
          the fraction 1/{prime} has a pole at the prime {prime} just as 1/(t − a) has a pole at the point t = a.
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          The middle picture shows only the points with both coordinates in the field of {PLACE_P} elements. Points with
          coordinates in larger fields are places too, grouped into the orbits of Frobenius. The surface on the right
          has infinitely many points; a few are marked.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Local fields
// ---------------------------------------------------------------------------

const FRACTIONS = [
  { id: 'minus-one', label: '−1', num: -1, den: 1 },
  { id: 'half', label: '1/2', num: 1, den: 2 },
  { id: 'third', label: '1/3', num: 1, den: 3 },
  { id: 'five-quarters', label: '5/4', num: 5, den: 4 },
];
const LOCAL_PRIMES = [5, 7, 11];
/** A modulus far larger than any coefficient shown, so the series below has its true whole-number coefficients. */
const BIG_PRIME = 1000003;

function terms(coefficients: readonly number[], base: string, separator: string): string {
  const parts = coefficients
    .map((c, i) => {
      if (c === 0) return '';
      if (i === 0) return String(c);
      const pow = power(base, i);
      return c === 1 && separator === '' ? pow : `${c}${separator}${pow}`;
    })
    .filter((part) => part !== '');
  return `${parts.join(' + ')} + …`;
}

function Local() {
  const [fraction, setFraction] = useState('third');
  const [p, setP] = useState(5);
  const { num, den, label: name } = FRACTIONS.find((x) => x.id === fraction) ?? FRACTIONS[0];
  const digits = useMemo(() => padicDigits(num, den, p, 7), [num, den, p]);
  const modular = useMemo(() => powerSeriesMod([1], [1, -1, -1], p, 9), [p]);
  const complex = useMemo(() => powerSeriesMod([1], [1, -1, -1], BIG_PRIME, 9), []);

  const cards = [
    {
      colour: COLUMN.number,
      heading: (
        <>
          In Q<sub>{p}</sub>: expand in powers of the prime {p}
        </>
      ),
      body: `${name} = ${terms(digits, String(p), '·')}`,
    },
    {
      colour: COLUMN.curve,
      heading: (
        <>
          In F<sub>{p}</sub>((t)): expand in powers of t, coefficients modulo {p}
        </>
      ),
      body: `1/(1 − t − t²) = ${terms(modular, 't', '')}`,
    },
    {
      colour: COLUMN.surface,
      heading: <>In C((t)): expand in powers of t, complex coefficients</>,
      body: `1/(1 − t − t²) = ${terms(complex, 't', '')}`,
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3" style={{ background: INK.background }}>
        {cards.map((card, i) => (
          <div key={i} className="min-w-0 rounded-lg border p-3" style={{ borderColor: card.colour, color: INK.text }}>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: card.colour }}>
              {card.heading}
            </div>
            <div className="mt-2 break-words font-mono text-sm">{card.body}</div>
          </div>
        ))}
      </div>
      <div className="space-y-4 border-t p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Number</span>
          <OptionGroup
            aria-label="Number to expand"
            options={FRACTIONS.map((x) => ({ value: x.id, label: x.label }))}
            value={fraction}
            onValueChange={setFraction}
          />
          <span className="text-xs text-muted-foreground">Prime</span>
          <OptionGroup
            aria-label="Prime"
            options={LOCAL_PRIMES.map((q) => ({ value: q, label: String(q) }))}
            value={p}
            onValueChange={setP}
          />
        </div>
        <DemoCallout>
          Near one place, everything can be expanded in powers of something that vanishes there: the prime p itself, or
          a coordinate t. A p-adic whole number is a power series in p with digits from 0 to p − 1, read from the units
          upwards. Add up the terms shown for {name}{den === 1 ? '' : `, multiply by ${den},`} and the result differs from{' '}
          {num < 0 ? `−${-num}` : num} only by a multiple of {power(p, 7)}.
        </DemoCallout>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The automorphic side and the status row
// ---------------------------------------------------------------------------

function Cards({ items }: { items: { colour: string; heading: string; body: React.ReactNode }[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3" style={{ background: INK.background }}>
      {items.map((item) => (
        <div key={item.heading} className="min-w-0 rounded-lg border p-3" style={{ borderColor: item.colour, color: INK.text }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: item.colour }}>
            {item.heading}
          </div>
          <div className="mt-2 text-sm leading-relaxed">{item.body}</div>
        </div>
      ))}
    </div>
  );
}

function Automorphic() {
  return (
    <Cards
      items={[
        {
          colour: COLUMN.number,
          heading: 'A function',
          body: (
            <>
              A very symmetric function, such as a modular form, that is an eigenfunction of every Hecke operator. Its
              eigenvalues are the numbers a<sub>p</sub> matched against Frobenius throughout this module.
            </>
          ),
        },
        {
          colour: COLUMN.curve,
          heading: 'A function, with geometry behind it',
          body: (
            <>
              The same kind of function, but now the set it lives on is the set of points of a geometric object: Bun
              <sub>G</sub>, which parametrises G-bundles on the curve. Hecke operators modify a bundle at one point of
              the curve.
            </>
          ),
        },
        {
          colour: COLUMN.surface,
          heading: 'A sheaf',
          body: (
            <>
              Over the complex numbers there are no points to count, so the function is replaced by a sheaf on Bun
              <sub>G</sub>. “Eigenfunction” becomes “eigensheaf”, and its eigenvalue is no longer a number but a
              local system: the object on the Galois side.
            </>
          ),
        },
      ]}
    />
  );
}

function Status() {
  return (
    <Cards
      items={[
        {
          colour: COLUMN.number,
          heading: 'Open in general',
          body: <>Known in many cases, among them the modularity of elliptic curves over Q, but far from complete.</>,
        },
        {
          colour: INK.match,
          heading: 'A theorem for GL(n)',
          body: (
            <>
              Drinfeld proved the correspondence for GL<sub>2</sub> in the 1970s and 80s, and Laurent Lafforgue for GL
              <sub>n</sub> in 2002. In 2018 Vincent Lafforgue went from the automorphic side to the Galois side for
              every reductive group.
            </>
          ),
        },
        {
          colour: INK.match,
          heading: 'Proved in 2024, unramified case',
          body: (
            <>
              The geometric Langlands conjecture, in its unramified form over the complex numbers, was proved by
              Gaitsgory and Raskin with Arinkin, Beraldo, Campbell, Chen, Faergeman, Lin and Rozenblyum: five papers,
              more than 800 pages. It does not settle the first column.
            </>
          ),
        },
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// The stone
// ---------------------------------------------------------------------------

export function ThreeColumns() {
  const [index, setIndex] = useState(0);
  const row = ROWS[index];

  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-3 border-b p-3">
        <ActionButton onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
          Previous row
        </ActionButton>
        <ActionButton primary onClick={() => setIndex((i) => Math.min(ROWS.length - 1, i + 1))} disabled={index === ROWS.length - 1}>
          Next row
        </ActionButton>
        <span className="text-sm font-semibold">
          Row {index + 1} of {ROWS.length}: {row.title}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-3" style={{ background: INK.background }} aria-live="polite">
        {HEADINGS.map((h) => (
          <div key={h.key} className="min-w-0 rounded-lg border p-3" style={{ borderColor: h.colour, background: h.soft, color: INK.text }}>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: h.colour }}>
              {h.title}
            </div>
            <div className="mt-1 text-sm">{row[h.key]}</div>
          </div>
        ))}
      </div>

      {row.illustration === 'places' && <Places />}
      {row.illustration === 'local' && <Local />}
      {row.illustration === 'monodromy' && <MonodromyToy caption={row.caption} />}
      {row.illustration === 'automorphic' && <Automorphic />}
      {row.illustration === 'status' && <Status />}

      <DemoControls>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr>
                <th className="px-2 py-2 font-normal text-muted-foreground" />
                {HEADINGS.map((h) => (
                  <th key={h.key} className="px-2 py-2 font-semibold" style={{ color: h.colour }}>
                    {h.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, i) => (
                <tr
                  key={r.title}
                  onClick={() => setIndex(i)}
                  className="cursor-pointer border-t align-top hover:bg-muted/50"
                >
                  <th scope="row" className="px-2 py-2 font-semibold">
                    <button type="button" aria-current={i === index} className="text-left underline-offset-2 hover:underline">
                      {i + 1}. {r.title}
                    </button>
                  </th>
                  {HEADINGS.map((h) => (
                    <td key={h.key} className="px-2 py-2" style={i === index ? { background: h.soft } : undefined}>
                      {r[h.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          Amber is the column of number fields, violet the column of curves over finite fields, sky the column of
          Riemann surfaces. Tap any row of the table, or step with the buttons, to light its three cells and bring up
          its illustration. Rows 4 to 6 share one toy: rose dots are the punctures, the sky path is the loop, and the
          matrix is exact whole-number arithmetic. The table compresses a great deal; each cell is an analogy with
          precise mathematics behind it, not an identity.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
