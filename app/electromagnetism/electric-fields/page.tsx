import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Electromagnetism/shared/DemoSection';
import { PointChargeFieldDemo } from '@/components/Electromagnetism/Fields/PointChargeFieldDemo';
import { ElectricFieldVectorDemo } from '@/components/Electromagnetism/Fields/ElectricFieldVectorDemo';
import { CoulombBalanceDemo } from '@/components/Electromagnetism/Fields/CoulombBalanceDemo';
import { DipoleFieldDemo } from '@/components/Electromagnetism/Fields/DipoleFieldDemo';

export const metadata: Metadata = {
  title: 'Electric Fields | Electromagnetism | MathAtlas',
  description:
    'Push charges about a table with their field following your hand, lay down charge with a finger, repeat Coulomb’s experiment of 1785, and measure how fast the field of a cluster fades.',
};

export default function ElectricFieldsPage() {
  return (
    <ElectromagnetismPageLayout slug="electric-fields">
      <PageHeader title="Electric Fields" theme="purple">
        <p>
          Two charges push each other across empty space without touching. The way to make sense of that is to say that each one changes the space around it, and the other feels the change where it is. That change is the electric field.
        </p>
      </PageHeader>

      <DemoSection title="A Table of Charges" try="Drag the charges about, add more of either sign, and turn the forces on." demo={<PointChargeFieldDemo />} minHeight={900}>
        <Prose>
          The field E at a point is the force that one coulomb would feel there, so it is measured in newtons per coulomb. A point charge q makes a field that points straight away from it, or towards it if q is negative, and weakens as the
          square of the distance r. With several charges you add up the arrows.
        </Prose>
        <Formula>
          E = (1/4πε<sub>0</sub>) · q/r<sup>2</sup>, &nbsp; F = qE, &nbsp; 1/4πε<sub>0</sub> ≈ 8.99 × 10<sup>9</sup> N·m²/C²
        </Formula>
        <Prose>
          Michael Faraday, who had little mathematics and a great deal of insight, pictured the field as lines running from positive charge to negative. A line shows the direction of the push at every point it passes. Two lines never cross, because the push at a
          point has only one direction.
        </Prose>
      </DemoSection>

      <DemoSection title="Adding Up the Pushes" try="Draw a charged shape, then drag the orange probe around it." demo={<ElectricFieldVectorDemo />} minHeight={860}>
        <Prose>
          The field of any object comes from the same rule. Cut the object into pieces small enough to count as points, work out the push of each one, and add them head to tail. In the middle of a ring the pushes go right round and cancel. Between two
          strips of opposite charge they all help one another.
        </Prose>
        <DeepDive title="The field of a straight rod" accentColor="purple">
          <TheoremProof
            kind="Theorem"
            name="An endless charged line"
            accent="purple"
            statement={
              <>
                A straight line with λ coulombs on every metre makes a field λ/(2πε<sub>0</sub>s) at distance s, pointing straight away from it.
              </>
            }
          >
            <p>
              Put the point at distance s from the line, and look at the piece dz at height z. It is √(s<sup>2</sup> + z<sup>2</sup>) away, and by symmetry the piece at −z cancels the part of its push along the line. What is left of its push is
              λ dz s / 4πε<sub>0</sub>(s<sup>2</sup> + z<sup>2</sup>)<sup>3/2</sup>.
            </p>
            <p>
              Write z = s tan θ. Then dz = s dθ/cos<sup>2</sup>θ and s<sup>2</sup> + z<sup>2</sup> = s<sup>2</sup>/cos<sup>2</sup>θ, so each piece gives λ cos θ dθ/4πε<sub>0</sub>s. As z runs over the whole line θ runs from −π/2 to π/2, and
              the integral of cos θ over that range is 2.
            </p>
          </TheoremProof>
          <p>For a rod of finite length, θ stops at the directions of its two ends. The demo uses that exact result for every short piece you draw.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Coulomb’s Balance" try="Turn the knob to force the balls together. Record a reading each time the arm settles, and find the exponent that fits." demo={<CoulombBalanceDemo />} minHeight={900}>
        <Prose>
          In 1785 Charles-Augustin de Coulomb hung a needle from a fine silver wire, with a small ball at one end, and set a second ball in its way. Charged alike, they moved apart until the twist in the wire matched the push. He reported three readings, and concluded that the force goes as
          the inverse square of the distance.
        </Prose>
        <Prose>
          Three readings are thin evidence for a law of nature. Much finer tests came from an idea of Henry Cavendish, who never published it: <Link href="/electromagnetism/gauss-law" className={LINK}>look for a field inside a closed metal shell</Link>.
        </Prose>
      </DemoSection>

      <DemoSection title="Walking Away" try="Pick a cluster and walk away from it. The picture zooms out with you, and the slope of the chart is the power of the distance." demo={<DipoleFieldDemo />} minHeight={900}>
        <Prose>
          Most matter is neutral, and yet neutral molecules pull on one another. Two opposite charges a little apart make a dipole. Their fields cancel, though not completely, and what is left falls as 1/r<sup>3</sup>. Water molecules are dipoles, and that is why water dissolves salt.
          Arrange the charges so that the dipoles cancel too, and the field dies faster still.
        </Prose>
        <Formula>
          E<sub>dipole</sub> = (p/4πε<sub>0</sub>r<sup>3</sup>) √(1 + 3 cos<sup>2</sup>θ), &nbsp; p = q × separation
        </Formula>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The electric field at a point is the force per coulomb that a charge would feel there.</li>
          <li>A point charge makes a field proportional to its size and to 1/r<sup>2</sup>. Fields of several charges add as arrows.</li>
          <li>Field lines start on positive charge and end on negative charge, and never cross.</li>
          <li>When the charges of a cluster cancel, its field falls faster: 1/r<sup>3</sup> for a dipole, 1/r<sup>4</sup> for a quadrupole.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/electromagnetism/electric-potential" className={LINK}>
            Electric Potential
          </Link>{' '}
          for the same field as a landscape, and <ModuleLink href="/vector-calculus/vector-fields-and-line-integrals">Vector Fields</ModuleLink> for the mathematics of arrows at every point.
        </p>
      </SummaryCard>
    </ElectromagnetismPageLayout>
  );
}
