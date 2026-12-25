import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PlaneOfRelations } from '@/components/SchanuelsConjecture/Conjecture/PlaneOfRelations';
import { SchanuelMachine } from '@/components/SchanuelsConjecture/Conjecture/SchanuelMachine';
import { TwoByTwo } from '@/components/SchanuelsConjecture/Conjecture/TwoByTwo';

export const metadata: Metadata = {
  title: 'Schanuel’s Conjecture Itself, Step by Step | Schanuel’s Conjecture | MathAtlas',
  description: 'What Schanuel’s conjecture says, with a machine that turns any list of numbers into the exact statement it forces, and shows which parts were theorems before.',
};

export default function TheConjecturePage() {
  return (
    <SchanuelsConjecturePageLayout slug="the-conjecture">
      <Opening title="Schanuel’s Conjecture Itself">
        Take any list of numbers with no simple relation between them, and add their exponentials. The conjecture says that at least half of the longer list is free.
      </Opening>

      <Fact kind="Conjecture" name="Stephen Schanuel, 1960s">
        If the complex numbers z<sub>1</sub>, …, z<sub>n</sub> are independent over the fractions, then at least n of the 2n numbers z<sub>1</sub>, …, z<sub>n</sub>, e<sup>z<sub>1</sub></sup>, …, e<sup>z<sub>n</sub></sup> are algebraically independent.
      </Fact>

      <Part
        title="The Schanuel Machine"
        intro={<>Start with 1 and iπ. Their exponentials are <i>e</i> and −1. Two of the four numbers must be free, and only <i>e</i> and π are left to do it.</>}
        demo={<SchanuelMachine />}
        minHeight={1100}
      >
        <Prose>
          The trick is always the same. Choose the list so that many of the 2n numbers are algebraic or repeat each other. Then the few that remain have to carry all the freedom.
        </Prose>
        <Drawer title="What the conjecture does not say">
          <p>It gives a lower limit, not a count. For z<sub>1</sub> = π it promises one free number among π and <i>e</i><sup>π</sup>, although in fact both are free. Nesterenko proved that in 1996.</p>
          <p>It also needs a list that is independent over the fractions. The machine must prove that first, and sometimes it can only do so with the help of a result from an earlier list. That is why log π needs two rounds: until you know that <i>e</i> and π are independent, you cannot rule out that log π is a fraction.</p>
        </Drawer>
      </Part>

      <Part
        title="One Number, Four Boxes"
        intro={<>For a list with a single number the statement is easy to picture. Sort numbers by whether z and <i>e</i><sup>z</sup> are algebraic.</>}
        demo={<TwoByTwo />}
        minHeight={760}
      />

      <Part
        title="Independent over the Fractions"
        intro={<>The one condition is about sums. Whole numbers a, b and c with az<sub>1</sub> + bz<sub>2</sub> + cz<sub>3</sub> = 0 are grid points on a plane.</>}
        demo={<PlaneOfRelations />}
        minHeight={940}
      >
        <Drawer title="Why the condition is needed">
          <p>Suppose z<sub>3</sub> = z<sub>1</sub> + z<sub>2</sub>. Then e<sup>z<sub>3</sub></sup> is the product of e<sup>z<sub>1</sub></sup> and e<sup>z<sub>2</sub></sup>, so the third pair adds nothing new. Relations between the numbers turn into relations between the exponentials, and the conjecture says that this is the only way in which exponentials can be tied together more than they have to be.</p>
          <p>Serge Lang published the conjecture in 1966 in his <i>Introduction to Transcendental Numbers</i>, and credited it to Schanuel.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Put in n numbers that are independent over the fractions, add their n exponentials, and at least n of the 2n are free.</>,
          <>With 1 and iπ this says that <i>e</i> and π have no algebraic link at all.</>,
          <>The case n = 1 is Lindemann’s theorem of 1882. The case where all the numbers are algebraic is the theorem of Lindemann and Weierstrass.</>,
        ]}
      >
        <ModuleLink href="/skolem-problem/skolem-meets-schanuel">Skolem Meets Schanuel</ModuleLink> for a use in computer science, and <ModuleLink href="/great-problems">the Great Problems page</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
