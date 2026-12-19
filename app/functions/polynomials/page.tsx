import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { RootDragger } from '@/components/Functions/Polynomials/RootDragger';
import { ZoomOut } from '@/components/Functions/Polynomials/ZoomOut';
import { ThroughThePoints } from '@/components/Functions/Polynomials/ThroughThePoints';

export const metadata: Metadata = {
  title: 'Polynomials | Functions and Their Graphs | MathAtlas',
  description:
    'Place the roots of a polynomial and watch its formula follow, zoom out until only the highest power matters, and run one curve through any points you choose.',
};

export default function PolynomialsPage() {
  return (
    <Lesson
      slug="polynomials"
      intro={
        <p>
          Polynomials are what you can build from x using only adding and multiplying. That makes them the easiest functions to calculate, and calculators and computers lean on them
          for nearly everything else. Their graphs can have as many humps as you like, but two things tame them: where they are zero, and which power is highest.
        </p>
      }
    >
      <DemoSection
        title="Built From Its Roots"
        lead="A root is an input that gives zero. Drag the green dots along the axis and the graph goes with them."
        demo={<RootDragger />}
        minHeight={680}
      >
        <Result name="The factor theorem">A polynomial is zero at r exactly when (x − r) divides it. So a polynomial of degree n has at most n real roots.</Result>
        <Deeper title="Is there a formula for the roots?">
          <p>
            For degree 2 there is the quadratic formula. Italian mathematicians found formulas for degrees 3 and 4 in the sixteenth century. For degree 5 and above there is no
            formula made from the coefficients with arithmetic and roots alone, which Niels Henrik Abel proved in 1824.{' '}
            <ModuleLink href="/galois-theory">Galois Theory</ModuleLink> explains why.
          </p>
          <p>
            Computers find roots by closing in on them instead. And if complex numbers are allowed, nothing is missing: a polynomial of degree n always has n roots, counted with
            repeats.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Far Away, Only the Highest Power Counts"
        lead="Near zero the terms compete and the graph wiggles. Zoom out and one of them wins."
        demo={<ZoomOut />}
        minHeight={760}
      >
        <Prose>
          At x = 1000, x³ is a thousand times as large as x². Whatever numbers stand in front, a higher power overtakes a lower one if you go far enough. This is why the ends of the
          graph depend on the leading term and nothing else.
        </Prose>
      </DemoSection>

      <DemoSection
        title="A Curve Through Any Points"
        lead="Two points fix a line and three fix a parabola. Drag these five, and one polynomial of degree four or less goes through them all. Then try the other two settings."
        demo={<ThroughThePoints />}
        minHeight={640}
      >
        <Prose>
          Going through every point is not the same as being right in between. A curve with one adjustable number for each measurement will always fit perfectly and may still tell you
          nothing, a theme that returns in <LessonLink to="finding-the-formula">Finding the Formula</LessonLink>.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'A root r of a polynomial goes with a factor (x − r). Roots give you the formula and the formula gives you the roots.',
          'At a root that appears an even number of times the graph touches the axis; an odd number of times, it crosses.',
          'The degree and leading coefficient decide which way the two ends go.',
          'Exactly one polynomial of degree below n passes through n points with different inputs, but it may swing wildly between them.',
        ]}
        see={
          <>
            <LessonLink to="rational-functions">Rational Functions</LessonLink>, where one polynomial is divided by another, and{' '}
            <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink>, which finds the humps exactly.
          </>
        }
      />
    </Lesson>
  );
}
