import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { EpsilonDeltaDemo } from '@/components/RealAnalysis/Continuity/EpsilonDeltaDemo';
import { UniformContinuityDemo } from '@/components/RealAnalysis/Continuity/UniformContinuityDemo';
import { IntermediateValueTheorem } from '@/components/RealAnalysis/Continuity/IntermediateValueTheorem';
import { ConwayBase13 } from '@/components/RealAnalysis/Continuity/ConwayBase13';

export default function ContinuityPage() {
  return (
    <RealAnalysisPageLayout slug="continuity">
      <Opening title="Continuity: the ε–δ Duel">
        “You can draw it without lifting your pen” sounds like a definition, until you ask what a pen is. The real definition is a contract. You say how accurate the result has to be, and I tell you how accurate the input must be to guarantee it.
      </Opening>

      <Part
        title="The Duel"
        intro={<>One side names ε, the height of the violet band. The other answers with δ, the width of the blue strip. If the curve stays in the band all the way across the strip, δ wins the round.</>}
        demo={<EpsilonDeltaDemo />}
        minHeight={1000}
      >
        <Fact kind="Definition" name="continuity at a">
          For every ε &gt; 0 there is a δ &gt; 0 such that |f(x) − f(a)| &lt; ε for every x with |x − a| &lt; δ.
        </Fact>
        <Prose>The judge does not sample a few points. It computes with whole intervals and gets bounds for all the values at once, so when it says that δ wins, that is a proof. When it can neither prove nor refute, it says so.</Prose>
      </Part>

      <Part
        title="One δ for Everybody"
        intro={<>The box on the curve is ε high and δ wide. In the second picture you see how wide it may be at each place. Lower your δ until it serves them all, if it can.</>}
        demo={<UniformContinuityDemo />}
        minHeight={1050}
      >
        <Fact kind="Definition" name="uniform continuity">
          For every ε &gt; 0 there is a δ &gt; 0 such that |f(x) − f(y)| &lt; ε for all x and y with |x − y| &lt; δ.
        </Fact>
        <Prose>The two definitions differ only in who speaks when. For continuity, δ may depend on the place. For uniform continuity it is chosen before the place is known. The function 1/x is continuous for every x &gt; 0, but near 0 it asks for smaller and smaller δ.</Prose>
      </Part>

      <Part
        title="No Skipping Heights"
        intro={<>Drag the amber line to a height between the two ends. Then try the function 1/x, and after that allow only fractions for x.</>}
        demo={<IntermediateValueTheorem />}
        minHeight={900}
      >
        <Proved kind="Theorem" name="intermediate value theorem" statement={<>If f is continuous from a to b and c lies between f(a) and f(b), then f(x) = c for some x between a and b.</>}>
          <p>Say f(a) &lt; c &lt; f(b). Halve the interval again and again, and always keep a half where f starts at or below c and ends above it. The left ends a<sub>n</sub> and the right ends b<sub>n</sub> close in on a single point x, because the line has no holes.</p>
          <p>By continuity f(a<sub>n</sub>) → f(x) and f(b<sub>n</sub>) → f(x). All the f(a<sub>n</sub>) are at most c, so f(x) ≤ c. All the f(b<sub>n</sub>) are more than c, so f(x) ≥ c. Therefore f(x) = c.</p>
        </Proved>
      </Part>

      <Part
        title="Every Value, Everywhere"
        intro={<>If a function never skips a height, must it be continuous? Here is one that takes every value in every window. Zoom in and ask for any number.</>}
        demo={<ConwayBase13 />}
        minHeight={950}
      >
        <Drawer title="How the function is made">
          <p>John Conway’s recipe: write x in base 13, with ten ordinary digits and three extra ones, which we call ⊕, ⊖ and ⊙. If from some place on the digits read like a decimal number, such as ⊕ 3 ⊙ 1 4 1 5 9 …, with a sign first, then ordinary digits with a single ⊙ among them, then f(x) is that number. In all other cases f(x) = 0.</p>
          <p>Changing digits far to the right hardly moves x, but it can give f(x) any value at all. So the function is continuous nowhere. And yet between any two points it takes all the values between theirs, and all other values too. The property in the theorem is a consequence of continuity, and not the same thing.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Continuity at a point is a duel: every ε has to be answered by a δ.</>,
          <>If one δ serves all places at once, the function is uniformly continuous. On an interval with an end missing, that can fail.</>,
          <>A continuous function on an interval skips no height, but only because the real line has no holes.</>,
          <>Conway’s function takes every value in every interval and is continuous nowhere.</>,
        ]}
      >
        <LessonLink slug="compactness-on-the-line">Compactness on the Line</LessonLink> for why both ends matter, <ModuleLink href="/topology/continuity">Continuity</ModuleLink> for a definition without distances, and <ModuleLink href="/differential-calculus/continuity">Continuity in calculus</ModuleLink> for breaks and jumps in everyday functions.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
