import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { TurnsOfTheImage } from '@/components/ComplexAnalysis/Counting/TurnsOfTheImage';
import { DogOnALead } from '@/components/ComplexAnalysis/Counting/DogOnALead';
import { NyquistTest } from '@/components/ComplexAnalysis/Counting/NyquistTest';

export const metadata: Metadata = {
  title: 'Counting Zeros | Complex Analysis | MathAtlas',
  description: 'The argument principle on a loop you draw, Rouché’s theorem as a dog on a lead, and the Nyquist test for feedback loops checked against a simulation.',
};

export default function CountingZerosPage() {
  return (
    <ComplexPageLayout slug="counting-zeros">
      <Intro title="Counting Zeros">
        Finding the zeros of a function is hard. Counting them is easy: walk round a region, watch which way f(z) points, and count how many times it turns. Engineers use the same count to tell whether a machine will shake itself to pieces.
      </Intro>

      <Part
        title="The Argument Principle"
        intro="On the left z goes round a loop. On the right f(z) goes round 0. Count its turns and compare them with the zeros and poles your loop encloses."
        demo={<TurnsOfTheImage />}
        minHeight={1100}
      >
        <Theorem accent="orange" name="the argument principle">
          Let f be analytic on and inside a simple closed curve C except for poles inside, with no zeros or poles on C. As z goes once anticlockwise round C, f(z) goes round 0 exactly Z − P times, where Z and P are the numbers of zeros and poles inside, counted with their orders.
        </Theorem>
        <Formula>Z − P = (1/2πi) ∮<sub>C</sub> f′(z)/f(z) dz</Formula>
        <Prose>
          At a zero of order n, f′/f has a simple pole with residue n, and at a pole of order n residue −n. So this is the residue theorem applied to f′/f, the derivative of log f. The zero finder in <LessonLink to="functions">Reading a Phase Portrait</LessonLink> uses this count on thousands of small squares. The Riemann Hypothesis module uses it on the zeta function:{' '}
          <ModuleLink href="/riemann-hypothesis/counting-zeros">Counting Zeros</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="A Dog on a Lead"
        intro="You walk round a lamp post, with a dog on a lead. If the lead is always shorter than your distance to the post, the dog must go round it as many times as you do. Here you are f(z), the dog is f(z) + g(z) and the post is 0."
        demo={<DogOnALead />}
        minHeight={1160}
      >
        <Theorem accent="orange" name="Rouché, 1862">
          Let f and g be analytic on and inside a simple closed curve C. If |g(z)| &lt; |f(z)| at every point of C, then f and f + g have the same number of zeros inside C, counted with order.
        </Theorem>
        <Prose>
          This settles questions about zeros without solving anything. On |z| = 1, |z⁵ + 1| ≤ 2 &lt; |4z²|, so z⁵ + 4z² + 1 has two zeros in the unit disc, like 4z². On |z| = 2, |4z² + 1| ≤ 17 &lt; 32 = |z⁵|, so all five are within 2. Three zeros must lie in between.
        </Prose>
      </Part>

      <Part
        title="Will the Loop Shake Itself Apart?"
        intro="A controller compares the output of a system with the target and pushes in proportion to the error. Push harder and it responds faster, until the pushes arrive so late that they feed the swing. Raise the gain and watch the curve approach −1."
        demo={<NyquistTest />}
        minHeight={1060}
      >
        <DeepDive title="From the argument principle to Nyquist’s test" accentColor="orange">
          <p>
            Describe the system by its transfer function G(s): the response to a signal e<sup>st</sup> is G(s)e<sup>st</sup>. With gain k and negative feedback the closed loop has transfer function kG/(1 + kG). It is unstable when 1 + kG(s) has a zero with positive real part, since the matching e<sup>st</sup> then grows.
          </p>
          <p>
            Take the loop that runs along the imaginary axis and closes far away round the right half-plane. Going round it clockwise, 1 + kG circles 0 clockwise Z − P times, which is to say that kG circles −1. P counts the unstable poles of G, which are known. So a plot of kG(iω), which can be measured by feeding in sine waves, gives Z.
          </p>
          <p>
            Harry Nyquist of Bell Laboratories published the test in 1932, to explain why some telephone amplifiers with feedback sang and others did not. Felix Strecker had found it at Siemens in 1930. As stated here, G must die away at high frequency and have no poles on the imaginary axis.
          </p>
        </DeepDive>
      </Part>

      <Takeaways
        points={[
          'The number of turns of f(z) round 0, as z goes round a loop, is the number of zeros minus the number of poles inside.',
          'A change smaller than |f| on the loop cannot alter the number of zeros inside it.',
          'A feedback loop is stable when the curve kG(iω) goes round −1 anticlockwise once for each unstable pole of G.',
          'The count needs only values on the boundary, which can be measured.',
        ]}
      >
        <ModuleLink href="/topology/winding-numbers">Topology: Winding Numbers</ModuleLink>, <LessonLink to="residues">The Residue Theorem</LessonLink> and <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for stability in time.
      </Takeaways>
    </ComplexPageLayout>
  );
}
