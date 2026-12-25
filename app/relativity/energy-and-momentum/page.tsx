import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { CollisionLabDemo } from '@/components/Relativity/Energy/CollisionLabDemo';
import { InvariantMassDemo } from '@/components/Relativity/Energy/InvariantMassDemo';
import { ThresholdDemo } from '@/components/Relativity/Energy/ThresholdDemo';

export const metadata: Metadata = {
  title: 'Energy and Momentum | Relativity | MathAtlas',
  description:
    'Add energy–momentum arrows in a collision lab, find the Z boson in 5,000 real muon pairs from the Large Hadron Collider, and see why colliders beat fixed targets.',
};

export default function EnergyAndMomentumPage() {
  return (
    <RelativityPageLayout slug="energy-and-momentum">
      <PageHeader title="Energy and Momentum" theme="amber">
        <p>
          Time and distance are two shadows of one interval. Energy and momentum are the two shadows of one arrow, and the length of that arrow is mass. The famous equation is what is left when the arrow points straight up.
        </p>
      </PageHeader>

      <DemoSection title="Arrows That Add Up" try="Drag the two arrow tips, then let the lumps stick, bounce or turn into light." demo={<CollisionLabDemo />} minHeight={1150}>
        <Formula>
          E² = (pc)² + (mc²)²
        </Formula>
        <Prose>
          A thing of mass m moving at v has energy E = γmc² and momentum p = γmv. As the speed changes, the tip of its arrow slides along a hyperbola, and never reaches the light line. At rest p = 0 and the equation shrinks to E = mc². For light m = 0,
          and E = pc.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Einstein’s second paper of 1905, in short"
          accent="amber"
          statement={<>A body at rest that gives off energy L as light loses mass L/c².</>}
        >
          <p>
            Let it send two equal flashes in opposite directions, L/2 each, so that it stays at rest. Someone passing at speed v finds the flashes shifted by the Doppler factors k and 1/k, with total energy L(k + 1/k)/2 = γL. For them the
            body lost γL, and at rest it lost L, so its energy of motion fell by (γ − 1)L.
          </p>
          <p>
            Its speed has not changed. At low speed the energy of motion is ½mv², and (γ − 1)L is close to ½(L/c²)v². So the mass must have fallen by L/c².
          </p>
        </TheoremProof>
        <Prose>
          Older books say that mass itself grows with speed. This lesson does not: here m is the length of the arrow, the same for everyone, and what grows is energy.
        </Prose>
      </DemoSection>

      <DemoSection title="Find a Particle That Left No Track" try="Let the collisions come in, then drag the marker to the piles. Switch to plain energy to see why mass is the thing to plot." demo={<InvariantMassDemo />} minHeight={1100}>
        <Prose>
          Physicists cannot see a Z boson. It falls apart after about 3 × 10<sup>−25</sup> seconds, sometimes into two muons, which do leave tracks. Add the two arrows and take the length: that is the mass of whatever they came from. Do it
          thousands of times, and each kind of parent makes its own peak on a smooth background of unrelated pairs.
        </Prose>
        <Prose>
          The peak of the Z is wide for a deep reason. Something that lives so briefly has no sharply defined energy. Its width, about 2.5 GeV, is a measurement of its lifetime, as{' '}
          <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> explains.
        </Prose>
      </DemoSection>

      <DemoSection title="The Price of New Matter" try="Choose something to make, and find the least beam that will do. Then switch between one beam and two." demo={<ThresholdDemo />} minHeight={950}>
        <Formula>
          onto a target at rest: M = √(2m<sup>2</sup> + 2mE), &nbsp; head-on: M = 2E
        </Formula>
        <Prose>
          New particles cost energy, but momentum has to be kept too. Smash a fast proton into one at rest and the wreckage must fly on, taking most of the energy with it. Let two beams meet head-on, and the whole lot can stop dead and turn into
          mass. That one square root is why the largest machines are colliders.
        </Prose>
        <DeepDive title="A cosmic speed limit for protons" accentColor="amber">
          <p>
            Space is full of leftover light from the hot early universe, about 400 photons in each cubic centimetre. To a proton above roughly 5 × 10<sup>19</sup> eV, those feeble photons arrive as hard gamma rays, with enough available
            energy to make a pion. Each such collision costs the proton about a fifth of its energy.
          </p>
          <p>
            Kenneth Greisen, and Georgiy Zatsepin with Vadim Kuzmin, pointed this out in 1966. The number of cosmic rays does drop steeply near that energy. Whether this is the whole reason, or whether the sources also run out of power, is still being
            studied.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Energy and momentum form one arrow; its length is mass: E² = (pc)² + (mc²)².</li>
          <li>The mass of a whole is not the sum of the masses of its parts. It includes the energy of their motion and their binding.</li>
          <li>The mass of a pair of particles does not depend on the frame, so it reveals the particle they came from.</li>
          <li>Head-on, all the energy can become mass. On a target at rest only about its square root can.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/einstein-equations" className={LINK}>
            Einstein’s Equations
          </Link>{' '}
          for how energy, momentum and pressure make gravity.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
