import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { BraidRodsDemo } from '@/components/Chaos/Mixing/BraidRodsDemo';
import { TakeItBackDemo } from '@/components/Chaos/Mixing/TakeItBackDemo';
import { TwoRodsDemo } from '@/components/Chaos/Mixing/TwoRodsDemo';

export const metadata: Metadata = {
  title: 'Mixing by Stirring | Chaos | MathAtlas',
  description:
    'Stir dye with two rods, take your own strokes back, and braid three rods so that any fluid must be stretched.',
};

export default function MixingPage() {
  return (
    <ChaosPageLayout slug="mixing">
      <PageHeader title="Mixing by Stirring" theme="fuchsia">
        <p>Why does milk disappear in coffee after a few turns of the spoon? Left to itself it would need hours. Stirring works because the paths of the fluid are chaotic, even when the fluid itself flows smoothly and slowly.</p>
      </PageHeader>

      <DemoSection title="Two Rods" try="Let it run, then choose Both at once and compare. Then try very short rounds." demo={<TwoRodsDemo />} minHeight={1300}>
        <Prose>
          Hassan Aref asked in 1984 what the simplest possible stirrer would be. The answer was two rods that take turns. If they spin together, the flow never changes, and each speck is a prisoner of its own closed track. If they take turns, the tracks of one cross the tracks of the other, and the dye is stretched and folded like dough.
        </Prose>
        <Prose>
          There is no turbulence here. The flow is as smooth as honey, and only the paths in it are chaotic. Aref called it chaotic advection. It matters wherever fluids are too thick, too small or too delicate for turbulence: in the mixing of plastics, in tiny laboratory chips, and in the Earth’s mantle.
        </Prose>
      </DemoSection>

      <DemoSection title="Take It Back" try="Drag through the heart until it is gone. Then take every stroke back." demo={<TakeItBackDemo />} minHeight={1000}>
        <Prose>
          In a slow and thick fluid, the motion has no memory of its own: when the rod goes back, so does everything else. Geoffrey Taylor showed it in a film of the 1960s with a drop of dye between two cylinders. He turned the handle until the dye had vanished, turned it back, and the drop was there again.
        </Prose>
        <Prose>
          Then what makes mixing final? Molecules wander by themselves, a tiny way each second. Without stirring that would take ages. But stirring draws the dye out into threads so fine that the short way is enough. Stretching does the work, and wandering makes it last.
        </Prose>
      </DemoSection>

      <DemoSection title="Braids" try="Compare Lr with LR. Only the direction of one swap is different." demo={<BraidRodsDemo />} minHeight={1500}>
        <Prose>
          With three rods, something remarkable is possible. Draw their paths with time running downwards, and you have a braid. Some braids force every fluid to stretch, with a factor that can be read off the braid, whatever the fluid is and however exactly the rods move. The mathematics goes back to William Thurston, who sorted all ways of rearranging a surface in the 1970s.
        </Prose>
        <Formula>
          Lr: growth of at least (3 + √5) / 2 ≈ 2.618 with every round
        </Formula>
        <DeepDive title="How a braid becomes a number" accentColor="fuchsia">
          <p>Describe a loop around the rods by two whole numbers that say how often it winds past them. A swap of two rods changes the pair by simple addition, so each swap is a table of four whole numbers, and a braid is their product. For Lr the product is the table with 2, 1 in the first row and 1, 1 in the second. Repeat it, and the entries are Fibonacci numbers.</p>
          <p>Add the two numbers on the diagonal. If the sum lies between −2 and 2, nothing needs to grow for ever. If it is larger in size, the braid stretches, by the larger root of x² − (sum) x + 1. For Lr that is the square of the golden ratio. Machines that pull taffy do the same with moving arms.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A flow can be perfectly smooth and still send the specks in it along chaotic paths.</li>
          <li>Slow stirring alone can be undone. Together with the wandering of molecules it cannot.</li>
          <li>With three rods, the pattern of a braid can force stretching in any fluid.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/stretch-and-fold" className={LINK}>Stretch and Fold</Link> for the same idea in a map, <ModuleLink href="/knot-theory">Knot Theory</ModuleLink> for more about braids, and <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for why the milk never comes back.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
