import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { IceAgeDemo } from '@/components/Chaos/Tipping/IceAgeDemo';
import { LakeDemo } from '@/components/Chaos/Tipping/LakeDemo';
import { NeuronDemo } from '@/components/Chaos/Tipping/NeuronDemo';

export const metadata: Metadata = {
  title: 'Tipping Points | Chaos | MathAtlas',
  description:
    'Dim the Sun until the Earth freezes over, push a lake past its limit while you watch the warning signs, and make a nerve cell fire.',
};

export default function TippingPointsPage() {
  return (
    <ChaosPageLayout slug="tipping-points">
      <PageHeader title="Tipping Points" theme="fuchsia">
        <p>Turn a dial a little and most things change a little. Now and then a tiny turn changes everything, and turning the dial back does not undo it. This is not chaos yet. But it is how orderly systems change their nature, and chaos, too, begins at such points.</p>
      </PageHeader>

      <DemoSection title="A Frozen Planet" try="Dim the Sun slowly until the ice wins. Then try to get the oceans back." demo={<IceAgeDemo />} minHeight={1050}>
        <Prose>
          Ice is white. A colder planet has more ice, throws more sunlight back into space and gets colder still. While the ice is near the poles, heat carried from the tropics holds it in check. Past a certain latitude nothing does, and the ice runs all the way to the equator.
        </Prose>
        <Prose>
          Between the two jumps the same Sun allows two climates. Which one you find depends on the past. A state that remembers in this way is said to show <em>hysteresis</em>, and it is the mark of a tipping point: the way back is not the way you came.
        </Prose>
        <DeepDive title="How did the real Earth thaw?" accentColor="fuchsia">
          <p>Not by a brighter Sun. The usual explanation is volcanoes. On a frozen planet rain and weathering stop, and these are what takes carbon dioxide out of the air. So the gas builds up for millions of years, until its greenhouse effect is strong enough to melt ice at the equator. Then the feedback runs backwards and the thaw is fast. Whether the seas were frozen completely, or kept a belt of open water, is still debated.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Can You See It Coming?" try="Let the load creep up and watch the blue line. When the lake has tipped, cut the load and see how far down you must go." demo={<LakeDemo />} minHeight={1250}>
        <Prose>
          Farmland leaks phosphorus into lakes. A clear lake buries much of it in its bed. If too much comes in, algae take over, the bed loses its oxygen and gives the phosphorus back. Then the lake feeds itself, and it stays murky even if the farmers improve.
        </Prose>
        <Prose>
          A system near its edge recovers slowly from small knocks, because the pull back to rest is growing weak. So each moment resembles the one before more and more, and the wobbles grow. In 2011 Stephen Carpenter and colleagues reported just such signs from a real lake in Michigan that they had been tipping on purpose, by adding large fish to its food web.
        </Prose>
        <Formula>
          time to recover from a knock ≈ 1 / √(distance to the edge)
        </Formula>
        <DeepDive title="How far can the warnings be trusted?" accentColor="fuchsia">
          <p>The slowing down is a theorem about one kind of tipping: a resting state that meets an unstable one and vanishes with it. A strong shock can knock a system over long before that, without any warning. A dial that moves fast can do it too. And records are often short, so the memory rises and falls by chance. Try several lakes: in some the blue line climbs in good time, in others it does nothing useful.</p>
          <p>The method has been applied to climate records, ice sheets and ocean currents. Such studies can say that a system behaves as if it were losing its hold. They cannot give a reliable date.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Cell Begins to Fire" try="Tap the cell gently, then harder. Then raise the current until it fires without you." demo={<NeuronDemo />} minHeight={1150}>
        <Prose>
          Here the dial does not remove the resting state. It takes away its grip. Below the threshold every disturbance dies out, although a strong one first goes on a long trip, and that trip is a nerve impulse. Above the threshold the smallest disturbance grows into a steady rhythm. This kind of change is named after Eberhard Hopf, and it starts hearts, flutes and squeaking brakes.
        </Prose>
        <Prose>
          A loop is as wild as two equations can get. With a third, such rhythms can break up in several ways, and <Link href="/chaos/routes-to-chaos" className={LINK}>Roads to Chaos</Link> follows three of them.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>At a tipping point a resting state disappears, and the system falls into another one that may be far away. Going back takes a much larger turn of the dial.</li>
          <li>Slow recovery and growing wobbles can warn of it. They are noisy, and some tipping points come without them.</li>
          <li>A resting state can also stay where it is and lose its grip. Then a rhythm starts by itself.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/diff-equations/bifurcations">Bifurcations</ModuleLink> in Differential Equations for the mathematics of these changes, and <Link href="/chaos/falling-into-step" className={LINK}>Falling into Step</Link> for many rhythms at once.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
