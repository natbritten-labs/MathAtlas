import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { AttractorGallery } from '@/components/Fractals/Attractors/AttractorGallery';
import { StretchAndFold } from '@/components/Fractals/Attractors/StretchAndFold';
import { Attractor2DGallery } from '@/components/Fractals/Attractors/Attractor2DGallery';
import { AttractorDimension } from '@/components/Fractals/Attractors/AttractorDimension';

export default function AttractorsPage() {
  return (
    <FractalsPageLayout slug="attractors">
      <PageHeader title="Strange Attractors" theme="teal">
        <p>
          A marble in a bowl comes to rest. A clock settles into its tick. Some systems do neither. They are drawn to a shape and stay on it for ever, yet never pass the same place twice. In 1971 David Ruelle and Floris Takens called such shapes strange.
        </p>
      </PageHeader>

      <DemoSection title="Eight Flows" try="Go through the systems, and compare the three exponents of each." demo={<AttractorGallery />} minHeight={1000}>
        <Prose>
          In a flow with friction, volumes shrink, so the orbits must end up on something thin. In chaos, neighbours part, so they cannot end up at a point or on a simple loop. A <strong>strange attractor</strong> meets both demands: stretched in one direction, pressed flat in another, and folded
          so that it stays in a bounded space.
        </Prose>
        <DeepDive title="Can this happen in a plane?" accentColor="teal">
          <p>
            Not for a flow. In two dimensions an orbit cannot cross itself, and that hems it in. The theorem of Poincaré and Bendixson says that a bounded orbit of a smooth flow in the plane must approach a resting point, a closed loop, or a chain of resting points joined by orbits. Three
            dimensions are the fewest in which a flow can be chaotic. A map that jumps from point to point is not held back in this way, and one dimension is enough for it.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Stretch and Fold" try="Step through the first round, then play on." demo={<StretchAndFold />} minHeight={820}>
        <Prose>Michel Hénon, an astronomer, looked for the simplest map that would do what Lorenz’s flow does. He published it in 1976:</Prose>
        <Formula>x → 1 − 1.4 x² + y,  y → 0.3 x</Formula>
        <TheoremProof
          kind="Theorem"
          name="a constant squeeze"
          statement="Hénon’s map multiplies the area of every region by exactly 0.3, and no two points are sent to the same place."
        >
          <p>
            The map is three moves in a row. The bend (x, y) → (x, y + 1 − 1.4x²) slides each upright line along itself, which keeps areas. The squeeze (x, y) → (0.3x, y) multiplies them by 0.3. The turn (x, y) → (y, x) is a reflection, which keeps them.
          </p>
          <p>Each move can be undone, so the whole map can be undone, and two different points can never land on the same one.</p>
        </TheoremProof>
        <Prose>
          After 20 rounds a patch has less than a ten-thousand-millionth of its area, without any part of it being lost. It can only have become very long and very thin. A baker does the same with dough: stretch, fold, repeat. Two specks of flour side by side end up far apart.
        </Prose>
      </DemoSection>

      <DemoSection title="Portraits of Maps" try="Choose Clifford or De Jong and look for new ones at random." demo={<Attractor2DGallery />} minHeight={1100}>
        <Prose>
          Give almost any formula of this kind four numbers and you get a different picture. Some orbits run off to infinity, others settle to a few dots, and a good share fill out a shape. The sign of the largest exponent tells them apart, and the random search here uses it.
        </Prose>
      </DemoSection>

      <DemoSection title="The Dimension of an Attractor" try="Magnify Hénon’s attractor four times over." demo={<AttractorDimension />} minHeight={860}>
        <Prose>
          Cut across Hénon’s attractor and you meet a dust like Cantor’s. Along it you meet lines. The dimension is therefore 1 plus a fraction. James Kaplan and James Yorke proposed in 1979 that the fraction can be read off from the exponents: the rate of stretching divided by the rate of squeezing.
        </Prose>
        <Formula>D = 1 + λ<sub>1</sub> / |λ<sub>2</sub>|</Formula>
        <Prose>
          For Hénon’s map that gives about 1.26, and <LessonLink slug="measuring-roughness">counting boxes</LessonLink> gives nearly the same. Strictly, the formula is about a dimension that weights places by how often the orbit visits them. For maps of the plane Lai-Sang Young proved it in
          1982, for orbits distributed in the natural way. In higher dimensions it is a conjecture.
        </Prose>
        <Prose>
          Even for this map the central fact took time. Michael Benedicks and Lennart Carleson proved in 1991 that Hénon’s formula has a strange attractor for many values of its two numbers, all with a much stronger squeeze than 0.3. For the famous pair, 1.4 and 0.3, all the evidence comes from computation. A cycle far too long to notice
          has not been ruled out.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A strange attractor draws orbits in, keeps them, and still pulls neighbours apart.</li>
          <li>Stretching makes the chaos, squeezing makes it thin, and folding keeps it in one place.</li>
          <li>The Lyapunov exponents measure the stretching and squeezing, and their ratio gives an estimate of the dimension.</li>
          <li>For many famous examples the evidence is a computer’s, and a proof is still missing.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="lorenz">The Lorenz Attractor</LessonLink> for the first and best understood, <ModuleLink href="/diff-equations/phase-portraits">Phase Portraits</ModuleLink> for flows in the plane, <ModuleLink href="/chaos/stretch-and-fold">Stretch and Fold</ModuleLink> for how the layers are made, and <ModuleLink href="/classical-mechanics/chaos">Chaos</ModuleLink> without friction in mechanics.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
