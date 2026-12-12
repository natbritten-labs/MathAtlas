'use client';

import React, { useState } from 'react';

interface Milestone {
  year: number;
  title: string;
  person: string;
  description: string;
  significance: string;
  color: string;
}

const MILESTONES: Milestone[] = [
  {
    year: 1736,
    title: 'Euler & the Bridges of Konigsberg',
    person: 'Leonhard Euler',
    description: 'Proved that no walk can cross each of Konigsberg\'s seven bridges exactly once. Introduced the Euler characteristic V − E + F = 2 for polyhedra.',
    significance: 'Birth of topology as a discipline — the first proof that topology matters.',
    color: '#e11d48',
  },
  {
    year: 1895,
    title: 'Analysis Situs',
    person: 'Henri Poincare',
    description: 'Published "Analysis Situs," defining the fundamental group π₁, homology groups, and Betti numbers. Posed the Poincare conjecture.',
    significance: 'Founded algebraic topology. The ideas in this paper drove a century of mathematics.',
    color: '#be123c',
  },
  {
    year: 1925,
    title: 'Algebraic Formalization',
    person: 'Emmy Noether',
    description: 'Recognized that homology groups should be actual groups (not just Betti numbers). Introduced the algebraic framework of chain complexes and exact sequences.',
    significance: 'Transformed topology from geometric intuition into rigorous algebra — the "algebraic" in algebraic topology.',
    color: '#f43f5e',
  },
  {
    year: 1935,
    title: 'Cohomology & Cup Products',
    person: 'Alexander, Kolmogorov',
    description: 'Independently introduced cohomology theory and the cup product, giving cohomology the structure of a graded ring.',
    significance: 'Cohomology rings distinguish spaces that homology alone cannot.',
    color: '#e11d48',
  },
  {
    year: 1945,
    title: 'Eilenberg-Steenrod Axioms',
    person: 'Eilenberg & Steenrod',
    description: 'Published axioms characterizing homology and cohomology theories. Any functor satisfying these axioms computes the same invariants.',
    significance: 'Unified decades of competing homology theories into a single axiomatic framework.',
    color: '#be123c',
  },
  {
    year: 1951,
    title: 'Spectral Sequences & Serre',
    person: 'Jean-Pierre Serre',
    description: 'Used spectral sequences to compute homotopy groups of spheres, proving they are finitely generated and, beyond the classical cases, finite — e.g. π₄(S²) = ℤ/2.',
    significance: 'Opened the era of computational homotopy theory. Serre won the Fields Medal at age 27.',
    color: '#f43f5e',
  },
  {
    year: 1962,
    title: 'K-Theory',
    person: 'Atiyah & Hirzebruch',
    description: 'Developed topological K-theory using vector bundles. Connected algebraic topology to differential geometry and physics.',
    significance: 'Bridge between topology, geometry, and mathematical physics.',
    color: '#e11d48',
  },
  {
    year: 2002,
    title: 'Persistent Homology',
    person: 'Edelsbrunner, Letscher, Zomorodian',
    description: 'Introduced persistent homology — tracking how homology changes across a filtration. Created the persistence barcode.',
    significance: 'Launched topological data analysis (TDA) — algebraic topology applied to real-world data.',
    color: '#be123c',
  },
  {
    year: 2003,
    title: 'Poincare Conjecture Proved',
    person: 'Grigori Perelman',
    description: 'Proved the Poincare conjecture using Ricci flow with surgery, settling a century-old problem. Declined the Fields Medal and the $1M Clay prize.',
    significance: 'The first Millennium Prize Problem to be solved, and so far the only one Clay has awarded. Vindicated Poincare\'s 1895 vision.',
    color: '#f43f5e',
  },
  {
    year: 2015,
    title: 'TDA Goes Mainstream',
    person: 'Carlsson, Ghrist, et al.',
    description: 'Topological data analysis tools became widely available. Applications in drug discovery, materials science, neuroscience, and machine learning.',
    significance: 'Algebraic topology escaped pure mathematics and entered applied science.',
    color: '#e11d48',
  },
];

/**
 * Demo 3: Algebraic Topology Historical Timeline
 * Scrollable timeline from Euler to modern TDA.
 */
export function AlgebraicTopologyTimeline() {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  return (
    <div>
      {/* Timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-rose-300 via-rose-500 to-rose-300 dark:from-rose-700 dark:via-rose-500 dark:to-rose-700" />

        <div className="space-y-6">
          {MILESTONES.map((milestone, idx) => {
            const isExpanded = expandedIdx === idx;
            return (
              <div key={idx} className="relative pl-16">
                {/* Node */}
                <button
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                  className={`absolute left-3.5 w-5 h-5 rounded-full border-2 transition-all duration-300 ${
                    isExpanded
                      ? 'bg-rose-500 border-rose-500 scale-125 shadow-lg shadow-rose-300/50'
                      : 'bg-card border-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/30'
                  }`}
                  aria-label={`${milestone.year}: ${milestone.title}`}
                />

                {/* Year label */}
                <div className="absolute left-[-20px] top-0 text-[10px] font-mono text-rose-400 w-12 text-right">
                  {milestone.year}
                </div>

                {/* Card */}
                <div
                  className={`rounded-lg border transition-all duration-300 cursor-pointer ${
                    isExpanded
                      ? 'bg-card border-primary/30 shadow-md'
                      : 'bg-muted/50 border-border hover:border-rose-300'
                  }`}
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                >
                  <div className="p-3">
                    <div className="flex items-baseline gap-2">
                      <h4 className="font-semibold text-sm text-foreground">
                        {milestone.title}
                      </h4>
                      <span className="text-xs text-gray-400">{milestone.person}</span>
                    </div>

                    {isExpanded && (
                      <div className="mt-2 space-y-2 animate-fade-in">
                        <p className="text-sm text-foreground/80">
                          {milestone.description}
                        </p>
                        <div className="bg-primary/10 rounded p-2">
                          <p className="text-xs text-module">
                            <strong>Why it matters:</strong> {milestone.significance}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
