import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { GrowWebDemo } from '@/components/Cosmology/Web/GrowWebDemo';
import { WebInSpaceDemo } from '@/components/Cosmology/Web/WebInSpaceDemo';
import { ColdOrWarmDemo } from '@/components/Cosmology/Web/ColdOrWarmDemo';

export const metadata: Metadata = {
  title: 'The Cosmic Web | Cosmology | MathAtlas',
  description:
    'Grow the web of galaxies from the ripples of the young universe, live in two and three dimensions, with as much dark matter as you like, cold or warm.',
};

export default function TheCosmicWebPage() {
  return (
    <CosmologyPageLayout slug="the-cosmic-web">
      <PageHeader title="The Cosmic Web" theme="cyan">
        <p>The early universe was almost perfectly smooth. Today there are galaxies, strung along threads hundreds of millions of light years long, with huge empty spaces between them. Gravity did this, given time and enough matter that does not feel light. Here you can let it work.</p>
      </PageHeader>

      <DemoSection title="Grow a Universe" try="Grow it from the start. Then take away the dark matter, or the dark energy, and grow it again." demo={<GrowWebDemo />} minHeight={1250}>
        <Prose>
          A place with slightly more matter pulls more in. In a box that stood still, this would run away faster and faster. In a growing universe the matter around it is carried off at the same time, so the contrast rises only slowly.
        </Prose>
        <Formula>
          δ̈ + 2Hδ̇ = 4πGρ̄ δ , so δ ∝ a while matter rules
        </Formula>
        <Prose>
          The contrast can grow a thousandfold since the fog cleared, if all matter takes part. But the spots in the microwave background were only one part in 100,000 for ordinary matter. That is not enough to make a single galaxy. Dark matter had a head start: it could begin to gather while gas was still held up by light. When the gas was set free, it fell into hollows that were already there.
        </Prose>
        <DeepDive title="How the simulation works" accentColor="cyan">
          <p>Each particle shares its mass among the nearest cells of a grid. From the density on the grid a Fourier transform gives the gravity everywhere at once, and all particles take a step. This is known as the particle-mesh method. The start is a random set of ripples with the strengths that follow from Planck’s measurements and the known behaviour of dark matter.</p>
          <p>Professional simulations do the same with up to trillions of particles and with finer forces, and some of them follow gas, stars and black holes as well. The large web comes out much like this one. The galaxies inside it are the hard part.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Same in Space" try="Turn the cube while it grows. Then cut a thin slice, or show only the knots." demo={<WebInSpaceDemo />} minHeight={1150}>
        <Prose>
          Matter first falls together along one direction and makes walls. Walls drain into the threads where they meet, and threads into knots. Yakov Zeldovich saw in 1970 that it had to happen in this order. In the early 1980s astronomers in Estonia, the Soviet Union and the United States found the walls, threads and voids in the real sky. In 1986 Valérie de Lapparent, Margaret Geller and John Huchra published a slice of sky in which galaxies lie on the surfaces of bubbles.
        </Prose>
      </DemoSection>

      <DemoSection title="How Fast Was Dark Matter?" try="Make the particles lighter, and with it faster, until the small knots disappear. Then look at the curve." demo={<ColdOrWarmDemo />} minHeight={1450}>
        <Prose>
          The web even tells us something about what dark matter is. If its particles had been moving fast in the young universe, they would have smoothed out all small ripples. So the smallest things that exist set a limit. This is how the known neutrinos were ruled out as the dark matter in the 1980s, before anyone knew their mass.
        </Prose>
        <DeepDive title="Weighing with bent light" accentColor="cyan">
          <p>Dark matter in the web can be mapped. It bends light from galaxies behind it, and their images are stretched by about one percent, in patterns that show up only in the average over many millions of them. The Dark Energy Survey published its final result from 140 million galaxies in January 2026. The web comes out slightly smoother than the microwave background predicts, by 1.8 to 2.6 standard errors, depending on how one compares. Other surveys see less of a difference. It may be chance or a detail of how gas is blown about, and more data are on the way: Euclid plans its first cosmology results for June 2027, and the Rubin Observatory began its survey in June 2026.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Galaxies lie along a web of threads and knots around great voids. Gravity made it from ripples of one part in 100,000.</li>
          <li>Without dark matter there would have been too little time to form galaxies.</li>
          <li>Dark energy slows the growth of the web and has nearly brought it to a stop.</li>
          <li>Dark matter must have been slow, or small galaxies would be missing.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for the transform at the heart of the simulation, <ModuleLink href="/relativity/gravity-bends-light">Gravity Bends Light</ModuleLink> for lenses, and <Link href="/cosmology/dark-matter" className={LINK}>Dark Matter</Link> for the evidence in single galaxies.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
