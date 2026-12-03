'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Four hundred years of a one-sentence claim
// ---------------------------------------------------------------------------
// Kepler asserted it in 1611 in a pamphlet about snowflakes and offered no
// argument. Gauss removed the easy half in 1831. Hilbert put it on the list in
// 1900. Fejes Tóth turned it into a finite calculation in 1953. Hales ran that
// calculation in 1998 — and then spent eleven more years making a machine
// check every line of it, because the referees could not.
// ---------------------------------------------------------------------------

type Phase = 'open' | 'unverified' | 'settled';

interface Event {
  year: number;
  title: string;
  who: string;
  tag: string;
  /** The status of the conjecture immediately after this event. */
  status: string;
  phase: Phase;
  summary: string;
  detail: string;
  stat?: { value: string; label: string };
}

const EVENTS: Event[] = [
  {
    year: 1611,
    title: 'A New Year’s present',
    who: 'Johannes Kepler',
    tag: 'The conjecture',
    status: 'Open — and not yet recognised as a problem',
    phase: 'open',
    summary:
      'Kepler publishes Strena Seu de Nive Sexangula — “On the Six-Cornered Snowflake” — a pamphlet of about twenty pages written as a New Year’s gift for his patron Johannes Matthäus Wackher von Wackenfels.',
    detail:
      'The pamphlet asks why snowflakes always have six corners, and on the way through pomegranate seeds, honeycomb and stacked cannonballs it states, without a shred of argument, that the grocer’s arrangement “will be the tightest possible, so that in no other arrangement could more pellets be stuffed into the same container.” The whole claim is one sentence long. It would take 387 years to justify it.',
    stat: { value: '1 sentence', label: 'the entire argument' },
  },
  {
    year: 1831,
    title: 'The regular half falls',
    who: 'Carl Friedrich Gauss',
    tag: 'Partial result',
    status: 'Open for irregular packings',
    phase: 'open',
    summary:
      'In a review of Ludwig August Seeber’s book on ternary quadratic forms, Gauss proves that no lattice packing of equal spheres beats the face-centred cubic arrangement.',
    detail:
      'A lattice packing repeats perfectly in every direction, and for those the density question becomes a question about quadratic forms — territory Gauss owned. What survives is the hard half: an optimal packing is not required to be a lattice, or to repeat at all. Ruling out every irregular, patternless, locally ingenious arrangement is a different order of problem, and it is the one that stayed open.',
    stat: { value: '167 more years', label: 'to remove the word “lattice”' },
  },
  {
    year: 1900,
    title: 'Hilbert’s eighteenth problem',
    who: 'David Hilbert',
    tag: 'Made famous',
    status: 'Open, and now official',
    phase: 'open',
    summary:
      'At the International Congress of Mathematicians in Paris, Hilbert names the problems he believes should shape the coming century. The third part of the eighteenth asks how to arrange solids in space as densely as possible, naming spheres explicitly.',
    detail:
      'Hilbert’s list is what turned a remark in a snowflake pamphlet into a standing public challenge. It also set the tone for the next hundred years: everyone agreed the answer was the cannonball stack, and nobody could prove it. The list itself is why the eventual proof arrived under so much scrutiny.',
    stat: { value: 'No. 18', label: 'of twenty-three problems' },
  },
  {
    year: 1953,
    title: 'A finite calculation, if an enormous one',
    who: 'László Fejes Tóth',
    tag: 'A route to a proof',
    status: 'Open, with a plan',
    phase: 'open',
    summary:
      'Fejes Tóth shows that the conjecture can be reduced to a minimisation over finitely many configurations of a sphere together with its immediate neighbours — and remarks that a computer might one day be able to carry it out.',
    detail:
      'This is the pivot of the whole story. An infinite optimisation over all conceivable arrangements becomes a finite, local one: control what happens around a single sphere and its neighbours, and the global claim follows. The reduction was correct and the calculation was hopeless by hand. Fejes Tóth wrote it down anyway, and named the machine that would be needed before it existed.',
    stat: { value: 'Finite', label: 'but far beyond any human' },
  },
  {
    year: 1998,
    title: 'Hales announces a proof',
    who: 'Thomas Hales, with Samuel Ferguson',
    tag: 'Proof announced',
    status: 'Proved — if every computation is right',
    phase: 'unverified',
    summary:
      'Following Fejes Tóth’s strategy, Hales and his student Samuel Ferguson break the space of local arrangements into thousands of cases and dispatch each one with a computer-checked bound. The announcement comes in August 1998, 387 years after the pamphlet.',
    detail:
      'The written argument runs past 250 pages. Behind it sit roughly 100,000 linear programming problems and about three gigabytes of computer output — every byte of it load-bearing. Nothing about the proof is decorative computation: remove the machine and there is no theorem. That is exactly what made it so difficult to referee.',
    stat: { value: '≈ 3 GB', label: 'of computer output' },
  },
  {
    year: 2005,
    title: '“99% certain”',
    who: 'Annals of Mathematics, referees led by Gábor Fejes Tóth',
    tag: 'Published with a caveat',
    status: 'Published, not fully verified',
    phase: 'unverified',
    summary:
      'After four years of work, a panel of twelve referees reports that it is “99% certain” the proof is correct — but that it cannot certify the computer calculations, because checking them by hand is not humanly possible.',
    detail:
      'The panel was chaired by Gábor Fejes Tóth, son of the man who devised the strategy in 1953. The Annals published the theoretical part with the referees’ hesitancy attached, an almost unheard-of qualification for a journal of that standing. The episode is the cleanest statement of the problem machine-assisted proof creates: the argument was almost certainly right, and no human being could confirm it.',
    stat: { value: '12 referees, 4 years', label: 'and no certificate' },
  },
  {
    year: 2014,
    title: 'Flyspeck finishes',
    who: 'Thomas Hales and around twenty collaborators',
    tag: 'Formally verified',
    status: 'Settled — checked from the axioms',
    phase: 'settled',
    summary:
      'Hales’ response to the referees was to remove human checking altogether. The Flyspeck project, begun in 2003, restates the entire proof inside the proof assistants HOL Light and Isabelle, where every step is verified mechanically from the axioms. The last obligation closed on 10 August 2014.',
    detail:
      'Formalising the proof meant rebuilding the geometry, the case analysis and every numerical bound in a language a machine can check without trusting anyone’s judgement — including Hales’. It took eleven years and thousands of processor-hours, and the formal proof was published in 2017. The Kepler conjecture became a theorem in the strictest sense available: no step in it is taken on anybody’s authority.',
    stat: { value: '11 years', label: 'to formalise what was already believed' },
  },
];

const START_YEAR = 1600;
const END_YEAR = 2035;
const WIDTH = 1000;
const AXIS_Y = 66;

const PHASE_BANDS: Array<{ from: number; to: number; phase: Phase; label: string }> = [
  { from: 1611, to: 1998, phase: 'open', label: '387 years open' },
  { from: 1998, to: 2014, phase: 'unverified', label: 'proved, unverified' },
  { from: 2014, to: END_YEAR, phase: 'settled', label: 'formally verified' },
];

const PHASE_FILL: Record<Phase, string> = {
  open: '#f59e0b',
  unverified: '#a78bfa',
  settled: '#10b981',
};

const PHASE_CHIP: Record<Phase, string> = {
  open: 'bg-amber-500 text-white',
  unverified: 'bg-primary text-primary-foreground',
  settled: 'bg-emerald-600 text-white',
};

function toX(year: number): number {
  return ((year - START_YEAR) / (END_YEAR - START_YEAR)) * WIDTH;
}

export function ProofTimeline() {
  const [year, setYear] = useState(EVENTS[EVENTS.length - 1].year);

  const activeIndex = useMemo(() => {
    let index = 0;
    for (let k = 0; k < EVENTS.length; k++) {
      if (EVENTS[k].year <= year) index = k;
    }
    return index;
  }, [year]);

  const active = EVENTS[activeIndex];
  const elapsed = active.year - EVENTS[0].year;

  const step = useCallback((delta: number) => {
    setYear((current) => {
      let index = 0;
      for (let k = 0; k < EVENTS.length; k++) {
        if (EVENTS[k].year <= current) index = k;
      }
      const next = Math.min(EVENTS.length - 1, Math.max(0, index + delta));
      return EVENTS[next].year;
    });
  }, []);

  const decades = useMemo(() => {
    const ticks: number[] = [];
    for (let y = 1600; y <= 2000; y += 50) ticks.push(y);
    return ticks;
  }, []);

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border">
        <span className="text-sm font-mono text-muted-foreground">
          The Kepler conjecture, 1611 – 2014
        </span>
        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${PHASE_CHIP[active.phase]}`}>
          {active.phase === 'open'
            ? 'Open problem'
            : active.phase === 'unverified'
              ? 'Proved, unverified'
              : 'Formally verified'}
        </span>
      </div>

      <div className="p-4 space-y-3">
        <svg
          viewBox={`0 0 ${WIDTH} 120`}
          className="w-full h-auto overflow-visible"
          role="group"
          aria-label="Timeline of the Kepler conjecture"
        >
          {/* Phase bands */}
          {PHASE_BANDS.map((band) => (
            <rect
              key={band.from}
              x={toX(band.from)}
              y={AXIS_Y + 6}
              width={toX(band.to) - toX(band.from)}
              height={7}
              rx={3}
              fill={PHASE_FILL[band.phase]}
              opacity={year >= band.from ? 0.85 : 0.2}
            />
          ))}

          {/* Axis and half-century ticks */}
          <line
            x1={0}
            x2={WIDTH}
            y1={AXIS_Y}
            y2={AXIS_Y}
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-600"
            strokeWidth={1.5}
          />
          <line
            x1={0}
            x2={toX(year)}
            y1={AXIS_Y}
            y2={AXIS_Y}
            stroke="#8b5cf6"
            strokeWidth={2.5}
          />
          {decades.map((y) => (
            <g key={y}>
              <line
                x1={toX(y)}
                x2={toX(y)}
                y1={AXIS_Y - 4}
                y2={AXIS_Y + 4}
                stroke="currentColor"
                className="text-gray-300 dark:text-gray-600"
                strokeWidth={1}
              />
              <text
                x={toX(y)}
                y={AXIS_Y + 30}
                textAnchor="middle"
                className="fill-gray-400 dark:fill-gray-500"
                fontSize={11}
              >
                {y}
              </text>
            </g>
          ))}

          {/* Playhead */}
          <line
            x1={toX(year)}
            x2={toX(year)}
            y1={AXIS_Y - 26}
            y2={AXIS_Y + 16}
            stroke="#8b5cf6"
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.8}
          />

          {/* Event markers */}
          {EVENTS.map((e, k) => {
            const x = toX(e.year);
            const reached = year >= e.year;
            const isActive = k === activeIndex;
            const above = k % 2 === 0;
            const labelY = above ? AXIS_Y - 16 : AXIS_Y + 46;
            return (
              <g
                key={e.year}
                onClick={() => setYear(e.year)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${e.year}: ${e.title}`}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') setYear(e.year);
                }}
              >
                <line
                  x1={x}
                  x2={x}
                  y1={AXIS_Y}
                  y2={above ? AXIS_Y - 11 : AXIS_Y + 24}
                  stroke={reached ? PHASE_FILL[e.phase] : 'currentColor'}
                  className={reached ? '' : 'text-gray-300 dark:text-gray-600'}
                  strokeWidth={1}
                />
                <circle
                  cx={x}
                  cy={AXIS_Y}
                  r={isActive ? 8 : 5}
                  fill={reached ? PHASE_FILL[e.phase] : '#94a3b8'}
                  stroke={isActive ? '#ffffff' : 'none'}
                  strokeWidth={isActive ? 2 : 0}
                  opacity={reached ? 1 : 0.5}
                />
                <text
                  x={x}
                  y={labelY}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={isActive ? 700 : 500}
                  className={
                    isActive
                      ? 'fill-violet-600 dark:fill-violet-300'
                      : 'fill-gray-500 dark:fill-gray-400'
                  }
                >
                  {e.year}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => step(-1)} disabled={activeIndex === 0}>
            ← Previous
          </ActionButton>
          <RangeInput
            min={EVENTS[0].year}
            max={END_YEAR}
            step={1}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="flex-1 min-w-[8rem]"
            aria-label="Year"
          />
          <ActionButton onClick={() => step(1)} disabled={activeIndex === EVENTS.length - 1}>
            Next →
          </ActionButton>
          <span className="font-mono text-sm text-module w-12 text-right">
            {year}
          </span>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
          {PHASE_BANDS.map((band) => (
            <span key={band.label} className="flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-2 rounded-sm"
                style={{ backgroundColor: PHASE_FILL[band.phase] }}
              />
              {band.label}
            </span>
          ))}
        </div>
      </div>

      <div className="border-t border-border p-4 space-y-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-3xl font-semibold text-module">
            {active.year}
          </span>
          <span className="text-lg font-semibold text-foreground">
            {active.title}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-secondary text-foreground/80">
            {active.tag}
          </span>
        </div>

        <div className="text-xs text-muted-foreground">{active.who}</div>

        <p className="text-sm text-foreground/80">{active.summary}</p>
        <p className="text-sm text-foreground/80">{active.detail}</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <div className="font-mono text-base text-module">
              {elapsed === 0 ? 'year zero' : `+${elapsed} years`}
            </div>
            <div className="text-[10px] text-muted-foreground">
              since Kepler’s pamphlet
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-cyan-600 dark:text-cyan-400">
              {active.status}
            </div>
            <div className="text-[10px] text-muted-foreground">
              status of the conjecture
            </div>
          </div>
          {active.stat && (
            <div>
              <div className="font-mono text-base text-amber-600 dark:text-amber-400">
                {active.stat.value}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {active.stat.label}
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground border-t border-border pt-3">
          Flyspeck did not only settle a question about oranges. It was the first
          demonstration at scale that a proof too large for any person to hold in mind can
          still be made trustworthy — by handing the checking to a machine that cannot be
          impressed, bored, or persuaded. That idea, and the machines that have since
          started to <em>find</em> proofs rather than merely check them, is where this
          module ends.
        </p>
      </div>
    </div>
  );
}
