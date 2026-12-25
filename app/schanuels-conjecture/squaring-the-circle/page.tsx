import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PretendPi } from '@/components/SchanuelsConjecture/Circle/PretendPi';
import { SquareIt } from '@/components/SchanuelsConjecture/Circle/SquareIt';
import { TwoKindsOfPoint } from '@/components/SchanuelsConjecture/Circle/TwoKindsOfPoint';

export const metadata: Metadata = {
  title: 'Why the Circle Cannot Be Squared | Schanuel’s Conjecture | MathAtlas',
  description: 'Lindemann proved in 1882 that π is transcendental. Pretend that π is a root, follow the proof, and see how close ruler-and-compass squares can get.',
};

export default function SquaringTheCirclePage() {
  return (
    <SchanuelsConjecturePageLayout slug="squaring-the-circle">
      <Opening title="Squaring the Circle">
        The Greeks asked for a ruler-and-compass square with the same area as a given circle. The answer came in 1882, and it came from the number <i>e</i>.
      </Opening>

      <Part
        title="Pretend That π Is a Root"
        intro={<>Suppose π were an algebraic number. Then so would π<i>i</i> be, and Euler’s identity <i>e</i><sup>π<i>i</i></sup> = −1 would turn into an impossible sum of exponentials. Pick a pretender and follow the argument.</>}
        demo={<PretendPi />}
        minHeight={1000}
      >
        <Fact kind="Theorem" name="Ferdinand Lindemann, 1882">If z is algebraic and not zero, then <i>e<sup>z</sup></i> is transcendental. Since <i>e</i><sup>π<i>i</i></sup> = −1 is algebraic, π is transcendental.</Fact>
        <Drawer title="The Lindemann–Weierstrass theorem">
          <p>Karl Weierstrass gave the general statement in 1885. If z<sub>1</sub>, …, z<sub>n</sub> are different algebraic numbers, then no combination a<sub>1</sub><i>e</i><sup>z<sub>1</sub></sup> + … + a<sub>n</sub><i>e</i><sup>z<sub>n</sub></sup> with algebraic coefficients is zero, unless every coefficient is.</p>
          <p>There is another way to say it. If algebraic numbers z<sub>1</sub>, …, z<sub>n</sub> have no fraction-weighted sum equal to zero, then their exponentials satisfy no polynomial equation at all with algebraic coefficients. For instance, <i>e</i> and <i>e</i><sup>√2</sup> are completely independent of each other. This is exactly what Schanuel’s conjecture says for algebraic exponents, so this part of it has been a theorem since 1885.</p>
        </Drawer>
      </Part>

      <Part
        title="Squares That Fool the Eye"
        intro={<>Every length you can draw with ruler and compass from a unit is algebraic, built from whole numbers with arithmetic and square roots. So the exact square is out of reach. The near misses are very good, though.</>}
        demo={<SquareIt />}
        minHeight={760}
      >
        <Prose>Pierre Wantzel showed in 1837 that ruler-and-compass lengths are algebraic, of degree a power of two. After that, everything depended on π.</Prose>
      </Part>

      <Part
        title="Two Kinds of Point on a Circle"
        intro={<>Walk round a circle of radius 1, one radian at a time. Meanwhile, mark the points whose two coordinates are fractions, such as (3/5, 4/5).</>}
        demo={<TwoKindsOfPoint />}
        minHeight={820}
      >
        <Prose>Simple angles, measured in radians, have complicated points, and simple points have complicated angles. Only the angle 0 and the point (1, 0) are simple in both ways.</Prose>
      </Part>

      <Closing
        points={[
          <>Lindemann used <i>e</i><sup>π<i>i</i></sup> = −1 to carry Hermite’s method from <i>e</i> to π.</>,
          <>Ruler and compass give only algebraic lengths, so the circle cannot be squared exactly.</>,
          <>For algebraic exponents, Schanuel’s conjecture is the Lindemann–Weierstrass theorem of 1885.</>,
        ]}
      >
        <ModuleLink href="/galois-theory/constructions-and-cyclotomy">Constructions and Cyclotomy</ModuleLink> for what ruler and compass can do, and <ModuleLink href="/number-theory/pythagorean-triples">Pythagorean Triples</ModuleLink> for the rational points on a circle.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
