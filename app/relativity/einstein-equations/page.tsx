import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { StressEnergyVisualizer } from '@/components/Relativity/Matter/StressEnergyVisualizer';
import { MetricInMatterOutDemo } from '@/components/Relativity/Matter/MetricInMatterOutDemo';
import { GravTimeDilationMap } from '@/components/Relativity/Matter/GravTimeDilationMap';

export const metadata: Metadata = {
  title: 'Einstein’s Equations | Relativity | MathAtlas',
  description:
    'Let go of a ball of dust and read Einstein’s equations from its volume, write down a wormhole or a warp drive and see what matter it needs, and squeeze a star to its limit.',
};

export default function EinsteinEquationsPage() {
  return (
    <RelativityPageLayout slug="einstein-equations">
      <PageHeader title="Einstein’s Equations" theme="amber">
        <p>
          Curvature tells things how to fall. What tells spacetime how to curve? Einstein needed eight years to find out, and the answer can be said in one sentence about a small ball of dust.
        </p>
      </PageHeader>

      <DemoSection title="One Sentence About a Ball of Dust" try="Fill the space with matter, light or vacuum energy, and watch the volume of the ball." demo={<StressEnergyVisualizer />} minHeight={1050}>
        <TheoremProof
          kind="Theorem"
          name="Einstein’s equations in words"
          accent="amber"
          statement={
            <>
              Let go of a small ball of floating dust. At the first moment its volume V shrinks at the rate V″/V = −4πG (ρ + p<sub>x</sub> + p<sub>y</sub> + p<sub>z</sub>), where ρ is the energy density inside and the p are the pressures in the three directions (with c = 1). If this holds for every ball, in every state of
              motion, all of Einstein’s equations hold.
            </>
          }
        >
          <p>
            Neighbouring falling dust grains drift apart or together at a rate given by the curvature. For the volume only the sum over the three directions matters. That sum is one component of the Ricci tensor: V″/V = −R<sub>tt</sub>.
          </p>
          <p>
            Einstein’s equations R<sub>ab</sub> − ½R g<sub>ab</sub> = 8πG T<sub>ab</sub> can be turned round to R<sub>ab</sub> = 8πG(T<sub>ab</sub> − ½T g<sub>ab</sub>). For a ball at rest T<sub>tt</sub> = ρ and T = −ρ + p<sub>x</sub> + p<sub>y</sub> + p<sub>z</sub>, which gives R<sub>tt</sub> = 4πG(ρ + p<sub>x</sub> + p<sub>y</sub> + p<sub>z</sub>).
          </p>
          <p>A symmetric tensor is known once you know its value for every direction in time. So the statement for all moving balls gives back all ten equations.</p>
        </TheoremProof>
        <Prose>
          In empty space the volume of the ball is steady at first and only its shape can change. That is the tide. Newton’s law of gravity is hidden in this one sentence, as are black holes, gravitational waves and the expansion of the universe. The new thing,
          compared with Newton, is that pressure has weight.
        </Prose>
      </DemoSection>

      <DemoSection title="Pay for Your Spacetime" try="Look at what the wormhole needs. Then take the outside of a star, change a number in a formula, and see what appears." demo={<MetricInMatterOutDemo />} minHeight={1350}>
        <Formula>
          R<sub>ab</sub> − ½ R g<sub>ab</sub> = (8πG/c<sup>4</sup>) T<sub>ab</sub>
        </Formula>
        <Prose>
          On one side is geometry, computed from the metric and its first two derivatives. On the other is matter: energy, its flow, and pressure. Any metric at all solves these equations for <em>some</em> matter, so you can write down a warp drive and read off
          the bill. The hard direction is the other one. Given the matter, or none, find the metric. Karl Schwarzschild found the first exact answer within weeks of Einstein’s paper, while serving on the Russian front, and died the following May.
        </Prose>
        <DeepDive title="Why this combination?" accentColor="amber">
          <p>
            Energy and momentum are never lost, so the matter side has zero divergence. The geometry side must then have zero divergence as well, for every metric. The combination R<sub>ab</sub> − ½R g<sub>ab</sub> does, by an identity of Luigi Bianchi.
          </p>
          <p>
            David Lovelock proved in 1971 that in four dimensions the choice is forced. The only such tensors built from the metric and its first two derivatives are this one and the metric itself. The second possibility is the cosmological constant, Λg
            <sub>ab</sub>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="How Hard Can a Star Be Squeezed?" try="Drag your clock from outside the star to its middle. Then make the star more and more compact." demo={<GravTimeDilationMap />} minHeight={1250}>
        <Prose>
          In Newton’s theory a stiff enough material could hold up any weight. In Einstein’s, pressure pulls inwards too, so pushing harder makes matters worse. Hans Buchdahl proved in 1959 that a star whose density does not increase outwards must have
          2GM/Rc² below 8/9, whatever it is made of. Beyond that lies collapse, and{' '}
          <ModuleLink href="/black-holes">Black Holes</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Energy and pressure inside a small ball of dust make its volume start to shrink. That is all the equations say.</li>
          <li>Negative pressure can make the ball grow, as vacuum energy does.</li>
          <li>Any spacetime can be written down, but wormholes and warp drives need matter that nobody has.</li>
          <li>No star can be more compact than 2GM/Rc² = 8/9.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/curved-spacetime" className={LINK}>
            Curved Spacetime
          </Link>{' '}
          for metrics and curvature,{' '}
          <Link href="/relativity/cosmology" className={LINK}>
            The Expanding Universe
          </Link>{' '}
          for the equations applied to everything, and <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for the mathematics.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
