import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { AnglesSurvive } from '@/components/ComplexAnalysis/Conformal/AnglesSurvive';
import { MapYourShape } from '@/components/ComplexAnalysis/Conformal/MapYourShape';
import { WhatCannotBeMapped } from '@/components/ComplexAnalysis/Conformal/WhatCannotBeMapped';

export const metadata: Metadata = {
  title: 'Conformal Maps | Complex Analysis | MathAtlas',
  description: 'Warp a grid with any function and measure the angles, draw a region and map it to the disc with a numerical Riemann map, and see which regions cannot be matched.',
};

export default function ConformalPage() {
  return (
    <ComplexPageLayout slug="conformal">
      <Intro title="Conformal Maps">
        A conformal map may bend and swell a picture as it likes, provided it keeps every angle. Analytic functions do this wherever their derivative is not 0. Riemann saw that they can turn almost any region without holes into a disc.
      </Intro>

      <Part
        title="Angles Survive"
        intro="Two curves cross at z. Apply a function to the plane and measure the angle between their images. Then move z to a place where f′ = 0."
        demo={<AnglesSurvive />}
        minHeight={960}
      >
        <Theorem accent="orange" name="where maps are conformal">
          If f is analytic near z and f′(z) ≠ 0, then f preserves the size and the sense of the angle between any two smooth curves crossing at z. If f′ has a zero of order n at z, angles there are multiplied by n + 1.
        </Theorem>
        <Prose>
          Close to z the function multiplies every small step by the same number f′(z). All directions turn by the same amount, so the angle between two of them does not change.
        </Prose>
      </Part>

      <Part
        title="Draw a Region, Get a Disc"
        intro="Draw a closed curve without crossings. The computer finds a one-to-one analytic map between the region inside it and the unit disc. The coloured spokes and white circles are the disc’s own, carried across."
        demo={<MapYourShape />}
        minHeight={920}
      >
        <Theorem accent="orange" name="the Riemann mapping theorem">
          Every region of the plane that is in one piece and has no holes, except the whole plane, can be mapped one-to-one on to the unit disc by an analytic function. The map is unique once you choose which point goes to 0 and which direction there goes to the positive real direction.
        </Theorem>
        <DeepDive title="Who proved it" accentColor="orange">
          <p>
            Riemann stated the theorem in his 1851 dissertation, for regions with a reasonable boundary. His argument assumed that a certain energy has a smallest value, and Weierstrass pointed out that such a minimum need not exist. William Osgood’s proof of 1900 is usually counted as the first complete one. The short proof in most textbooks looks among all one-to-one analytic maps from the region into the disc for the one that stretches most at the base point, and shows that it must fill the disc.
          </p>
          <p>
            The computer opens the boundary curve like a zip. It takes the boundary points in turn and applies a simple map, built from a Möbius map and a square root, that swallows one more arc of the curve. Donald Marshall and Steffen Rohde proved in 2007 that this converges to the Riemann map as the points get closer.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="What Cannot Be Mapped"
        intro="Holes change the story. Two rings look alike, and yet a conformal map between them usually does not exist. Nor can the whole plane be squeezed into a disc."
        demo={<WhatCannotBeMapped />}
        minHeight={840}
      >
        <Formula>1 &lt; |z| &lt; R and 1 &lt; |z| &lt; S are conformally the same only if R = S</Formula>
        <Prose>
          Stretching a rubber ring is easy, so topology sees no difference between the two. A conformal map does. The ratio of the radii is a number that no such map can change, and every region with one hole has such a number. More holes need more numbers.
        </Prose>
        <Prose>
          For the whole plane the obstacle is Liouville’s theorem: a function analytic on the whole plane whose values stay in a disc is constant. See <LessonLink to="cauchys-formula">Cauchy’s Integral Formula</LessonLink>.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'An analytic function keeps angles wherever its derivative is not 0, and multiplies them where it is.',
          'Any region without holes, other than the whole plane, can be mapped conformally on to a disc.',
          'The map can be computed for a region you draw.',
          'Two rings match only when their radii are in the same ratio.',
        ]}
      >
        <LessonLink to="mobius-transformations">Möbius Transformations</LessonLink>, <LessonLink to="applications">Wings and Electric Fields</LessonLink> and <ModuleLink href="/hyperbolic-geometry/poincare-disk">Hyperbolic Geometry: The Poincaré Disk</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
