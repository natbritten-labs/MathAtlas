import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { EpsilonNDefinition } from '@/components/RealAnalysis/Sequences/EpsilonNDefinition';
import { ConvergentSequenceExplorer } from '@/components/RealAnalysis/Sequences/ConvergentSequenceExplorer';
import { BoundedMonotoneDemo } from '@/components/RealAnalysis/Sequences/BoundedMonotoneDemo';

export default function SequencesPage() {
  return (
    <RealAnalysisPageLayout slug="sequences">
      <Opening title="Sequences and Limits">
        “It gets closer and closer” is not good enough. The numbers 1/n get closer and closer to −1 as well. What makes 0 their limit is that they get as close as anyone could demand, and then stay there.
      </Opening>

      <Part
        title="The ε–N Game"
        intro={<>Your opponent names a tolerance ε. You answer with a number N, and every term from there on has to be inside the violet band. Drag N, and drag L if you think the limit is somewhere else.</>}
        demo={<EpsilonNDefinition />}
        minHeight={900}
      >
        <Fact kind="Definition" name="limit of a sequence">
          a<sub>n</sub> → L means: for every ε &gt; 0 there is an N such that |a<sub>n</sub> − L| &lt; ε for all n ≥ N.
        </Fact>
        <Prose>The order matters. The opponent speaks first, and your N may depend on ε. The sequence (−1)<sup>n</sup> shows what losing looks like: wherever you put L, a small enough ε leaves infinitely many terms outside.</Prose>
        <Proved kind="Theorem" statement={<>A sequence has at most one limit.</>}>
          <p>Suppose L and M were both limits, a distance d &gt; 0 apart. Take ε = d/2. From some term on all terms are closer than d/2 to L, and from some term on they are all closer than d/2 to M. A late enough term does both, so L and M are less than d/2 + d/2 = d apart. They are not.</p>
        </Proved>
      </Part>

      <Part
        title="All of Infinity on One Screen"
        intro={<>Term n stands at the position 1 − 1/n, so the whole endless sequence fits and infinity is a real place at the edge. Travel towards it.</>}
        demo={<ConvergentSequenceExplorer />}
        minHeight={850}
      >
        <Prose>Nothing at the start of a sequence has any influence on its limit. You can change the first million terms and the point at infinity stays where it is. Convergence means that the picture can be completed there by a single point, in just one way.</Prose>
      </Part>

      <Part
        title="One Way, and Never Past a Wall"
        intro={<>Type a rule and repeat it. Up to the curve gives the next value, across to the dashed line makes it the current one. Drag the starting value.</>}
        demo={<BoundedMonotoneDemo />}
        minHeight={950}
      >
        <Proved kind="Theorem" name="monotone convergence" statement={<>A sequence that never goes down and never passes some bound has a limit.</>}>
          <p>The set of its terms is bounded, so by completeness it has a least upper bound s. Take any ε &gt; 0. The number s − ε is smaller than s, so it is not an upper bound, and some term a<sub>N</sub> is larger than s − ε. All later terms are at least a<sub>N</sub> and at most s. So they all lie within ε of s.</p>
        </Proved>
        <Drawer title="What the theorem does for √(2 + √(2 + √(2 + …)))">
          <p>Start with 0 and repeat x → √(2 + x). If x is less than 2, then √(2 + x) is less than √4 = 2, so the run never reaches 2. And √(2 + x) is larger than x as long as x is between 0 and 2, because 2 + x − x<sup>2</sup> = (2 − x)(1 + x) is positive there. So the run climbs and is bounded: it has a limit L.</p>
          <p>Only now may we calculate. Letting n grow on both sides gives L = √(2 + L), so L = 2. The same calculation for x → 2x + 1 gives L = −1, which is nonsense for a run that starts at 0 and climbs past every bound. Without first knowing that there is a limit, the algebra proves nothing.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A limit is won in a game: whatever ε the opponent names, you can name an N after which every term is within ε.</>,
          <>The limit depends only on what happens far out, and there is at most one.</>,
          <>A sequence that moves one way only and stays bounded must converge, because the real line has no holes.</>,
          <>Bounded alone is not enough: (−1)<sup>n</sup> never settles.</>,
        ]}
      >
        <LessonLink slug="limsup-and-subsequences">Limsup and Subsequences</LessonLink> for sequences that do not settle, <ModuleLink href="/differential-calculus/limits">Limits</ModuleLink> for limits of functions, and <ModuleLink href="/fractals/bifurcation">Bifurcation</ModuleLink> for what the rule 3.2x(1 − x) is hiding.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
