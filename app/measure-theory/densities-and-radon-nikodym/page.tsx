import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { LensOnAMixture } from '@/components/MeasureTheory/Densities/LensOnAMixture';
import { HistogramOfDust } from '@/components/MeasureTheory/Densities/HistogramOfDust';
import { BestGuess } from '@/components/MeasureTheory/Densities/BestGuess';

export default function DensitiesPage() {
  return (
    <MeasureTheoryPageLayout slug="densities-and-radon-nikodym">
      <PageHeader title="Densities and the Radon–Nikodym Theorem" theme="rose">
        <p>
          The density of a rod at a point is the mass of a short piece around it, divided by the length of the piece. That works for a smooth rod. It fails for a bead on a thread, and also for mass that is scattered over dust. When does a measure have a density? The answer is short, and much of modern probability rests on it.
        </p>
      </PageHeader>

      <DemoSection title="Three Kinds of Mass" try="Shrink the lens at 1/4, then on the atom, then in a gap, and compare the three lines." demo={<LensOnAMixture />} minHeight={1060}>
        <Theorem name="Lebesgue’s decomposition" accent="rose">
          Every finite measure on the line is the sum of three parts, in one way only: a part with a density, a part made of points with mass, and a <strong>singular continuous</strong> part, which gives every point mass 0 and yet lives on a set of length 0.
        </Theorem>
        <Prose>
          Divide mass by length in ever smaller windows. At almost every point the ratio converges to the density of the first part, and the other two leave no trace. They show up on their own sets of length 0, where the ratio runs off to infinity at almost every point of the mass.
        </Prose>
      </DemoSection>

      <DemoSection title="A Distribution with No Curve" try="Raise the number of bins for both sources, and add points when the bars look ragged." demo={<HistogramOfDust />} minHeight={820}>
        <Prose>
          Toss a coin for each digit of a number in base three, heads for 0 and tails for 2. The result is a perfectly good random number, and no value of it has positive probability. But its histogram never settles. All the probability sits on the <LessonLink slug="cantor-set">Cantor set</LessonLink>, which has length 0.
        </Prose>
        <Theorem name="Radon 1913, Nikodym 1930" accent="rose">
          Let μ and ν be measures that are finite, or can be cut into a list of finite parts. There is a function f ≥ 0 with ν(A) = ∫<sub>A</sub> f dμ for every measurable A if and only if ν(A) = 0 whenever μ(A) = 0. Such an f is unique, up to a set of μ-measure 0.
        </Theorem>
        <Prose>
          The condition is called <strong>absolute continuity</strong>. It is plainly needed, since an integral over a set of measure 0 is 0. The theorem says that nothing else can go wrong. Johann Radon proved it for measures on ordinary space, and Otto Nikodym in general. The function f is written dν/dμ, and it obeys the chain rule that the notation suggests.
        </Prose>
        <DeepDive title="A proof by dropping a perpendicular" accentColor="rose">
          <p>
            This idea is due to John von Neumann, who published it in 1940. Suppose both measures are finite, and work with functions whose square is integrable for μ + ν. Sending g to ∫ g dν is a linear map to numbers, and it is continuous. In a space with right angles every such map is a dot product with some fixed function h:
          </p>
          <Formula>∫ g dν = ∫ g h d(μ + ν).</Formula>
          <p>
            Taking for g the function that is 1 on a set shows that h lies between 0 and 1, almost everywhere. Where h = 1, the set has μ-measure 0, and so ν-measure 0 by assumption. Elsewhere move the ν-part to the first side: ∫ g (1 − h) dν = ∫ g h dμ. So the density is f = h / (1 − h).
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Best Guess" try="Change what you are told about the point, then paint on the first picture and watch the second follow." demo={<BestGuess />} minHeight={860}>
        <TheoremProof
          kind="Theorem"
          accent="rose"
          statement={<>Let X have a finite mean square. Among all guesses that use only the known facts, the mean of X over the points that share those facts has the least mean square error.</>}
        >
          <p>Write G for that mean and H for any other guess from the same facts. Both are constant on each set of points that share the facts, and X − G adds up to 0 there. So the mean of (X − G)(G − H) is 0, and</p>
          <Formula>
            E(X − H)<sup>2</sup> = E(X − G)<sup>2</sup> + E(G − H)<sup>2</sup>,
          </Formula>
          <p>which is least when H = G. This argument is for facts that sort the points into a list of sets of positive measure.</p>
        </TheoremProof>
        <Prose>
          G is the <strong>conditional expectation</strong> of X. In general the facts form a <LessonLink slug="sigma-algebras">sigma-algebra</LessonLink>, and each set of points that share them may have measure 0, so there is nothing to divide by. The Radon–Nikodym theorem provides G all the same, as the density of the measure A ↦ ∫<sub>A</sub> X on the sets that can be described by the facts. Andrei Kolmogorov used this in 1933 to give “the chance of A, given the exact value of Y” a
          clear meaning.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Mass on a line is a sum of a part with a density, a part of single points, and a part spread over dust.</li>
          <li>One measure has a density for another exactly when it gives 0 to every set to which the other does.</li>
          <li>A random number can have no density and no likely value at the same time.</li>
          <li>The best guess from partial knowledge is an average, and in general it is a density.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="building-measures">Building Measures</LessonLink> for where such measures come from, <ModuleLink href="/probability/conditional-probability">Conditional Probability</ModuleLink> for the simple case, and <ModuleLink href="/information-theory/kl-divergence">KL Divergence</ModuleLink>, which is an average of the logarithm of a density.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
