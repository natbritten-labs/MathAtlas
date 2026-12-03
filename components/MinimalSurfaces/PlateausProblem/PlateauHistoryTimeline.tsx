'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Milestone {
  year: number;
  title: string;
  description: string;
  significance: string;
}

const MILESTONES: Milestone[] = [
  {
    year: 1744,
    title: 'Euler discovers the catenoid',
    description:
      'Leonhard Euler finds the first non-trivial minimal surface by solving the variational problem for surfaces of revolution.',
    significance: 'First minimal surface beyond the plane',
  },
  {
    year: 1776,
    title: 'Meusnier discovers the helicoid',
    description:
      'Jean-Baptiste Meusnier identifies the helicoid as a minimal surface and gives the first geometric characterization: H = 0.',
    significance: 'Mean curvature = 0 as the defining property',
  },
  {
    year: 1835,
    title: 'Scherk\'s doubly periodic surface',
    description:
      'Heinrich Scherk discovers the first doubly periodic minimal surface: z = ln(cos y / cos x).',
    significance: 'Showed minimal surfaces could have complex global structure',
  },
  {
    year: 1849,
    title: 'Plateau\'s experiments',
    description:
      'Joseph Plateau publishes his systematic experimental study of soap films, demonstrating that films spanning wire frames always form minimal surfaces.',
    significance: 'Established the physical basis for the mathematical problem',
  },
  {
    year: 1864,
    title: 'Enneper surface',
    description:
      'Alfred Enneper discovers his self-intersecting minimal surface, the simplest non-trivial example from the Weierstrass representation.',
    significance: 'Showed minimal surfaces need not be embedded',
  },
  {
    year: 1866,
    title: 'Weierstrass representation',
    description:
      'Karl Weierstrass develops the representation formula that constructs minimal surfaces from pairs of complex analytic functions.',
    significance: 'Unified construction method for all minimal surfaces',
  },
  {
    year: 1930,
    title: 'Douglas–Radó theorem',
    description:
      'Jesse Douglas and Tibor Radó independently prove that every rectifiable Jordan curve in R³ bounds a disk-type minimal surface.',
    significance: 'Solved Plateau\'s problem — Fields Medal for Douglas (1936)',
  },
  {
    year: 1970,
    title: 'Schoen discovers the Gyroid',
    description:
      'Alan Schoen discovers the Gyroid, a triply periodic minimal surface with no mirror symmetry planes.',
    significance: 'Later found in butterfly wings and block copolymers',
  },
  {
    year: 1984,
    title: 'Costa surface',
    description:
      'Celso Costa discovers a complete, embedded minimal surface of genus 1 with three ends, disproving a century-old conjecture.',
    significance: 'First new complete embedded example since the 19th century',
  },
];

export function PlateauHistoryTimeline({ className = '' }: { className?: string }) {
  const [selectedIdx, setSelectedIdx] = useState(3); // Start on Plateau

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Timeline bar */}
      <div className="relative">
        <div className="h-1 bg-muted rounded-full" />
        <div className="flex justify-between relative -mt-3">
          {MILESTONES.map((m, i) => (
            <button
              key={m.year}
              onClick={() => setSelectedIdx(i)}
              className={`relative flex flex-col items-center group ${
                i === selectedIdx ? 'z-10' : ''
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full border-2 transition-all ${
                  i === selectedIdx
                    ? 'bg-cyan-500 border-cyan-400 scale-125'
                    : 'bg-gray-300 dark:bg-gray-600 border-gray-400 dark:border-gray-500 hover:bg-cyan-300 dark:hover:bg-cyan-700'
                }`}
              />
              <span
                className={`text-[9px] font-mono mt-1 transition-colors ${
                  i === selectedIdx
                    ? 'text-module font-bold'
                    : 'text-muted-foreground'
                }`}
              >
                {m.year}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Detail card */}
      <div className="bg-card rounded-lg p-6 border border-border transition-all">
        <div className="flex items-start justify-between mb-3">
          <div>
            <span className="text-2xl font-bold text-module font-mono">
              {MILESTONES[selectedIdx].year}
            </span>
            <h4 className="text-lg font-semibold text-foreground mt-1">
              {MILESTONES[selectedIdx].title}
            </h4>
          </div>
          <div className="flex gap-1">
            <ActionButton
              onClick={() => setSelectedIdx(Math.max(0, selectedIdx - 1))}
              size="default"
              disabled={selectedIdx === 0}
            >
              &larr;
            </ActionButton>
            <ActionButton
              onClick={() => setSelectedIdx(Math.min(MILESTONES.length - 1, selectedIdx + 1))}
              size="default"
              disabled={selectedIdx === MILESTONES.length - 1}
            >
              &rarr;
            </ActionButton>
          </div>
        </div>

        <p className="text-foreground/80 text-sm mb-3">
          {MILESTONES[selectedIdx].description}
        </p>

        <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-module text-xs font-medium">
          {MILESTONES[selectedIdx].significance}
        </div>
      </div>
    </div>
  );
}
