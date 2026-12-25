import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PadicExponential } from '@/components/SchanuelsConjecture/Cousins/PadicExponential';
import { RamanujanThree } from '@/components/SchanuelsConjecture/Cousins/RamanujanThree';
import { WalkAroundZero } from '@/components/SchanuelsConjecture/Cousins/WalkAroundZero';

export const metadata: Metadata = {
  title: 'Periods and p-adic Cousins | Schanuel’s Conjecture | MathAtlas',
  description: 'Every number is an integral along a path. See how that idea links Schanuel’s conjecture to Grothendieck’s, how Nesterenko freed π and Γ(1/4), and what happens in the p-adic world.',
};

export default function PeriodsAndPadicCousinsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="periods-and-p-adic-cousins">
      <Opening title="Periods and p-adic Cousins">
        Schanuel’s conjecture has relatives. One family lives among integrals, where π is the length of a walk around a hole. Another lives in number systems where a number is small when a prime divides it often.
      </Opening>

      <Part
        title="Walk around Zero"
        intro={<>The logarithm is an integral. Walk from 1 to <i>e</i><sup>z</sup>, and at every step add the step divided by where you are.</>}
        demo={<WalkAroundZero />}
        minHeight={1060}
      >
        <Prose>
          Numbers like π and log 2 are integrals of simple expressions between algebraic endpoints. Maxim Kontsevich and Don Zagier called such numbers periods. Alexander Grothendieck had already guessed what relations between periods there can be: only those that come from geometry. For the integrals in this demo, a version of that guess says the same as Schanuel’s conjecture.
        </Prose>
        <Drawer title="How the 2026 proof uses this picture">
          <p>This is an outline of what the paper itself says in its introduction, and no more. Write each number z as the integral of du/u along the path from 1 to <i>e</i><sup>z</sup>, and add the loop around 0, whose integral is 2πi. Now ask how these integrals can vary when all algebraic relations between them are kept.</p>
          <p>Suppose first that all the endpoints are algebraic. Then the symmetries of algebraic numbers, the Galois group, act on the paths. They do so through whole-number data at the prime 2: they stretch the loop and add multiples of it to the other paths. A theorem from a companion paper says that a relation between the integrals must survive all of this movement, and that leaves no room for a nonzero relation.</p>
          <p>If an endpoint is transcendental, the paper lets it vary along an algebraic family and compares many nearby points. It calls its tools a theory of arithmetic tensor geometry, developed with AI. The argument has a Lean version that has been re-checked independently, but it is not yet refereed.</p>
        </Drawer>
      </Part>

      <Part
        title="Three Series of Ramanujan"
        intro={<>Before 2026 the strongest theorem about π and <i>e</i><sup>π</sup> came from a quite different direction. It uses three power series that Ramanujan studied.</>}
        demo={<RamanujanThree />}
        minHeight={900}
      >
        <Fact name="Yuri Nesterenko, 1996">
          For every complex number q with 0 &lt; |q| &lt; 1, at least three of the four numbers q, P(q), Q(q), R(q) are algebraically independent. In particular π, e<sup>π</sup> and Γ(1/4) are algebraically independent.
        </Fact>
      </Part>

      <Part
        title="The p-adic Exponential"
        intro={<>Choose a prime p and call a number small when p divides it many times. The series for <i>e</i><sup>x</sup> still makes sense, but only for some x.</>}
        demo={<PadicExponential />}
        minHeight={960}
      >
        <Prose>
          The p-adic version of Schanuel’s conjecture makes the same promise for all numbers where this series converges. OpenAI released a separate paper on it in December 2026. Its status is the same: a Lean proof, re-checked independently, not yet refereed.
        </Prose>
      </Part>

      <Closing
        points={[
          <>Every complex number z is an integral of du/u, and 2πi is the integral around the hole.</>,
          <>Nesterenko proved in 1996 that π, <i>e</i><sup>π</sup> and Γ(1/4) are free of each other. It does not follow from Schanuel’s conjecture alone, because Γ(1/4) is not built from exponentials.</>,
          <>There is a p-adic conjecture of the same shape, for numbers with enough factors p.</>,
        ]}
      >
        <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink>, <ModuleLink href="/galois-theory">Galois Theory</ModuleLink>, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for integrals along paths.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
