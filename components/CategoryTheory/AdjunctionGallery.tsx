'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';

interface AdjunctionExample {
  name: string;
  leftAdjoint: string;
  rightAdjoint: string;
  leftCategory: string;
  rightCategory: string;
  description: string;
  bijection: string;
  intuition: string;
}

const ADJUNCTIONS: AdjunctionExample[] = [
  {
    name: 'Free / Forgetful',
    leftAdjoint: 'Free',
    rightAdjoint: 'Forgetful (U)',
    leftCategory: 'Set',
    rightCategory: 'Grp',
    description: 'The free functor builds the most general group from a set; the forgetful functor strips away the group operation.',
    bijection: 'Hom_Grp(F(S), G) \u2245 Hom_Set(S, U(G))',
    intuition: 'A group homomorphism out of a free group is determined by where the generators go.',
  },
  {
    name: 'Currying',
    leftAdjoint: '\u2013 \u00D7 A',
    rightAdjoint: 'Hom(A, \u2013)',
    leftCategory: 'Set',
    rightCategory: 'Set',
    description: 'Product with A is left adjoint to the internal hom (function space). This is the categorical foundation of currying in programming.',
    bijection: 'Hom(B \u00D7 A, C) \u2245 Hom(B, C^A)',
    intuition: 'A function of two arguments is the same as a function returning a function. f(b,a) \u2194 g(b)(a).',
  },
  {
    name: 'Discrete / Forgetful',
    leftAdjoint: 'Discrete',
    rightAdjoint: 'Forgetful (U)',
    leftCategory: 'Set',
    rightCategory: 'Top',
    description: 'The discrete functor gives a set the finest topology and is left adjoint to the forgetful functor U : Top \u2192 Set. Dually, the indiscrete (coarsest) topology functor is right adjoint to U, giving a chain Disc \u22A3 U \u22A3 Indisc.',
    bijection: 'Hom_Top(Disc(S), X) \u2245 Hom_Set(S, U(X))',
    intuition: 'Every function from a discrete space is continuous; every function into an indiscrete space is continuous.',
  },
  {
    name: 'Suspension / Loop',
    leftAdjoint: '\u03A3 (Suspension)',
    rightAdjoint: '\u03A9 (Loop space)',
    leftCategory: 'Top\u2217',
    rightCategory: 'Top\u2217',
    description: 'Suspension raises dimension; the loop space lowers it. Their adjunction is fundamental to stable homotopy theory.',
    bijection: '[\u03A3X, Y] \u2245 [X, \u03A9Y]',
    intuition: 'Maps out of a suspension correspond to loops of maps. This connects homotopy groups across dimensions.',
  },
];

/**
 * Demo 4: Adjunction Gallery
 * Cards showing famous adjunctions with descriptions and categories
 */
export function AdjunctionGallery() {
  const [selected, setSelected] = useState(0);
  const ex = ADJUNCTIONS[selected];

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        {ADJUNCTIONS.map((adj, i) => (
          <button key={i} onClick={() => setSelected(i)}
            className={`p-3 rounded-lg text-left transition-colors border ${
              selected === i
                ? 'bg-primary/10 border-indigo-400 dark:border-indigo-600'
                : 'bg-muted/50 border-border hover:bg-muted/50'
            }`}>
            <div className="font-semibold text-sm text-foreground">{adj.name}</div>
            <div className="text-[10px] text-muted-foreground font-mono mt-1">
              {adj.leftAdjoint} &#8867; {adj.rightAdjoint}
            </div>
          </button>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-5 mb-4">
        <h4 className="font-bold text-lg text-module mb-1">
          {ex.name}
        </h4>
        <div className="mb-3 font-mono text-sm text-violet-600 dark:text-violet-400">
          {ex.leftAdjoint} &#8867; {ex.rightAdjoint}
        </div>

        {/* Categories diagram */}
        <div className="flex items-center justify-center gap-4 mb-4">
          <div className="px-4 py-2 bg-indigo-100 dark:bg-indigo-800 rounded-lg border border-indigo-300 dark:border-indigo-600">
            <div className="text-xs text-indigo-500 dark:text-indigo-400 font-bold">Left</div>
            <div className="text-sm font-mono font-bold text-module">{ex.leftCategory}</div>
          </div>
          <div className="flex flex-col items-center">
            <div className="text-xs text-muted-foreground font-mono">{ex.leftAdjoint}</div>
            <div className="text-xl text-indigo-500">&#8644;</div>
            <div className="text-xs text-muted-foreground font-mono">{ex.rightAdjoint}</div>
          </div>
          <div className="px-4 py-2 bg-violet-100 dark:bg-violet-800 rounded-lg border border-violet-300 dark:border-violet-600">
            <div className="text-xs text-violet-500 dark:text-violet-400 font-bold">Right</div>
            <div className="text-sm font-mono font-bold text-violet-700 dark:text-violet-300">{ex.rightCategory}</div>
          </div>
        </div>

        <p className="text-sm text-foreground/80 mb-3">
          {ex.description}
        </p>

        <div className="p-3 bg-card rounded-lg border border-amber-200 dark:border-amber-700 mb-3">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">Bijection</div>
          <div className="font-mono text-sm text-foreground/80"><MathText>{ex.bijection}</MathText></div>
        </div>

        <div className="p-3 bg-card rounded-lg border border-border">
          <div className="text-xs font-bold text-muted-foreground mb-1">Intuition</div>
          <div className="text-sm text-muted-foreground">{ex.intuition}</div>
        </div>
      </div>

    </>
  );
}
