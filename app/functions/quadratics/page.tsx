import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { ThreeForms } from '@/components/Functions/Quadratics/ThreeForms';
import { SquareWithSquares } from '@/components/Functions/Quadratics/SquareWithSquares';
import { QuadraticSolver } from '@/components/Functions/Quadratics/QuadraticSolver';
import { ThrownBall } from '@/components/Functions/Quadratics/ThrownBall';

export const metadata: Metadata = {
  title: 'Quadratics | Functions and Their Graphs | MathAtlas',
  description:
    'Drag a parabola and watch its three formulas follow, complete the square with real squares, solve any quadratic you type, and throw a ball on the Earth, the Moon and Mars.',
};

export default function QuadraticsPage() {
  return (
    <Lesson
      slug="quadratics"
      intro={
        <p>
          Multiply a quantity by itself and straight lines turn into curves. The area of a square, the height of a thrown ball and the distance a car needs to brake all have an x²
          in them, and they all share one shape: the parabola.
        </p>
      }
    >
      <DemoSection
        title="One Curve, Three Formulas"
        lead="Drag the yellow vertex. The same parabola can be written three ways, and each way shows you something the others hide."
        demo={<ThreeForms />}
        minHeight={680}
      >
        <Prose>
          The expanded form is what you get by multiplying everything out. The vertex form is the graph of x² moved, as in{' '}
          <LessonLink to="moving-graphs-around">Moving Graphs Around</LessonLink>. The factored form works because a product is zero only when one of its factors is.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Completing the Square"
        lead="Solve x² + 10x = 39 with shapes instead of symbols. Go through the three steps, then try other numbers."
        demo={<SquareWithSquares />}
        minHeight={640}
      >
        <Prose>
          This equation, and an argument of this kind for it, comes from the algebra book that Muhammad ibn Musa al-Khwarizmi wrote in Baghdad around the year 820. The word algebra
          comes from its title, and algorithm comes from his name.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Quadratic Formula"
        lead="Do the same cutting and filling with letters instead of numbers, and you solve every quadratic at once. Type any a, b and c."
        demo={<QuadraticSolver />}
        minHeight={640}
      >
        <Result name="The quadratic formula">If ax² + bx + c = 0 and a is not zero, then x = (−b ± √(b² − 4ac)) / (2a).</Result>
        <Deeper title="Where the formula comes from">
          <p>Divide ax² + bx + c = 0 by a and move the last term across. Then fill in the corner, which is the square of half the strip:</p>
          <Formula>x² + (b/a)x + (b/2a)² = (b/2a)² − c/a</Formula>
          <p>The left side is now a complete square, and the right side can be put over 4a²:</p>
          <Formula>(x + b/2a)² = (b² − 4ac) / 4a²</Formula>
          <p>
            Take the square root of both sides, remembering that it can be positive or negative, and subtract b/2a. The number b² − 4ac is called the discriminant. Its sign alone
            says whether there are two real solutions, one or none. When there are none, <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> takes over.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="A Ball in the Air"
        lead="Gravity takes away the same amount of upward speed every second, and that is enough to make the height a quadratic in time. Change worlds and throw again."
        demo={<ThrownBall />}
        minHeight={660}
      >
        <Prose>
          The vertex is the top of the flight and the positive zero is the landing. The path through space is a parabola as well, because without air the ball covers equal distances
          along the ground in equal times. <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> says why gravity acts this way.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'Every quadratic graph is the parabola y = x², moved, stretched and perhaps turned upside down.',
          'The vertex form a(x − h)² + k shows the turning point; the factored form shows the zeros.',
          'Completing the square turns x² + bx into (x + b/2)² − (b/2)², which is a literal square with a corner missing.',
          'The sign of b² − 4ac decides whether there are two real zeros, one or none.',
        ]}
        see={
          <>
            <LessonLink to="polynomials">Polynomials</LessonLink>, for cubes and beyond, and <ModuleLink href="/geometry/conic-sections">Geometry: Conic Sections</ModuleLink>, where the parabola
            is a slice of a cone.
          </>
        }
      />
    </Lesson>
  );
}
