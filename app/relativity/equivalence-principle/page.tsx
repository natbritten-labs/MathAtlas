import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { EinsteinsElevator } from '@/components/Relativity/Falling/EinsteinsElevator';
import { FallingLightBeam } from '@/components/Relativity/Falling/FallingLightBeam';
import { PoundRebkaExperiment } from '@/components/Relativity/Falling/PoundRebkaExperiment';

export const metadata: Metadata = {
  title: 'The Equivalence Principle | Relativity | MathAtlas',
  description:
    'Try to tell a rocket from a planet inside a closed box, aim a lamp in a cabin where light falls, and repeat the Pound–Rebka experiment by counting gamma rays in a tower.',
};

export default function EquivalencePrinciplePage() {
  return (
    <RelativityPageLayout slug="equivalence-principle">
      <PageHeader title="The Equivalence Principle" theme="amber">
        <p>
          In 1907, in the patent office at Bern, Einstein was struck by what he later called the happiest thought of his life: someone falling from a roof does not feel their own weight. Everything he found about gravity starts there.
        </p>
      </PageHeader>

      <DemoSection title="Tell a Planet From a Rocket" try="Throw the ball in both boxes. Then cut the cable, and finally make the box far too big." demo={<EinsteinsElevator />} minHeight={950}>
        <Prose>
          Everything falls alike. A feather and a hammer dropped on the airless Moon land together, and the French satellite MICROSCOPE compared titanium and platinum in orbit and found no difference in their fall to within a few parts in 10<sup>15</sup>{' '}
          (final results, 2022). No other force is so even-handed. Einstein’s explanation is that falling things are the ones being left alone. The floor of your room is what pushes.
        </Prose>
        <Prose>
          The disguise works only in a small region and for a short time. In a large box, pull changes from place to place, and freely falling balls drift together or apart. That drift cannot be removed by any choice of viewpoint, and it is what general
          relativity calls <strong className="text-foreground">curvature</strong>.
        </Prose>
      </DemoSection>

      <DemoSection title="Light Has to Fall" try="Raise the aim until the light hits the target. Then let the cabin fall, and aim again." demo={<FallingLightBeam />} minHeight={1000}>
        <Formula>
          drop across a room of width L = gL² / 2c²
        </Formula>
        <Prose>
          Inside an accelerating cabin a beam of light bends, simply because the cabin moves on while the light crosses. If a cabin on a planet cannot be told from it, light bends near a planet too. No one has to assume that light has weight; it follows
          from the disguise being perfect.
        </Prose>
        <Prose>
          In 1911 Einstein used this argument for starlight passing the Sun, and got half of the right answer. The missing half is not in any small cabin. It comes from the way small cabins fit together around the Sun, in{' '}
          <Link href="/relativity/gravity-bends-light" className={LINK}>
            Gravity Bends Light
          </Link>
          .
        </Prose>
      </DemoSection>

      <DemoSection title="Weighing Light in a Tower" try="Count for a while with the source at the top. Then turn the experiment over and go on counting." demo={<PoundRebkaExperiment />} minHeight={1150}>
        <TheoremProof
          kind="Theorem"
          name="Gravity slows clocks"
          accent="amber"
          statement={<>Light that falls through a height h, where weight is g, arrives with its frequency raised by the fraction gh/c². A clock higher up therefore runs faster by the same fraction.</>}
        >
          <p>
            Replace gravity by a rocket pushing with g. While the light crosses the height h, for a time close to h/c, the floor gains speed gh/c towards it. The Doppler effect then raises the frequency by the fraction v/c = gh/c².
          </p>
          <p>
            Let the source be a clock that sends one wave per tick. In a tower where nothing changes, as many waves arrive each day as were sent. If they arrive at a higher rate by the clock at the bottom, that clock must be running slow.
          </p>
        </TheoremProof>
        <Prose>
          The effect in a tower of 22.5 metres is 2.5 parts in 10<sup>15</sup>. What made it measurable was the Mössbauer effect, found in 1958: iron nuclei held in a crystal give out gamma rays of extraordinarily pure frequency. Clocks have since
          become so good that in 2022 a group at JILA in Colorado saw the difference within a single cloud of atoms one millimetre tall.
        </Prose>
        <DeepDive title="Three principles of equivalence" accentColor="amber">
          <p>
            The <em>weak</em> principle says that all small bodies fall alike. <em>Einstein’s</em> principle adds that in a small falling laboratory all physics apart from gravity is that of special relativity, wherever and whenever you do it. The{' '}
            <em>strong</em> one includes gravity itself: even a body held together by its own gravity must fall like a pebble.
          </p>
          <p>
            The strong version is special to Einstein’s theory. It has been tested on a neutron star that orbits together with two white dwarfs, one near and one far. It falls towards the far one just as its light partner does, to about 2 parts in a
            million (Guillaume Voisin and colleagues, 2020).
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>In a small closed box, standing on a planet cannot be told from being pushed, nor falling from floating.</li>
          <li>So light bends downwards, and lower clocks run slower, by gh/c².</li>
          <li>Tides remain in free fall. They are the part of gravity that no viewpoint removes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/rotating-frames-and-acceleration" className={LINK}>
            Acceleration and Rotation
          </Link>{' '}
          for clocks in a real rocket,{' '}
          <Link href="/relativity/curved-spacetime" className={LINK}>
            Curved Spacetime
          </Link>{' '}
          for what tides mean, and <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for Newton’s gravity.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
