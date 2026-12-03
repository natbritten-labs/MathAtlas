'use client';

import React, { useState } from 'react';

interface Milestone {
  year: number;
  person: string;
  title: string;
  description: string;
}

const MILESTONES: Milestone[] = [
  {
    year: 1852,
    person: 'Francis Guthrie',
    title: 'The Conjecture Is Born',
    description:
      'While coloring a map of the counties of England, Francis Guthrie noticed that four colors sufficed and asked whether this was always the case. His brother Frederick passed the question to Augustus De Morgan, who popularized it among mathematicians.',
  },
  {
    year: 1879,
    person: 'Alfred Kempe',
    title: 'A "Proof" Is Published',
    description:
      'Alfred Kempe published a proof in the American Journal of Mathematics using what became known as Kempe chains -- a technique for recoloring parts of a map to resolve conflicts. The proof was accepted by the mathematical community for over a decade.',
  },
  {
    year: 1890,
    person: 'Percy Heawood',
    title: 'The Flaw Is Found',
    description:
      'Percy Heawood discovered a subtle error in Kempe\'s argument: the Kempe chain recolorings could interfere with each other. However, he salvaged enough of the technique to prove the five color theorem, which guarantees that five colors always suffice.',
  },
  {
    year: 1976,
    person: 'Kenneth Appel & Wolfgang Haken',
    title: 'Computer-Assisted Proof',
    description:
      'After years of work at the University of Illinois, Appel and Haken proved the four color theorem by reducing it to 1,936 configurations that had to be individually checked. A computer program verified each one, making this the first major theorem proved with essential computer assistance.',
  },
  {
    year: 1997,
    person: 'Robertson, Sanders, Seymour & Thomas',
    title: 'A Simpler Proof',
    description:
      'Neil Robertson, Daniel Sanders, Paul Seymour, and Robin Thomas produced a streamlined proof that reduced the number of configurations to 633. Their proof was more efficient and easier to verify, though it still relied fundamentally on computer checking.',
  },
  {
    year: 2005,
    person: 'Georges Gonthier',
    title: 'Formal Verification in Coq',
    description:
      'Georges Gonthier used the Coq proof assistant to create a fully formal, machine-checked proof of the four color theorem. This eliminated any lingering doubts about the computer calculations, as the proof was verified down to the logical axioms by an independent system.',
  },
];

export function HistoricalTimelineExplorer() {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = MILESTONES[activeIdx];

  const minYear = MILESTONES[0].year;
  const maxYear = MILESTONES[MILESTONES.length - 1].year;
  const range = maxYear - minYear;

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Timeline */}
      <div className="relative mb-6">
        {/* Track */}
        <div className="w-full h-1 bg-muted rounded-full mt-8 mb-2 relative">
          {/* Progress fill */}
          <div
            className="absolute top-0 left-0 h-full bg-blue-500 dark:bg-blue-400 rounded-full transition-all duration-300"
            style={{
              width: `${((MILESTONES[activeIdx].year - minYear) / range) * 100}%`,
            }}
          />
        </div>

        {/* Dots */}
        <div className="relative w-full" style={{ height: '50px' }}>
          {MILESTONES.map((milestone, idx) => {
            const leftPct = ((milestone.year - minYear) / range) * 100;
            const isActive = idx === activeIdx;

            return (
              <button
                key={milestone.year}
                onClick={() => setActiveIdx(idx)}
                className="absolute flex flex-col items-center"
                style={{
                  left: `${leftPct}%`,
                  transform: 'translateX(-50%)',
                  top: '-24px',
                }}
                aria-label={`${milestone.year}: ${milestone.title}`}
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                    isActive
                      ? 'bg-blue-600 border-blue-600 dark:bg-blue-400 dark:border-blue-400 scale-125 ring-4 ring-blue-200 dark:ring-blue-800'
                      : 'bg-white dark:bg-gray-700 border-gray-400 dark:border-gray-500 hover:border-blue-400 hover:scale-110'
                  }`}
                />
                <span
                  className={`mt-1 text-xs font-medium whitespace-nowrap ${
                    isActive
                      ? 'text-module'
                      : 'text-muted-foreground'
                  }`}
                >
                  {milestone.year}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail panel */}
      <div className="mt-4 p-5 bg-primary/10 rounded-lg border border-primary/30">
        <div className="flex items-baseline gap-3 mb-2">
          <span className="text-2xl font-bold text-module">
            {active.year}
          </span>
          <span className="text-sm text-muted-foreground">
            {active.person}
          </span>
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {active.title}
        </h3>
        <p className="text-sm text-foreground/80 leading-relaxed">
          {active.description}
        </p>
      </div>

      {/* Navigation hint */}
      <p className="mt-3 text-xs text-muted-foreground">
        Click any dot on the timeline to learn about that milestone in the history of the four color theorem.
      </p>
    </div>
  );
}
