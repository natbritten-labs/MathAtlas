import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { ConvergenceLandscape } from '@/components/RealAnalysis/FunctionSequences/ConvergenceLandscape';
import { PointwiseConvergenceDemo } from '@/components/RealAnalysis/FunctionSequences/PointwiseConvergenceDemo';
import { UniformConvergenceDemo } from '@/components/RealAnalysis/FunctionSequences/UniformConvergenceDemo';

export default function FunctionSequencesPage() {
  return (
    <RealAnalysisPageLayout slug="function-sequences">
      <Opening title="Sequences of Functions">
        Numbers can approach a number. Whole curves can approach a curve, too, but in more than one sense. In the weaker sense every point gets there in its own time. In the stronger one they all arrive together. The difference decides what survives in the limit.
      </Opening>

      <Part
        title="A Land With an Edge at Infinity"
        intro={<>The curves f<sub>1</sub>, f<sub>2</sub>, f<sub>3</sub>, … stand one behind the other, squeezed closer and closer so that n = ∞ fits in the picture. The violet line at that edge is the limit. Turn the land, and walk.</>}
        demo={<ConvergenceLandscape />}
        minHeight={900}
      >
        <Prose>Between two whole numbers the formula is used with a fractional n, to make the land smooth. The bright lines are the functions themselves.</Prose>
      </Part>

      <Part
        title="Everyone in Their Own Time"
        intro={<>Drag across the picture to choose an x. The bar below it shows how long that x has to wait before the curves stay within ε of the limit.</>}
        demo={<PointwiseConvergenceDemo />}
        minHeight={1050}
      >
        <Fact kind="Definition" name="pointwise convergence">
          f<sub>n</sub> tends to f pointwise if for every x and every ε &gt; 0 there is an N such that |f<sub>n</sub>(x) − f(x)| &lt; ε for all n ≥ N. The N may depend on x.
        </Fact>
        <Prose>The waits in the picture are measured: a computer looks at many n up to one million and reports the last time the distance was too large. For x<sup>n</sup> you can work it out by hand. The wait is about log ε / log x, and it grows without bound as x comes near 1.</Prose>
      </Part>

      <Part
        title="The Whole Graph in a Tube"
        intro={<>Now one n has to serve every x. Make the tube around the limit as thin as you like, and look for an n that puts the whole graph inside.</>}
        demo={<UniformConvergenceDemo />}
        minHeight={1100}
      >
        <Fact kind="Definition" name="uniform convergence">
          f<sub>n</sub> tends to f uniformly if the largest distance sup |f<sub>n</sub>(x) − f(x)| over all x tends to 0.
        </Fact>
        <Proved kind="Theorem" name="uniform limit theorem" statement={<>If continuous functions f<sub>n</sub> tend to f uniformly, then f is continuous.</>}>
          <p>Take a point a and any ε. Choose one n for which f<sub>n</sub> is within ε/3 of f everywhere. As f<sub>n</sub> is continuous, there is a δ such that f<sub>n</sub>(x) is within ε/3 of f<sub>n</sub>(a) whenever |x − a| &lt; δ.</p>
          <p>Go from f(x) to f<sub>n</sub>(x), on to f<sub>n</sub>(a), and from there to f(a). That is three steps, each shorter than ε/3. So f(x) is within ε of f(a).</p>
        </Proved>
        <Drawer title="A test that needs no limit: Weierstrass’s M-test">
          <p>Suppose the functions are added up, as in f<sub>1</sub>(x) + f<sub>2</sub>(x) + …, and each has a ceiling: |f<sub>k</sub>(x)| ≤ M<sub>k</sub> for every x. If the numbers M<sub>k</sub> have a finite sum, then the series of functions converges uniformly.</p>
          <p>The reason: whatever x is, everything after term n adds up to at most M<sub>n+1</sub> + M<sub>n+2</sub> + …. This is the tail of a convergent series, so it tends to 0, and it does not mention x.</p>
          <p>For instance sin(k<sup>2</sup>x)/k<sup>2</sup> has the ceiling 1/k<sup>2</sup>. So these waves add up to a continuous function.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Pointwise convergence lets every x take its own time; uniform convergence sets one time for all.</>,
          <>Continuous functions can have a broken limit, but not if they converge uniformly.</>,
          <>To test for uniform convergence, follow the largest distance, not the distance at one point.</>,
        ]}
      >
        <LessonLink slug="when-limits-swap">When Limits Swap</LessonLink> for what happens to integrals, <LessonLink slug="monsters">Monsters</LessonLink> for a uniform limit with corners everywhere, and <ModuleLink href="/fourier/convergence-and-gibbs">Convergence and Gibbs</ModuleLink> for waves that overshoot a jump.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
