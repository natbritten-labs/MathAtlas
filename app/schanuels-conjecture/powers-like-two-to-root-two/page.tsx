import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AllThePowers } from '@/components/SchanuelsConjecture/Powers/AllThePowers';
import { RationalPointsOnACurve } from '@/components/SchanuelsConjecture/Powers/RationalPointsOnACurve';
import { PlaceTheZeros } from '@/components/SchanuelsConjecture/Powers/PlaceTheZeros';

export const metadata: Metadata = {
  title: 'Is 2 to the √2 Transcendental? Gelfond–Schneider | Schanuel’s Conjecture | MathAtlas',
  description: 'Hilbert’s seventh problem, hands on: every value of i to the i, why curves like y = 2 to the x miss fractions, and the lemma behind the proof.',
};

export default function PowersPage() {
  return (
    <SchanuelsConjecturePageLayout slug="powers-like-two-to-root-two">
      <Opening title="Powers Like Two to the Root Two">
        In 1900 David Hilbert put 2<sup>√2</sup> and <i>e</i><sup>π</sup> on his list of problems for the new century. He later guessed that this one would outlast Fermat’s Last Theorem. It was solved in 1934.
      </Opening>

      <Part
        title="All the Values of a Power"
        intro={<>Pick a base and an exponent. A complex power has many values, one for each way of choosing the logarithm of the base, and they wind round in a spiral or a ring.</>}
        demo={<AllThePowers />}
        minHeight={1050}
      >
        <Fact kind="Theorem" name="Aleksandr Gelfond and Theodor Schneider, 1934">
          If a is algebraic and not 0 or 1, and b is algebraic and not rational, then every value of a<sup>b</sup> is transcendental.
        </Fact>
        <Prose>
          Partial results came first. Gelfond settled <i>e</i><sup>π</sup> in 1929, and Rodion Kuzmin settled 2<sup>√2</sup> in 1930. The condition on b cannot be dropped, since 2<sup>1/2</sup> is algebraic.
        </Prose>
      </Part>

      <Part
        title="Curves That Dodge Fractions"
        intro={<>Mark every point whose coordinates are both fractions. Then draw a curve through the marks. How many does it hit?</>}
        demo={<RationalPointsOnACurve />}
        minHeight={920}
      >
        <Prose>
          Transcendental curves like y = 2<sup>x</sup> meet very few fraction points. Jonathan Pila and Alex Wilkie proved a sweeping version of this in 2006. It holds for every curve or surface that can be described with the exponential function and polynomials: once the pieces given by polynomials are set aside, the number of fraction points grows more slowly than any power of the size allowed.
        </Prose>
      </Part>

      <Part
        title="Place the Zeros"
        intro={<>Behind the proof is a simple fact about sums such as 3·2<sup>x</sup> − 5·3<sup>x</sup> + 7<sup>x</sup>. Drag the zeros and try to get an extra one.</>}
        demo={<PlaceTheZeros />}
        minHeight={960}
      >
        <Drawer title="How the Gelfond–Schneider proof uses it">
          <p>Suppose that a<sup>b</sup> were algebraic, with a and b as in the theorem. Look at all sums of terms a<sup>(j + kb)x</sup> with whole-number coefficients. At every whole number x their values are algebraic numbers of a limited size.</p>
          <p>If there are more coefficients than conditions, you can choose them, not all zero, so that the sum and many of its derivatives vanish at many whole numbers. A function with so many zeros is extremely small near them. But a nonzero algebraic number cannot be extremely small. So the sum vanishes at still more places, and this can be repeated without end. That is impossible, because the exponents j + kb are all different when b is irrational, and a sum of n different exponentials has fewer than n real zeros.</p>
          <p>For complex a and b the last step needs a different count, but the idea is the same.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A power of one algebraic number to another is transcendental, except when the exponent is a fraction or the base is 0 or 1.</>,
          <><i>e</i><sup>π</sup> is a value of (−1)<sup>−<i>i</i></sup>, so it is transcendental. The theorem says nothing about π<sup><i>e</i></sup>, <i>e</i><sup><i>e</i></sup> or 2<sup><i>e</i></sup>.</>,
          <>A sum of n exponentials has at most n − 1 real zeros, and curves built from exponentials hit few fraction points.</>,
        ]}
      >
        <ModuleLink href="/complex-analysis/many-valued-functions">Many-Valued Functions</ModuleLink> for the turns of the logarithm, and <ModuleLink href="/diophantine-approximation/where-it-stands">Diophantine Approximation: Where It Stands</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
