import React from 'react';
import { PanelHeading } from './shared';

/** What is derived, observed, reported in analogues, and open about black-hole radiation. */

const ENTRIES: Array<{ status: string; colour: string; dashed?: boolean; title: React.ReactNode; body: React.ReactNode }> = [
  {
    status: 'Derived',
    colour: '#34d399',
    title: (
      <>
        Black holes radiate at T = ħc³/(8πGMk<sub>B</sub>)
      </>
    ),
    body: (
      <>
        Hawking’s calculation (1974–75) is the mode-mixing of the first demo on the background of a collapsing star:
        the vacuum of the modes that came in is not the vacuum of the modes that get out. It treats gravity
        classically and the field quantum-mechanically, and has been rederived in several independent ways.
      </>
    ),
  },
  {
    status: 'Observed',
    colour: '#a3e635',
    title: 'Nothing, directly',
    body: (
      <>
        Astrophysical black holes are at least tens of millions of times colder than the microwave background they sit
        in.
        Searches for the final bursts of small black holes left over from the early universe have found none. The
        Unruh effect has not been directly observed either.
      </>
    ),
  },
  {
    status: 'Reported in analogues',
    colour: '#fbbf24',
    title: 'Sound horizons in cold atoms',
    body: (
      <>
        Jeff Steinhauer’s group reported spontaneous Hawking radiation of sound waves from a sonic horizon in a
        Bose–Einstein condensate in 2016, and a measurement of its temperature in 2019. These are observations of the
        analogue effect in a fluid, which tests the mathematics but not gravity.
      </>
    ),
  },
  {
    status: 'Open',
    colour: 'rgba(148, 163, 184, 0.8)',
    dashed: true,
    title: 'What happens to the information',
    body: (
      <>
        If the radiation is exactly thermal, a black hole that evaporates completely turns a pure state into a mixed
        one, which quantum mechanics forbids. The 2019 “island” calculations reproduce the Page curve expected if
        information comes out, but they are a proposal within semiclassical gravity, not a settled answer or a
        mechanism.
      </>
    ),
  },
];

export function StatusBoard() {
  return (
    <>
      <PanelHeading step="3" title="What is known, and how">
        Four different kinds of statement, kept apart.
      </PanelHeading>
      <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
        {ENTRIES.map((entry) => (
          <div
            key={entry.status}
            className="rounded-lg bg-muted/30 p-3"
            style={{ border: `1.5px ${entry.dashed ? 'dashed' : 'solid'} ${entry.colour}` }}
          >
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-foreground">
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: entry.colour }} />
              {entry.status}
            </div>
            <div className="mt-1 text-sm font-semibold text-foreground">{entry.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{entry.body}</p>
          </div>
        ))}
      </div>
      <p className="px-4 pb-4 text-xs text-muted-foreground">
        See also: Relativity (black holes), Loop Quantum Gravity (black hole entropy), String Theory (holography).
      </p>
    </>
  );
}
