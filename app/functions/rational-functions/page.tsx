import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { ZerosAndPoles } from '@/components/Functions/Rational/ZerosAndPoles';
import { NearThePole } from '@/components/Functions/Rational/NearThePole';
import { BoylesAir } from '@/components/Functions/Rational/BoylesAir';

export const metadata: Metadata = {
  title: 'Rational Functions | Functions and Their Graphs | MathAtlas',
  description:
    'Drag the zeros and poles of a fraction of polynomials, see a pole become a hole, step ever closer to a division by zero, and check Robert Boyle’s 1662 readings for squeezed air.',
};

export default function RationalPage() {
  return (
    <Lesson
      slug="rational-functions"
      intro={
        <p>
          Share a fixed amount among more and more people and each gets less. Drive twice as fast and the trip takes half as long. Dividing by a changing quantity makes a new kind of
          graph, with gaps where the bottom is zero and long, flattening tails.
        </p>
      }
    >
      <DemoSection
        title="Squeezing Air"
        lead="In 1662 Robert Boyle published how hard trapped air pushes back as it is squeezed. Choose the constant so that the purple curve goes through his readings."
        demo={<BoylesAir />}
        minHeight={680}
      >
        <Prose>
          When the product of two quantities stays the same, each is said to be inversely proportional to the other: halve one and the other doubles. Plotting against 1 ÷ space turns
          the curve into a straight line through zero, which is far easier to judge by eye.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Zeros, Poles and Holes"
        lead="A rational function is one polynomial divided by another. Green dots are zeros of the top, where the graph meets the axis. Red ones are zeros of the bottom."
        demo={<ZerosAndPoles />}
        minHeight={760}
      >
        <Deeper title="Long division finds the tail">
          <p>Polynomials divide the way whole numbers do, with a remainder smaller than what you divide by. Take (x² + 1)/(x − 1). One goes into the other x + 1 times, with 2 left over:</p>
          <Formula>(x² + 1)/(x − 1) = x + 1 + 2/(x − 1)</Formula>
          <p>
            Far from x = 1 the last piece is tiny, so the graph hugs the line y = x + 1. Near x = 1 the last piece is all that matters. When the top has a lower degree than the
            bottom, the quotient is 0 and the tail flattens on to the axis.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Dividing by Almost Nothing"
        lead="Pick an input and creep up on it from both sides, ten times closer each step. The table shows what comes out."
        demo={<NearThePole />}
        minHeight={760}
      >
        <Result>Where the bottom is zero and the top is not, the values grow without limit. Where both are zero, anything can happen, and you have to look closer.</Result>
        <Prose>
          What a function heads for, whether or not it arrives, is called its limit. <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> is built on that idea.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'Inverse proportion means a constant product: y = k/x.',
          'A zero of the bottom gives a pole, where the graph runs off to infinity, unless the top is zero there too.',
          'If the same factor cancels from top and bottom, the pole becomes a hole: one missing point.',
          'Long division splits off the line or curve the graph follows far away.',
        ]}
        see={
          <>
            <LessonLink to="polynomials">Polynomials</LessonLink>, <LessonLink to="what-is-a-function">What Is a Function?</LessonLink> for inputs a formula refuses, and{' '}
            <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for why squeezed air pushes back.
          </>
        }
      />
    </Lesson>
  );
}
