import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiveForAStar } from '@/components/SchanuelsConjecture/Kinds/DiveForAStar';
import { DodgeTheList } from '@/components/SchanuelsConjecture/Kinds/DodgeTheList';
import { AddTwoRoots } from '@/components/SchanuelsConjecture/Kinds/AddTwoRoots';

export const metadata: Metadata = {
  title: 'Algebraic or Transcendental? | Schanuel’s Conjecture | MathAtlas',
  description: 'What makes a number transcendental? Dive a hundred decimal places towards e, run Cantor’s diagonal on the algebraic numbers, and add two roots exactly.',
};

export default function AlgebraicOrTranscendentalPage() {
  return (
    <SchanuelsConjecturePageLayout slug="algebraic-or-transcendental">
      <Opening title="Algebraic or Transcendental?">
        A number is algebraic if some whole-number polynomial has it as a root. Almost all numbers are not, but it is surprisingly hard to be sure about any one of them.
      </Opening>

      <Part
        title="Dive for a Star"
        intro={<>Each window is ten times narrower than the one above it. If the target is algebraic, a star will sooner or later sit exactly on it.</>}
        demo={<DiveForAStar />}
        minHeight={920}
      >
        <Fact kind="Definition">
          A number α is algebraic if a<sub>n</sub>α<sup>n</sup> + … + a<sub>1</sub>α + a<sub>0</sub> = 0 for some whole numbers a<sub>k</sub>, not all zero. Otherwise it is transcendental.
        </Fact>
      </Part>

      <Part
        title="Build a Number That Is Not on the List"
        intro={<>There are infinitely many algebraic numbers, but they can be written in a list. In 1874 Georg Cantor showed that no list can hold every number. The diagonal method below is from his paper of 1891.</>}
        demo={<DodgeTheList />}
        minHeight={920}
      >
        <Prose>
          So transcendental numbers exist, and in a strong sense most numbers are of this kind. Joseph Liouville had already built the first examples in 1844. Neither method says anything about <i>e</i> or π.
        </Prose>
      </Part>

      <Part
        title="Add Two Roots"
        intro={<>Is √2 plus the cube root of 2 still algebraic? Take each number together with the other roots of its polynomial, its partners, and combine them in every way.</>}
        demo={<AddTwoRoots />}
        minHeight={980}
      >
        <Fact kind="Theorem">Sums, differences, products and quotients of algebraic numbers are algebraic, as long as you do not divide by zero.</Fact>
        <Drawer title="Why at least one of e + π and eπ is transcendental">
          <p>The numbers <i>e</i> and π are the two roots of x<sup>2</sup> − (<i>e</i> + π)x + <i>e</i>π. If both coefficients were algebraic, the roots would be algebraic too, because a root of a polynomial with algebraic coefficients is again algebraic. But <i>e</i> is transcendental. So <i>e</i> + π and <i>e</i>π cannot both be algebraic.</p>
          <p>This easy argument does not say which one fails. No refereed proof shows even that <i>e</i> + π is irrational, or that <i>e</i>π is. A Lean proof from December 2026, re-checked independently and not yet refereed, implies both.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>An algebraic number is a root of a whole-number polynomial. A transcendental number is a root of none.</>,
          <>The algebraic numbers fit in a list and all the numbers together do not, so most numbers are transcendental.</>,
          <>Arithmetic on algebraic numbers gives algebraic numbers. So one transcendental number makes many more: <i>e</i> + 1, 3<i>e</i> and √<i>e</i> are all transcendental.</>,
        ]}
      >
        <ModuleLink href="/diophantine-approximation/liouville-numbers">Liouville Numbers</ModuleLink>, <ModuleLink href="/set-theory/uncountable-sets">Uncountable Sets</ModuleLink> and <ModuleLink href="/galois-theory/splitting-fields">Splitting Fields</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
