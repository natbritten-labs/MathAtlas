import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { DoublingRace } from '@/components/Functions/Exponential/DoublingRace';
import { CompoundingToE } from '@/components/Functions/Exponential/CompoundingToE';
import { RandomDecay } from '@/components/Functions/Exponential/RandomDecay';
import { YeastInAJar } from '@/components/Functions/Exponential/YeastInAJar';

export const metadata: Metadata = {
  title: 'Exponential Growth | Functions and Their Graphs | MathAtlas',
  description:
    'Race doubling against powers, split interest into ever smaller payments to find e, watch atoms decay at random on a strict timetable, and see yeast run out of room.',
};

export default function ExponentialPage() {
  return (
    <Lesson
      slug="exponential-growth"
      intro={
        <p>
          A straight line adds the same amount at every step. An exponential multiplies by the same amount. It is what happens whenever the growth of something depends on how much of
          it there already is: money earning interest, cells dividing, rumours spreading. It starts slowly, which is why it catches people out.
        </p>
      }
    >
      <DemoSection
        title="Doubling Against Powers"
        lead="Pit 2 to the power x against x to the power 5. The power gets away quickly. Then look further."
        demo={<DoublingRace />}
        minHeight={680}
      >
        <Result>If b is greater than 1, then b to the power x overtakes every power of x, however large the power and however close b is to 1.</Result>
      </DemoSection>

      <DemoSection
        title="Interest on the Interest"
        lead="A bank offers 100% interest a year. If it pays in two halves, the second half earns interest on the first. Does paying more and more often make you rich?"
        demo={<CompoundingToE />}
        minHeight={760}
      >
        <Formula>
          (1 + 1/n)<sup>n</sup> → e = 2.718281828…
        </Formula>
        <Deeper title="Why e turns up everywhere">
          <p>
            Jacob Bernoulli asked the question about interest in 1683 and saw that the answer lies between 2 and 3. Leonhard Euler was using the letter e for the number by 1731.
          </p>
          <p>
            Every exponential can be written with e: growth by a factor b each step is e<sup>rx</sup> with r the natural logarithm of b. What makes e the natural choice is that the
            curve e<sup>x</sup> is everywhere exactly as steep as it is high, so no stray constants appear when you ask how fast something is growing. A quick way to calculate it is to add
            1 + 1 + 1/2 + 1/6 + 1/24 and so on, dividing by the next whole number each time. Ten or so terms give seven correct figures.{' '}
            <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> takes it from there.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Random Atoms, Regular Decay"
        lead="Nobody can say when a given radioactive atom will decay. Yet half of any large number of them go in a fixed time. Run the clock."
        demo={<RandomDecay />}
        minHeight={820}
      >
        <Prose>
          Multiplying by one half over and over is exponential growth with a base below 1. Because the halving time never changes, the fraction left tells you how long it has been,
          and that is how old bones and rocks are dated. The question “how many halvings?” is one a logarithm answers.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Running Out of Room"
        lead="Nothing real grows exponentially for ever. These are hourly measurements of yeast growing in a lab, published in 1913. Choose how many hours the curves are allowed to see."
        demo={<YeastInAJar />}
        minHeight={620}
      >
        <Formula>
          y = L / (1 + e<sup>−r(x − m)</sup>)
        </Formula>
        <Prose>
          This S-shaped curve is called logistic, the name Pierre-François Verhulst gave it in the 1840s after proposing it for human populations in 1838. Growth is fast while the total is
          small next to the limit L, fastest at half of it, and dies away as the room runs out.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'An exponential function multiplies by the same factor whenever x goes up by 1.',
          'It has a fixed doubling time, or a fixed half-life if the factor is below 1.',
          'It eventually passes any power of x.',
          'Adding interest ever more often leads to the number e, about 2.718.',
          'In the real world exponential growth runs into limits, and its early stages say little about where they are.',
        ]}
        see={
          <>
            <LessonLink to="logarithms">Logarithms</LessonLink>, <LessonLink to="finding-the-formula">Finding the Formula</LessonLink> for forecasts that went wrong, and{' '}
            <ModuleLink href="/economic-growth/compound-growth">Economic Growth: The Arithmetic of Compounding</ModuleLink>.
          </>
        }
      />
    </Lesson>
  );
}
