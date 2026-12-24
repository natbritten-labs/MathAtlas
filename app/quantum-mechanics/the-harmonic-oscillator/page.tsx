import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { LadderDemo } from '@/components/QuantumMechanics/Oscillator/LadderDemo';
import { SwingDemo } from '@/components/QuantumMechanics/Oscillator/SwingDemo';
import { BondDemo } from '@/components/QuantumMechanics/Oscillator/BondDemo';

export const metadata: Metadata = {
  title: 'The Harmonic Oscillator | Quantum Mechanics | MathAtlas',
  description:
    'Climb the evenly spaced ladder of a quantum spring, let packets swing beside a ball that obeys Newton, and predict how heavy hydrogen vibrates in a real molecule.',
};

export default function HarmonicOscillatorPage() {
  return (
    <QuantumMechanicsPageLayout slug="the-harmonic-oscillator">
      <PageHeader title="The Harmonic Oscillator" theme="emerald">
        <p>
          Pull a spring and it pulls back in proportion. Close enough to rest, almost everything behaves that way: a pendulum, a guitar string, two atoms joined by a bond. Its quantum version has levels like the rungs of a ladder, all the same distance apart.
        </p>
      </PageHeader>

      <DemoSection title="An Even Ladder" try="Climb from the bottom rung and compare the wave with a ball swinging at the same energy." demo={<LadderDemo />} minHeight={860}>
        <Prose>
          A spring that swings with angular frequency ω has potential ½mω²x². Solving the Schrödinger equation in it gives
        </Prose>
        <Formula>
          E<sub>n</sub> = (n + ½) ħω,&nbsp; n = 0, 1, 2, …
        </Formula>
        <Prose>
          The lowest rung sits half a step above the floor. A particle at rest at the exact bottom of the bowl would have a definite place and a definite momentum, which no wave can have (see <Link className={LINK} href="/quantum-mechanics/position-and-momentum">Position and Momentum</Link>). This leftover is called zero-point energy. Helium shows it in bulk: its atoms are so light and attract so weakly that it stays liquid all the way down to absolute zero unless it is squeezed.
        </Prose>
        <DeepDive title="Climbing the ladder with algebra" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="The levels of a spring"
            accent="emerald"
            statement={<>The energies of H = p²/2m + ½mω²x² are ħω(n + ½) for n = 0, 1, 2, … and no others.</>}
          >
            <p>
              Measure length in units of ℓ = √(ħ/mω) and momentum in units of ħ/ℓ, giving q and p with qp − pq = i, and H = ½ħω(p² + q²). Let a = (q + ip)/√2 and a† = (q − ip)/√2. Multiplying out, a†a = ½(q² + p² − 1), so H = ħω(a†a + ½), and aa† − a†a = 1.
            </p>
            <p>
              Suppose a†aψ = νψ. Then a†a(aψ) = (aa† − 1)aψ = a(a†a − 1)ψ = (ν − 1)aψ: the operator a takes one step down. In the same way a† takes one step up. The size of aψ is ∫|aψ|² = ν∫|ψ|², so ν is never negative. Steps down from ν must therefore stop, and they can stop only by reaching a state with aψ = 0, for which ν = 0. So ν was a whole number.
            </p>
            <p>
              The equation aψ = 0 reads qψ + ψ′ = 0. Its one solution, e<sup>−q²/2</sup>, can be normalised, so the ladder has a bottom rung and only one ladder exists. ∎
            </p>
          </TheoremProof>
          <p>
            The same algebra counts photons. Each colour of light in a box is a harmonic oscillator, n is the number of photons, and a† adds one: see <ModuleLink href="/quantum-field-theory/fields-from-oscillators">Fields from Oscillators</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Packet That Never Spreads" try="Let the packet go from the side of the bowl. Then change its width, or the shape of the bowl." demo={<SwingDemo />} minHeight={920}>
        <Prose>
          In a parabola, every part of the wave comes home at the same time, because the steps of the ladder are equal: after one swing, each level’s phase has turned a whole number of times more than its neighbour’s. Erwin Schrödinger wrote about these steady packets in 1926, hoping that all particles might be bundles of waves like them. They are the exception. In free space, or in a bowl of almost any other shape, packets spread.
        </Prose>
        <Prose>
          Coherent and squeezed states matter most for light. The beam of a good laser is close to a coherent state, a point Roy Glauber made precise in 1963. The LIGO and Virgo observatories feed squeezed light into their detectors to hear fainter gravitational waves: narrowing one quality of the light, its timing or its strength, at the price of the other.
        </Prose>
        <DeepDive title="Why the average follows Newton exactly" accentColor="emerald">
          <p>
            For any potential, the average position obeys m d²⟨x⟩/dt² = −⟨V′(x)⟩, the average of the force. For a spring the force is −mω²x, and the average of that is −mω²⟨x⟩: the force at the average place. The average therefore moves just as a ball would, whatever the shape of the wave. For a bond the force does not grow in proportion to x, so the average force and the force at the average place differ. This is the same comparison as in <Link className={LINK} href="/quantum-mechanics/the-classical-world">The Classical World</Link>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Real Molecule" try="Choose a molecule, climb its ladder, and swap its hydrogen for heavy hydrogen." demo={<BondDemo />} minHeight={860}>
        <Prose>
          Two atoms held by a bond vibrate as if on a spring, with a frequency that is large when the bond is stiff and the atoms are light: ω = √(k/μ), where μ is the mass m₁m₂/(m₁ + m₂). Infrared light at that frequency lifts hydrogen chloride a rung. Molecules betray themselves by the infrared colours they absorb, which is how chemists identify them in a sample and astronomers in the air of distant planets.
        </Prose>
        <Prose>
          Hydrogen and nitrogen, whose two atoms are the same, have no electric lopsidedness for light to push on, so they absorb almost no infrared. That is why nitrogen, most of the air, is not a greenhouse gas. Their ladders were measured in other ways, such as from the ultraviolet light they give out.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>The levels of a spring are evenly spaced, ħω apart, and start at ½ħω.</li>
          <li>High on the ladder, the wave’s average outline is what a swinging ball would give.</li>
          <li>Packets in a parabola return to their shape after each swing, and their average follows Newton’s law exactly.</li>
          <li>Real bonds are springs only near the bottom. Heavier isotopes vibrate more slowly in the same bond, by the square root of the mass ratio.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/trapped-particles">Trapped Particles</Link>, <Link className={LINK} href="/quantum-mechanics/molecules-and-bonds">Molecules and Bonds</Link>, <ModuleLink href="/classical-mechanics/oscillations">Oscillations</ModuleLink>
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
