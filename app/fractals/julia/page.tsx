import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { FollowAPoint } from '@/components/Fractals/Julia/FollowAPoint';
import { JuliaExplorer } from '@/components/Fractals/Julia/JuliaExplorer';
import { PullBack } from '@/components/Fractals/Julia/PullBack';

export default function JuliaPage() {
  return (
    <FractalsPageLayout slug="julia">
      <PageHeader title="Julia Sets" theme="teal">
        <p>
          Take a point of the plane, square it as a complex number, add a fixed number c, and do it again. Some starts fly off to infinity and some stay for ever. The Julia set of c is the border between them, and it is almost never a smooth curve.
        </p>
      </PageHeader>

      <DemoSection title="Follow One Point" try="Drag the blue starting point, then the amber c. Then colour every start by its fate." demo={<FollowAPoint />} minHeight={820}>
        <Prose>
          Squaring a complex number squares its distance from 0 and doubles its angle. So with c = 0 there is no mystery: starts inside the unit circle fall to 0, starts outside it fly away, and the Julia set is the circle itself. Any other c pushes every
          point sideways after each squaring, and the circle buckles.
        </Prose>
        <Prose>
          On the border itself the motion is chaotic. However close two starts on it are, squaring soon carries them apart, yet the border is mapped onto itself: a point of the Julia set never leaves it.
        </Prose>
      </DemoSection>

      <DemoSection title="The Explorer" try="Drag c about the small Mandelbrot set, or pick a famous one. Then zoom in on an edge." demo={<JuliaExplorer />} minHeight={1150}>
        <Prose>
          The dark region holds the starts that had not escaped when the counting stopped. Together with its edge it is called the filled Julia set. When c is in the Mandelbrot set the filled set is in one piece. When c has left, nothing is held but dust, and
          the dark specks that remain in the picture are starts that need more steps.
        </Prose>
        <Prose>
          Gaston Julia, who had been badly wounded in the First World War, published the theory in 1918 in a long memoir that won a prize from the French Academy of Sciences. Pierre Fatou found much of it independently at the same time. Neither ever saw a picture like
          these.
        </Prose>
      </DemoSection>

      <DemoSection title="One Piece or Dust" try="Pull the disc back one round at a time, and watch what happens when c is left outside." demo={<PullBack />} minHeight={820}>
        <Prose>
          Run the rule backwards. The starts still inside a large disc after one step are the points whose squares, plus c, land in the disc. After two steps they are the points that land in that region, and so on. The filled Julia set is what all these regions
          have in common.
        </Prose>
        <TheoremProof kind="Theorem" name="Fatou and Julia, about 1918" statement={<>The Julia set of z² + c is connected if the orbit of 0 stays bounded. If the orbit of 0 escapes, no two of its points are connected.</>}>
          <p>
            Going back means taking w to the two square roots ±√(w − c). They are different unless w = c, whose only square root is 0. Let D be a large disc and D<sub>n</sub> the starts still in D after n steps, so that D<sub>n+1</sub> consists of the
            square roots of D<sub>n</sub> − c.
          </p>
          <p>
            If c is in D<sub>n</sub>, going once round its edge goes once round c, and the square root comes back with its sign changed. The two halves join, and D<sub>n+1</sub> is a single disc-like region. If the orbit of 0 is bounded this
            happens at every round, and a nest of such regions, each inside the last, has a connected intersection.
          </p>
          <p>
            If the orbit of 0 escapes, some D<sub>n</sub> leaves c out. Then the two square roots never meet and D<sub>n+1</sub> is two separate copies. From there on every piece splits in two at every round. The square roots shrink the pieces by at least a
            fixed factor, measured by a suitable distance, so each nest of pieces closes down on a single point.
          </p>
        </TheoremProof>
        <Prose>
          The test involves only one orbit, that of 0, and that is what makes a <LessonLink slug="mandelbrot">map of all Julia sets</LessonLink> possible.
        </Prose>
        <DeepDive title="Why the edge looks the same all over" accentColor="teal">
          <p>
            Take any small disc that meets the Julia set and apply the rule to it again and again. After finitely many steps its images cover the whole Julia set. Near almost every point the rule is a turn and a stretch, so the small part is a slightly bent
            copy of the whole. That is self-similarity, though not of the exact kind that a <LessonLink slug="fractal-geometry">Koch curve</LessonLink> has.
          </p>
          <p>
            It also means that the Julia set can be drawn backwards: start anywhere on it, take a square root at random at each step, and the points fill it in, as in <LessonLink slug="the-chaos-game">the chaos game</LessonLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The filled Julia set of c is the set of starts whose orbits under z² + c stay bounded. The Julia set is its edge.</li>
          <li>The orbit of 0 decides everything: if it is bounded the Julia set is in one piece, and if it escapes the set is dust.</li>
          <li>Only c = 0 and c = −2 give a smooth curve, a circle and a segment.</li>
          <li>Any small part of a Julia set, carried forward, soon covers all of it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/collatz-conjecture/beyond-the-integers">Beyond the Integers</ModuleLink> for the same colouring applied to the Collatz rule, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for what squaring does to
          the plane.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
