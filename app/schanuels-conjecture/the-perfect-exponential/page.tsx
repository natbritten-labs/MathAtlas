import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CountTheRoots } from '@/components/SchanuelsConjecture/Perfect/CountTheRoots';
import { EveryRoot } from '@/components/SchanuelsConjecture/Perfect/EveryRoot';
import { KeepTheBalance } from '@/components/SchanuelsConjecture/Perfect/KeepTheBalance';

export const metadata: Metadata = {
  title: 'The Perfect Exponential: Zilber’s Field | Schanuel’s Conjecture | MathAtlas',
  description: 'Boris Zilber built an exponential from scratch so that Schanuel’s conjecture holds. Is it the usual one? Find every root of e^z = z and play with the construction.',
};

export default function ThePerfectExponentialPage() {
  return (
    <SchanuelsConjecturePageLayout slug="the-perfect-exponential">
      <Opening title="The Perfect Exponential">
        Suppose you could design an exponential function from nothing. You would forbid every coincidence that has no reason, and demand every solution that nothing forbids. Boris Zilber published such a design in 2005, and there is only one result of the right size.
      </Opening>

      <Part
        title="Every Root of e^z = z"
        intro={<>First the demand for solutions. No real number satisfies <i>e</i><sup>z</sup> = z. Among the complex numbers there are infinitely many.</>}
        demo={<EveryRoot />}
        minHeight={1040}
      >
        <Prose>
          If Schanuel’s conjecture holds, much more is true. David Marker showed in 2006 that an equation of this kind, with fractions as coefficients and with both z and <i>e</i><sup>z</sup> really in it, then has infinitely many solutions that are algebraically independent of each other.
        </Prose>
      </Part>

      <Part
        title="Can a Curve Miss the Graph?"
        intro={<>Take any algebraic curve in x and y, and count the points where y = <i>e</i><sup>x</sup> over the complex numbers.</>}
        demo={<CountTheRoots />}
        minHeight={840}
      />

      <Part
        title="Keep the Balance"
        intro={<>Now the ban on coincidences. Build a field number by number and keep the books: free numbers on one side, independent exponents on the other.</>}
        demo={<KeepTheBalance />}
        minHeight={860}
      >
        <Fact name="Boris Zilber, 2005">
          There is exactly one algebraically closed field of each uncountable size with an exponential whose zeros of e<sup>z</sup> − 1 are the whole multiples of one transcendental number, in which Schanuel’s conjecture holds, and in which every system of equations has solutions unless there is a reason against it, but never more than countably many of the most rigid kind.
        </Fact>
        <Prose>
          Martin Bays and Jonathan Kirby later filled some gaps in the proof that there is only one, and published a full account in 2018.
        </Prose>
        <Drawer title="Is it the exponential we know?">
          <p>Zilber conjectured that his field of the size of the complex numbers is the complex numbers with the usual <i>e</i><sup>z</sup>. That needs two things. One is Schanuel’s conjecture. The other is that the usual exponential really solves every system that it should. The second is called exponential-algebraic closedness. It is known in many cases but not in general, and the Lean proof of Schanuel’s conjecture from 2026, not yet refereed, does not address it.</p>
          <p>Even then, the complex numbers with <i>e</i><sup>z</sup> would not be a simple object in every sense. The solutions of <i>e</i><sup>z</sup> = 1 are the multiples of 2πi, and with their help you can define the whole numbers inside. So no computer program can decide every statement about it.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Every solution of <i>e</i><sup>z</sup> = z is transcendental, by Lindemann’s theorem.</>,
          <>Schanuel’s conjecture says that a certain balance never goes below 0.</>,
          <>Zilber’s field has the ideal exponential. That it is the ordinary one is still a conjecture.</>,
        ]}
      >
        <ModuleLink href="/model-theory">Model Theory</ModuleLink>, the field that Zilber works in, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for phase portraits and the argument principle.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
