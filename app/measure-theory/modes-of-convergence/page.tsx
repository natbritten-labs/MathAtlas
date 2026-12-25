import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { SequenceLab } from '@/components/MeasureTheory/Modes/SequenceLab';
import { WhatImpliesWhat } from '@/components/MeasureTheory/Modes/WhatImpliesWhat';
import { FindASubsequence } from '@/components/MeasureTheory/Modes/FindASubsequence';

export default function ModesOfConvergencePage() {
  return (
    <MeasureTheoryPageLayout slug="modes-of-convergence">
      <PageHeader title="Modes of Convergence" theme="rose">
        <p>
          A sequence of numbers either goes to 0 or it does not. A sequence of functions can do it in some ways and not in others. Its values may shrink everywhere while its area stays put, or its area may shrink while no single point ever comes to rest.
        </p>
      </PageHeader>

      <DemoSection title="Ten Ways to Shrink" try="Press Run, then compare the typewriter with the pancake and the spike." demo={<SequenceLab />} minHeight={1000}>
        <Theorem kind="Definitions" accent="rose">
          f<sub>n</sub> → f <strong>almost everywhere</strong> if the values converge except on a set of measure 0; <strong>in measure</strong> if μ(|f<sub>n</sub> − f| &gt; ε) → 0 for every ε &gt; 0; <strong>in L<sup>p</sup></strong> if ∫ |f<sub>n</sub> − f|<sup>p</sup> → 0; <strong>almost uniformly</strong> if for every δ &gt; 0 the convergence is uniform off some set of measure less than δ.
        </Theorem>
        <Prose>
          The lines in the lower picture belong to these notions. Uniform convergence means that the largest value sinks to 0. Convergence in measure means that the length above any fixed height does. The integral and the integral of the square give convergence in L<sup>1</sup> and in L<sup>2</sup>. Convergence at almost every point has no such line, because it cannot be read off from the size of one function at a time.
        </Prose>
      </DemoSection>

      <DemoSection title="What Forces What" try="Ask whether one kind of convergence forces another, watch the sequence that settles it, and change the conditions." demo={<WhatImpliesWhat />} minHeight={1200}>
        <Prose>
          Where the map has a chain of arrows, one kind forces the other. Where it has none, one of the ten sequences is a counterexample, and the demo names it. A finite total length adds some arrows, and an integrable ceiling adds others. The second set includes the theorem of dominated convergence.
        </Prose>
        <TheoremProof kind="Claim" name="Markov’s inequality at work" accent="rose" statement={<>Convergence in L<sup>1</sup> forces convergence in measure.</>}>
          <p>Where |f<sub>n</sub> − f| is above ε, the constant ε lies below it. So</p>
          <Formula>
            ε · μ(|f<sub>n</sub> − f| &gt; ε) ≤ ∫ |f<sub>n</sub> − f| dμ → 0.
          </Formula>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Tame the Typewriter" try="Tap strokes to pick them. Choose endlessly many in your mind so that almost every point is left alone in the end." demo={<FindASubsequence />} minHeight={860}>
        <TheoremProof kind="Theorem" name="Frigyes Riesz" accent="rose" statement={<>If f<sub>n</sub> → f in measure, then some subsequence converges to f at almost every point.</>}>
          <p>
            For each k choose a later n(k) for which the set A<sub>k</sub> where |f<sub>n(k)</sub> − f| &gt; 2<sup>−k</sup> has measure less than 2<sup>−k</sup>. The sets A<sub>k</sub>, A<sub>k+1</sub>, … together have measure less than 2<sup>−k</sup> + 2<sup>−k−1</sup> + … = 2<sup>1−k</sup>. A point outside all of them has |f<sub>n(j)</sub> − f| ≤ 2<sup>−j</sup> for every j ≥ k, so it settles. The points that never get out lie in sets of measure 2<sup>1−k</sup> for every k, so they have measure 0.
          </p>
        </TheoremProof>
        <DeepDive title="No distance measures convergence almost everywhere" accentColor="rose">
          <p>
            Convergence in measure and in L<sup>p</sup> can both be written as “the distance goes to 0” for a suitable distance between functions. Convergence almost everywhere cannot. For any distance there is a simple rule: if every subsequence contains a further subsequence that converges to f, then the whole sequence does. The typewriter breaks the rule. Every subsequence of it goes to 0 in measure, so by Riesz’s theorem it contains one that goes to 0 almost everywhere. Yet the typewriter does not.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Functions can converge at points, in size, or in how much of the axis they still trouble.</li>
          <li>Convergence in measure is forced by most of the others, on a set of finite measure by all of them.</li>
          <li>Everything that is not forced has a counterexample made of simple blocks.</li>
          <li>Convergence in measure always hides a subsequence that converges at almost every point.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="convergence-theorems">The Convergence Theorems</LessonLink> for limits and integrals, <LessonLink slug="lp-spaces">L<sup>p</sup> Spaces</LessonLink> for the distances, and <ModuleLink href="/probability/law-of-large-numbers">The Law of Large Numbers</ModuleLink>, which comes in a weak form and a strong one for this very reason.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
