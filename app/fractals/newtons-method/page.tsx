import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { NewtonBasins } from '@/components/Fractals/Newton/NewtonBasins';
import { EveryColourMeets } from '@/components/Fractals/Newton/EveryColourMeets';
import { NeverSettles } from '@/components/Fractals/Newton/NeverSettles';

export default function NewtonsMethodPage() {
  return (
    <FractalsPageLayout slug="newtons-method">
      <PageHeader title="Newton’s Method" theme="teal">
        <p>
          To solve an equation, guess, follow the tangent line down to zero, and take that as the next guess. The method is centuries old, and computers use it all the time. Ask which solution you end up at, and the answer is a fractal.
        </p>
      </PageHeader>

      <DemoSection title="Which Root Do You Reach?" try="Drag a root, or tap a new starting point near a border." demo={<NewtonBasins />} minHeight={950}>
        <Prose>To solve p(z) = 0, Newton’s method repeats one step:</Prose>
        <Formula>z → z − p(z) / p′(z)</Formula>
        <Prose>
          Close to a root it is superb: the number of correct digits roughly doubles each time. Far from one it is anybody’s guess. Colour each starting point by the root it reaches. The region of one colour is the <strong>basin</strong> of that root.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Cayley, 1879"
          statement="For a quadratic with two different roots, Newton’s method leads every starting point to the nearer root. Points at equal distance from both never settle."
        >
          <p>
            Move and scale the plane so that the roots are 1 and −1. The step becomes z → (z² + 1)/(2z). Now watch the ratio w = (z − 1)/(z + 1), whose size compares the distances to the two roots. After one step it is
          </p>
          <Formula>w → (z² + 1 − 2z) / (z² + 1 + 2z) = (z − 1)² / (z + 1)² = w².</Formula>
          <p>
            So each step squares w. If z starts nearer to 1, then |w| &lt; 1 and the squares go to 0, which means z → 1. If it starts nearer to −1, they grow without limit and z → −1. If |w| = 1, it stays 1 for ever, and z never leaves the line half-way
            between.
          </p>
        </TheoremProof>
        <Prose>Arthur Cayley hoped to do the same for cubics and reported that there it is “anything but obvious what the division is”. The first picture shows why.</Prose>
      </DemoSection>

      <DemoSection title="Where Two Colours Meet, All Meet" try="Shrink the disc as far as it goes." demo={<EveryColourMeets />} minHeight={860}>
        <Prose>
          Try to colour a map with three countries so that every border point touches all three. A few such points are easy to make. Here <em>every</em> border point is one. Gaston Julia and Pierre Fatou proved it in work published around 1918: the basins of all the
          roots have exactly the same boundary, and that boundary is the <LessonLink slug="julia">Julia set</LessonLink> of Newton’s step.
        </Prose>
        <Prose>
          The reason is that the step stretches the neighbourhood of a border point. However small the disc, a few steps spread it over nearly the whole plane, where all the roots are. So the disc must hold starts that lead to each of them.
        </Prose>
      </DemoSection>

      <DemoSection title="Starts That Never Arrive" try="Start at 0 with b = 2, then change b until the black regions vanish." demo={<NeverSettles />} minHeight={900}>
        <Prose>
          Take x³ − 2x + 2. Starting at 0, the tangent leads to 1. Starting at 1, the tangent leads to 0. Every start near 0 is drawn into this cycle, so a whole region of the plane never finds a root. The black shapes are filled-in Julia sets, and if you colour the values of b instead of the starting
          points, small copies of the <LessonLink slug="mandelbrot">Mandelbrot set</LessonLink> appear.
        </Prose>
        <DeepDive title="Can a better method avoid this?" accentColor="teal">
          <p>
            Not one of the same kind. In 1987 Curtis McMullen proved that for polynomials of degree four or more, no fixed rule that repeats one rational step can find a root from almost every start for almost every polynomial. For cubics there is
            such a rule, and he gave one.
          </p>
          <p>
            Using several starts gets round the difficulty. In 2001 John Hubbard, Dierk Schleicher and Scott Sutherland showed how to pick a set of starting points, depending only on the degree, from which Newton’s method finds every root of every polynomial scaled so that its roots lie within
            distance 1 of the centre.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Newton’s method is fast near a root and unpredictable far from one.</li>
          <li>With two roots the border is a straight line. With three or more it is a fractal.</li>
          <li>Every point on the border of one basin is on the border of all of them.</li>
          <li>For some polynomials a whole region of starts falls into a cycle and never reaches a root.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="julia">Julia Sets</LessonLink> for the simplest map with a boundary like this, and <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for tangent lines.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
