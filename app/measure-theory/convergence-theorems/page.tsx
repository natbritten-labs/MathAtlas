import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { ConvergenceTheoremsDemo } from '@/components/MeasureTheory/Limits/ConvergenceTheoremsDemo';
import { WhereAreaEscapes } from '@/components/MeasureTheory/Limits/WhereAreaEscapes';
import { FatouCells } from '@/components/MeasureTheory/Limits/FatouCells';

export default function ConvergenceTheoremsPage() {
  return (
    <MeasureTheoryPageLayout slug="convergence-theorems">
      <PageHeader title="The Convergence Theorems" theme="rose">
        <p>
          A spike of area 1 grows taller and thinner. At every point but one its height is soon 0, so the limit has area 0. Yet no spike ever had an area other than 1. When may a limit be moved through an integral? Lebesgue’s theory answers with three short theorems, and they are the main reason why analysts took it up.
        </p>
      </PageHeader>

      <DemoSection title="Three Theorems and Their Conditions" try="Pick a theorem, press Run, and watch the bars. Then switch the condition on and run it again." demo={<ConvergenceTheoremsDemo />} minHeight={900}>
        <Theorem name="Monotone convergence, Beppo Levi 1906" accent="rose">
          If 0 ≤ f<sub>1</sub> ≤ f<sub>2</sub> ≤ … at every point, then the integral of the limit is the limit of the integrals. Infinite values are allowed.
        </Theorem>
        <Theorem name="Fatou’s lemma, 1906" accent="rose">
          If no f<sub>n</sub> is negative, then ∫ lim inf f<sub>n</sub> ≤ lim inf ∫ f<sub>n</sub>.
        </Theorem>
        <Theorem name="Dominated convergence, Lebesgue" accent="rose">
          If f<sub>n</sub> → f at almost every point, and |f<sub>n</sub>| ≤ g for one function g with a finite integral, then ∫ f<sub>n</sub> → ∫ f.
        </Theorem>
      </DemoSection>

      <DemoSection title="Where the Area Escapes" try="Drag the amber point over the map. Cross the white line and see the verdict change." demo={<WhereAreaEscapes />} minHeight={920}>
        <Prose>
          Block number n has height n<sup>a</sup> and stands on the interval from 0 to n<sup>−b</sup>, so its area is n<sup>a−b</sup>. The map shows what becomes of every such family. Area can leave upwards, over a single point, or sideways, along an endless axis.
        </Prose>
        <Prose>
          The dashed curve is the least ceiling over the whole family. Where its area is finite, dominated convergence applies. On and beyond the white line it is infinite, except in the middle of the map, where the blocks do not change at all. In this family a ceiling is just what decides whether area escapes. In general it is a safe condition and not a necessary one: blocks of height 1 and width 1/n, set side by side along the axis, have areas that go to 0, but all together they need a ceiling of infinite area.
        </Prose>
      </DemoSection>

      <DemoSection title="Beat Fatou" try="Tap the cells to change the heights, and try to make the first number larger than the second." demo={<FatouCells />} minHeight={760}>
        <TheoremProof
          kind="Theorem"
          name="dominated convergence, from Fatou"
          accent="rose"
          statement={<>If f<sub>n</sub> → f at almost every point and |f<sub>n</sub>| ≤ g with ∫ g finite, then ∫ f<sub>n</sub> → ∫ f.</>}
        >
          <p>Neither g + f<sub>n</sub> nor g − f<sub>n</sub> is ever negative. Fatou’s lemma for each of them gives</p>
          <Formula>
            ∫ g + ∫ f ≤ ∫ g + lim inf ∫ f<sub>n</sub>, and ∫ g − ∫ f ≤ ∫ g − lim sup ∫ f<sub>n</sub>.
          </Formula>
          <p>
            Since ∫ g is finite it can be taken away on both sides, and lim sup ∫ f<sub>n</sub> ≤ ∫ f ≤ lim inf ∫ f<sub>n</sub>. The lower limit is never above the upper one, so both are equal to ∫ f.
          </p>
        </TheoremProof>
        <DeepDive title="Why Fatou’s lemma holds" accentColor="rose">
          <p>
            Let g<sub>n</sub> be the greatest lower bound of f<sub>n</sub>, f<sub>n+1</sub>, f<sub>n+2</sub> and so on, point by point. It lies below all of them, so ∫ g<sub>n</sub> is at most each of their integrals. As n grows, fewer functions are left to compare, so g<sub>n</sub> rises, and its limit is the lower limit of the f<sub>n</sub>. Monotone convergence then takes the integral through. The demo shows the same thing with a pattern that repeats, where g<sub>n</sub> is the row of teal bars from the start.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Rising functions that are never negative always take their integrals with them.</li>
          <li>For functions that are never negative, area may be lost in the limit but never gained.</li>
          <li>One ceiling with finite area over the whole sequence stops area from escaping.</li>
          <li>Such a ceiling is a safe condition. Some sequences behave well without one.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="modes-of-convergence">Modes of Convergence</LessonLink> for what “converge” may mean, <ModuleLink href="/fourier/convergence-and-gibbs">Convergence and Gibbs</ModuleLink> for limits of waves, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits of functions.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
