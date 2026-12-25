import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { MachineForFunctions } from '@/components/SchanuelsConjecture/Functions/MachineForFunctions';
import { NailTheCurve } from '@/components/SchanuelsConjecture/Functions/NailTheCurve';
import { WindTheTorus } from '@/components/SchanuelsConjecture/Functions/WindTheTorus';

export const metadata: Metadata = {
  title: 'The Version for Functions: Ax’s Theorem | Schanuel’s Conjecture | MathAtlas',
  description: 'James Ax proved the analogue of Schanuel’s conjecture for functions in 1971. See why no algebraic curve can follow the graph of the exponential, and count free functions exactly.',
};

export default function TheVersionForFunctionsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="the-version-for-functions">
      <Opening title="The Version for Functions">
        Numbers are hard because they stand still. Functions move, and you can take their derivatives. For functions, the statement that Schanuel made about numbers has been a theorem since 1971.
      </Opening>

      <Part
        title="Nail Down the Curve"
        intro={<>Take the graph of <i>e</i><sup>x</sup> and an algebraic curve. Force them to meet in as many points as you can.</>}
        demo={<NailTheCurve />}
        minHeight={1020}
      />

      <Part
        title="Wind around the Torus"
        intro={<>Now take two exponentials at once, with imaginary exponents. Each is a dial, and the pair is a point on a torus.</>}
        demo={<WindTheTorus />}
        minHeight={860}
      >
        <Prose>
          Here you can see what independence over the fractions is for. When the two exponents have a fraction as their ratio, there is an algebraic link. When they don’t, there is none whatever.
        </Prose>
      </Part>

      <Part
        title="Count Free Functions"
        intro={<>Choose three polynomials and take their exponentials. This machine needs no conjecture, and its answer is exact.</>}
        demo={<MachineForFunctions />}
        minHeight={800}
      >
        <Fact name="James Ax, 1971">
          Let f<sub>1</sub>, …, f<sub>n</sub> be power series without constant term that are independent over the fractions. Then at least n + 1 of the 2n functions f<sub>1</sub>, …, f<sub>n</sub>, e<sup>f<sub>1</sub></sup>, …, e<sup>f<sub>n</sub></sup> are algebraically independent over the complex numbers.
        </Fact>
        <Drawer title="Why functions are easier">
          <p>An exponential obeys a differential equation: if y = <i>e</i><sup>f</sup>, then y′ = f′y. Take f to be polynomials, say. Given an algebraic link between their exponentials, you can differentiate it and get another. Play the two off against each other, and either the link collapses or a sum of the f with fractions as weights turns out to be constant.</p>
          <p>A number has no derivative, so nothing like this works for <i>e</i> and π. Even so, the idea of letting things move is useful for numbers too. The paper that OpenAI released in December 2026, which is not yet refereed, lets the numbers vary along an algebraic family, and proves a statement about derivatives that is related to Ax’s theorem.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>No algebraic curve contains any piece of the graph of <i>e</i><sup>x</sup>.</>,
          <>Exponentials of polynomials are linked only when a sum of the exponents with fractions as weights is constant.</>,
          <>Ax’s theorem gives n + 1 free functions where the conjecture for numbers promises n free numbers.</>,
        ]}
      >
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for power series, and <ModuleLink href="/algebraic-geometry">Algebraic Geometry</ModuleLink> for curves and how often they meet.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
