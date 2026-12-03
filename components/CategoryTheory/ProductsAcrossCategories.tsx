'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface CategoryExample {
  category: string;
  product: string;
  coproduct: string;
  productDesc: string;
  coproductDesc: string;
}

const EXAMPLES: CategoryExample[] = [
  { category: 'Set', product: 'A × B (Cartesian product)', coproduct: 'A ⊔ B (disjoint union)', productDesc: 'Pairs (a,b) with projections', coproductDesc: 'Tagged union: either from A or from B' },
  { category: 'Grp', product: 'G × H (direct product)', coproduct: 'G * H (free product)', productDesc: 'Pairs with component-wise operation', coproductDesc: 'Alternating words from G and H' },
  { category: 'Top', product: 'X × Y (product topology)', coproduct: 'X ⊔ Y (topological disjoint union)', productDesc: 'Product space with box/product topology', coproductDesc: 'Disjoint union with union topology' },
  { category: 'Vect', product: 'V ⊕ W (direct sum)', coproduct: 'V ⊕ W (direct sum!)', productDesc: 'Pairs (v,w) with component-wise ops', coproductDesc: 'In Vect, product = coproduct (biproduct!)' },
];

/**
 * Demo 4: Products Across Categories
 * Tabs showing products and coproducts in different categories
 */
export function ProductsAcrossCategories() {
  const [selected, setSelected] = useState(0);
  const ex = EXAMPLES[selected];

  return (
    <>
      <div className="flex gap-2 mb-4 flex-wrap">
        {EXAMPLES.map((e, i) => (
          <ToggleButton
            pressed={selected === i}
            onPressedChange={() => setSelected(i)}
            size="default"
            key={i}
            className="font-mono"
          >
            {e.category}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
          <div className="text-xs font-bold text-module mb-1">Product in {ex.category}</div>
          <div className="text-base font-semibold text-foreground mb-2">{ex.product}</div>
          <div className="text-sm text-muted-foreground">{ex.productDesc}</div>
        </div>
        <div className="bg-violet-50 dark:bg-violet-900/20 rounded-lg p-4 border border-violet-200 dark:border-violet-700">
          <div className="text-xs font-bold text-violet-600 dark:text-violet-400 mb-1">Coproduct in {ex.category}</div>
          <div className="text-base font-semibold text-foreground mb-2">{ex.coproduct}</div>
          <div className="text-sm text-muted-foreground">{ex.coproductDesc}</div>
        </div>
      </div>

    </>
  );
}
