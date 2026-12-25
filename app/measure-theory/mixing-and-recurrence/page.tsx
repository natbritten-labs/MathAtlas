import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { ScrambleAPicture } from '@/components/MeasureTheory/Ergodic/ScrambleAPicture';
import { TimeAgainstSpace } from '@/components/MeasureTheory/Ergodic/TimeAgainstSpace';
import { WaitForTheReturn } from '@/components/MeasureTheory/Ergodic/WaitForTheReturn';

export default function MixingPage() {
  return (
    <MeasureTheoryPageLayout slug="mixing-and-recurrence">
      <PageHeader title="Mixing and Recurrence" theme="rose">
        <p>
          Stir milk into coffee and it soon looks the same all through, although no drop of either has been lost. Stirring is a map that keeps volume. From that one property alone, measure theory can say a good deal about what happens in the long run.
        </p>
      </PageHeader>

      <DemoSection title="Scramble a Picture" try="Press Run. When the picture is lost, jump to three steps before the end and go on one step at a time." demo={<ScrambleAPicture />} minHeight={1000}>
        <Prose>
          The <strong>cat map</strong> sends the point (x, y) to (x + y, x + 2y) and wraps the result back into the square. Its determinant is 1, so it keeps area. Vladimir Arnold drew a cat to show what it does, and the name stuck.
        </Prose>
        <Theorem kind="Definition" accent="rose">
          A map T that keeps a probability measure μ is <strong>mixing</strong> if μ(A ∩ T<sup>−n</sup>B) → μ(A) μ(B) for all measurable A and B.
        </Theorem>
        <Prose>
          In the end, where a point is now tells you nothing about where it began. That is <LessonLink slug="probability-as-measure">independence</LessonLink>, reached by a rule without any chance in it. The cat map and the baker’s map mix. The slide and the shear do not.
        </Prose>
        <DeepDive title="Why the picture comes back" accentColor="rose">
          <p>
            On a grid of N × N cells the cat map only shuffles the cells, so some number of steps brings every one home. Freeman Dyson and Harold Falk showed in 1992 that this number is never more than 3N. A picture 100 cells wide has ten thousand cells and is back after 150 steps. Mixing on the true square does not contradict this. It is a statement about sets with area, and the cells of a grid stand for single points, whose total area is 0.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Time Against Space" try="Drag the ends of the arc and raise the number of steps. Then choose 2/5 of a turn." demo={<TimeAgainstSpace />} minHeight={960}>
        <Theorem name="Birkhoff’s ergodic theorem, 1931" accent="rose">
          Let T keep a probability measure μ, and let every set that T maps to itself have measure 0 or 1. Then for every integrable f and almost every x, the mean of f(x), f(Tx), …, f(T<sup>n−1</sup>x) converges to ∫ f dμ.
        </Theorem>
        <Prose>
          So one long orbit sees the whole space, and spends in each region a share of its time equal to the size of the region. Such maps are called <strong>ergodic</strong>. A turn through an irrational angle is ergodic but not mixing: it carries an arc round for ever without breaking it up. John von Neumann had proved a version for convergence in L<sup>2</sup> a little earlier, though his paper came out just after George Birkhoff’s.
        </Prose>
        <Prose>
          With independent coin tosses in place of the orbit, the theorem turns into the law of large numbers. Physicists had hoped for something like it since the nineteenth century, to explain why one jar of gas behaves like the average over all jars.
        </Prose>
      </DemoSection>

      <DemoSection title="Waiting to Come Home" try="Shrink the region and compare the first two numbers. Then switch to the shear." demo={<WaitForTheReturn />} minHeight={920}>
        <TheoremProof kind="Theorem" name="Poincaré’s recurrence theorem" accent="rose" statement={<>Let T keep a finite measure μ, and let A be any measurable set. Almost every point of A comes back to A.</>}>
          <p>
            Let N be the set of points of A that never return. If a point were in both T<sup>−m</sup>N and T<sup>−n</sup>N with m &lt; n, then its mth image would lie in N and come back to A after n − m more steps, which points of N never do. So the sets
          </p>
          <Formula>
            N, T<sup>−1</sup>N, T<sup>−2</sup>N, …
          </Formula>
          <p>have no point in common. All have the same measure as N, and their total is finite. So μ(N) = 0.</p>
        </TheoremProof>
        <Prose>
          Henri Poincaré found this in 1890, while studying the motion of three bodies under gravity, and Carathéodory gave a proof with measure theory in 1919. Mark Kac added the waiting time in 1947. If the map is ergodic, the mean time for the points of A to return is exactly 1/μ(A). On a grid this can be checked by counting: the paths of the points of A up to their return cover every cell that is ever visited, once each.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A map that keeps area can still lose every trace of where things began.</li>
          <li>If a map leaves no region to itself, long-time averages are averages over space, for almost every start.</li>
          <li>In a space of finite measure, almost every point of a set returns to it.</li>
          <li>The mean time to return is 1 divided by the size of the set, when the map is ergodic.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/billiards">Billiards</ModuleLink> for orbits that mix and orbits that do not, <ModuleLink href="/thermodynamics/the-arrow-of-time">The Arrow of Time</ModuleLink> for what recurrence means for a gas, and <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for how evenly a turning point spreads.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
