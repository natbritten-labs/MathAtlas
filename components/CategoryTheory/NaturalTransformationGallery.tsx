'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';

interface NatTransExample {
  name: string;
  source: string;
  target: string;
  description: string;
  components: string;
}

const EXAMPLES: NatTransExample[] = [
  {
    name: 'Double Dual',
    source: 'Id',
    target: 'V ↦ V**',
    description: 'The canonical embedding of a vector space into its double dual. Natural because it doesn\'t require choosing a basis.',
    components: 'η_V : V → V** sends v to the evaluation functional "evaluate at v"',
  },
  {
    name: 'Determinant',
    source: 'GL_n',
    target: 'k*',
    description: 'The determinant is natural: it commutes with ring homomorphisms. det(φ(A)) = φ(det(A)) for any ring map φ.',
    components: 'det_R : GL_n(R) → R* for each commutative ring R',
  },
  {
    name: 'Hurewicz Map',
    source: 'π₁',
    target: 'H₁',
    description: 'The Hurewicz homomorphism from the fundamental group to the first homology group. Natural in the topological space.',
    components: 'h_X : π₁(X) → H₁(X) sends a loop class to its homology class',
  },
  {
    name: 'Unit/Counit',
    source: 'Id',
    target: 'GF',
    description: 'The unit η : Id ⇒ GF of an adjunction F ⊣ G. This will become central when we study adjunctions!',
    components: 'η_A : A → G(F(A)) — "embedding into the free construction"',
  },
];

/**
 * Demo 4: Natural Transformation Gallery
 * Cards showing famous natural transformations
 */
export function NaturalTransformationGallery() {
  const [selected, setSelected] = useState(0);

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        {EXAMPLES.map((ex, i) => (
          <button key={i} onClick={() => setSelected(i)}
            className={`p-3 rounded-lg text-left transition-colors border ${
              selected === i
                ? 'bg-primary/10 border-indigo-400 dark:border-indigo-600'
                : 'bg-muted/50 border-border hover:bg-muted/50'
            }`}>
            <div className="font-semibold text-sm text-foreground">{ex.name}</div>
            <div className="text-[10px] text-muted-foreground font-mono mt-1">
              <MathText>{ex.source}</MathText> ⇒ <MathText>{ex.target}</MathText>
            </div>
          </button>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-5 mb-4">
        <h4 className="font-bold text-lg text-module mb-2">
          {EXAMPLES[selected].name}
        </h4>
        <div className="mb-3 font-mono text-sm text-violet-600 dark:text-violet-400">
          <MathText>{EXAMPLES[selected].source}</MathText> ⇒ <MathText>{EXAMPLES[selected].target}</MathText>
        </div>
        <p className="text-sm text-foreground/80 mb-3">
          {EXAMPLES[selected].description}
        </p>
        <div className="p-3 bg-card rounded-lg border border-border text-xs text-muted-foreground">
          <strong>Components:</strong> <MathText>{EXAMPLES[selected].components}</MathText>
        </div>
      </div>

    </>
  );
}
