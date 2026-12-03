import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OutsideTheLightCone } from '@/components/QFT/Antiparticles/OutsideTheLightCone';
import { KleinParadox } from '@/components/QFT/Antiparticles/KleinParadox';
import { TremblingMotion } from '@/components/QFT/Antiparticles/TremblingMotion';

export const metadata: Metadata = {
  title: 'Why Antiparticles Exist | Quantum Field Theory | MathAtlas',
  description:
    'Quantum mechanics for one relativistic particle fails in three ways, and each failure is computed here. Watch an exactly evolved wave packet leak outside its light cone and a field’s commutator cancel the leak, send a Dirac packet at a potential step until Klein tunnelling appears, and see a localised packet tremble at twice its rest energy.',
};

export default function RelativityAndAntiparticlesPage() {
  return (
    <QFTPageLayout slug="relativity-and-antiparticles">
      <PageHeader title="Why Antiparticles Exist" theme="violet">
        <p>
          Try to write quantum mechanics for a single relativistic particle and it fails in three different ways. The
          particle leaks outside its light cone, it passes through a wall it has no energy to enter, and it trembles
          when you try to pin it down. Each failure has the same cure: stop counting particles, and let a field create
          and destroy them, including a partner of opposite charge.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Outside the Light Cone"
          theme="violet"
          description={
            <p>
              Press Play and watch the packet’s tail cross the dashed light cone, then narrow the starting region to
              make the leak worse. In the lower panel, switch between the particle term, the antiparticle term and
              both, and watch the region outside the cone go dark only when the two are combined.
            </p>
          }
        />
        <OutsideTheLightCone />
        <DeepDive title="Localisation, Microcausality and the Second Term" accentColor="violet">
          <p>
            The energy of a free relativistic particle is E = √(p<sup>2</sup> + m<sup>2</sup>), and the square root is
            the source of the trouble. The top panel starts a particle strictly inside a region and evolves it exactly.
            However short the time, the wave function is non-zero outside the light cone of that region, with a tail
            falling roughly like e<sup>−m·distance</sup>. This is a theorem, not a numerical accident: Hegerfeldt
            (1974) showed that a state with energy bounded below that is strictly localised at one instant spreads
            over all of space immediately afterwards. Newton and Wigner (1949) had already found that the best
            available position operator for a relativistic particle has eigenstates that do not stay localised under
            a change of reference frame. A single relativistic particle has no well-behaved notion of “where”.
          </p>
          <p>
            Field theory asks a different question. What must not travel faster than light is influence, and influence
            is carried by observables. The requirement, called microcausality, is that observables at spacelike
            separation commute, so that measuring one cannot change the statistics of the other. For a free field of
            mass m in one space dimension the two orderings of the two-point function are
          </p>
          <p className="text-center">
            ⟨0| φ(x, t) φ<sup>†</sup>(0) |0⟩ = ∫ (dp / 2π) e<sup>i(px − Et)</sup> / 2E, &nbsp; ⟨0| φ<sup>†</sup>(0)
            φ(x, t) |0⟩ = ∫ (dp / 2π) e<sup>−i(px − Et)</sup> / 2E.
          </p>
          <p>
            Outside the cone each equals K<sub>0</sub>(m√(x<sup>2</sup> − t<sup>2</sup>)) / 2π, which is never zero.
            Their difference, the commutator, is −(i/2) J<sub>0</sub>(m√(t<sup>2</sup> − x<sup>2</sup>)) inside the
            future cone, the opposite sign inside the past cone, and exactly zero outside. The demo computes both
            terms as sums over the modes of a finite ring and checks them against these closed forms.
          </p>
          <p>
            For a charged (complex) field the first term is a particle travelling from the origin to (x, t) and the
            second is its antiparticle travelling from (x, t) to the origin. The cancellation requires the two to have
            exactly the same mass, which is why every charged particle has an antiparticle of equal mass and opposite
            charge; a neutral field is its own. The same demand, applied to fields of different spin, forces the
            connection between spin and statistics (Fierz, 1939; Pauli, 1940): integer-spin fields must commute at
            spacelike separation and half-integer-spin fields must anticommute. The demo is a free scalar field in one
            space dimension; the argument is the same in three, with different special functions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Klein Paradox"
          theme="violet"
          description={
            <p>
              Raise the step height past E − m and watch the packet reflect completely; keep going past E + m and
              transmission comes back, in sky blue. Press Scan to measure the whole curve against the formula, then
              widen the rise and watch the returning transmission die away.
            </p>
          }
        />
        <KleinParadox />
        <DeepDive title="A Wall That Lets You Through" accentColor="violet">
          <p>
            In 1929 Oskar Klein solved Dirac’s year-old equation for an electron meeting a potential step and found
            something absurd. For a step higher than E + m, where a Schrödinger particle would be turned back
            completely, the Dirac wave propagates freely inside the step. The reason is visible in the band diagram
            above the wave. The Dirac equation has two continua of states, above V + m and below V − m, with a gap of
            2m between. A step taller than E + m lifts the lower continuum up to the energy of the incoming particle.
          </p>
          <p>
            Matching a plane wave across a sharp step gives the transmitted fraction T = 4ρ / (1 + ρ)<sup>2</sup>,
            where ρ = [q / (E − V + m)] · [(E + m) / p], p is the momentum outside and q the momentum inside, with
            q<sup>2</sup> = (E − V)<sup>2</sup> − m<sup>2</sup>. The care is in the sign of q. Under a Klein step the
            energy E − V is negative, and the velocity of a wave packet there, q / (E − V), is opposite to its
            momentum. The wave that carries current away from the step has q &lt; 0. Choose q &gt; 0 instead and ρ is
            negative, the reflected fraction exceeds one and the transmitted fraction is negative: that is the
            historical paradox, shown in the demo’s red readout. With the correct sign T lies between 0 and 1, and
            tends to 2p / (E + p) as the step grows without limit. The simulation, which knows nothing of plane
            waves, agrees with it.
          </p>
          <p>
            Fritz Sauter (1931) replaced the sharp step with a smooth rise and found the effect exponentially
            suppressed unless the potential climbs by about 2m within a Compton wavelength: for a constant slope F the
            factor is e<sup>−πm²/F</sup>, the semiclassical estimate drawn in the demo. In field theory this
            tunnelling is pair creation. Schwinger (1951) calculated the rate at which a uniform electric field pulls
            electron–positron pairs out of the vacuum; it becomes appreciable near the critical field E<sub>c</sub> =
            m<sup>2</sup>c<sup>3</sup> / eħ ≈ 1.3 × 10<sup>18</sup> V/m. No laser has reached that field, and
            Schwinger pair creation in a static field has not been observed.
          </p>
          <p>
            Klein tunnelling itself has been seen in a different setting. In graphene, electrons near the Fermi level
            obey a massless Dirac-like equation, with the valence band in the role of the lower continuum. Katsnelson,
            Novoselov and Geim predicted in 2006 that such electrons would pass through potential barriers, and
            experiments on graphene junctions reported the effect in 2009. See also: the Particle Physics module, for
            the particles this equation describes.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Trembling Motion"
          theme="violet"
          description={
            <p>
              Press Play and watch the packet’s centre swing back and forth, then switch to positive energies only and
              see it sit still. Narrow the packet to watch the negative-energy share climb, and shrink the region in
              the last panel until confinement costs enough energy to make a pair.
            </p>
          }
        />
        <TremblingMotion />
        <DeepDive title="Negative Energies, Reinterpreted" accentColor="violet">
          <p>
            Dirac’s equation (1928) has solutions of energy −√(p<sup>2</sup> + m<sup>2</sup>) as well as +√(p
            <sup>2</sup> + m<sup>2</sup>), and they cannot be thrown away: the positive-energy solutions alone are not
            enough to build a wave of arbitrary shape. A Gaussian placed in one component of the wave function carries
            a share (E − m) / 2E of each momentum in negative-energy states. The share is negligible for a packet much
            wider than 1/m and climbs towards one half as the packet narrows.
          </p>
          <p>
            Schrödinger (1930) noticed what the mixture does. The velocity operator of the Dirac equation does not
            commute with the Hamiltonian, and between a positive- and a negative-energy part of the same momentum it
            oscillates at frequency 2E. He called the result Zitterbewegung, trembling motion: frequency 2m, about 1.6
            × 10<sup>21</sup> radians per second for an electron, and amplitude of order ħ/mc. Whether the mean
            position trembles depends on the relative phase of the two parts. A one-component packet at rest is
            mirror-symmetric and its centre stays put while its shape trembles; the two-component packet in the demo
            is chosen so that the centre itself moves, and its motion is checked against the interference formula
            −⟨(m / 2E<sup>2</sup>)(1 − cos 2Et)⟩.
          </p>
          <p>
            Dirac’s first way out was hole theory (1930): all the negative-energy states are already filled, and a
            vacancy behaves as a particle of positive charge. In 1931 he concluded that the vacancy must have the
            electron’s mass, an “anti-electron”. Anderson found the positron in cosmic-ray tracks in 1932. In field
            theory the filled sea is not needed. Following Stückelberg (1941) and Feynman (1949), a negative-energy
            solution is reinterpreted as a positive-energy antiparticle, and the field operator destroys particles and
            creates antiparticles on an equal footing.
          </p>
          <p>
            In that description the physical states of one free electron contain positive energies only, so a free
            electron does not tremble, and the effect has never been observed for one. It has been simulated: Gerritsma
            and colleagues (2010) made a trapped calcium ion obey a one-dimensional Dirac equation and watched its
            position tremble. The lasting lesson is the energy budget in the last panel. Confining a particle to a
            region much smaller than ħ/mc takes more than 2mc<sup>2</sup> of energy, enough to create a pair, and the
            number of particles is then no longer fixed. That estimate is an order of magnitude from the uncertainty
            principle, not a sharp threshold. See also: the Relativity module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            A single relativistic particle that starts inside a region is found outside its light cone at once; the
            tail is small, about e<sup>−m·distance</sup>, but never zero.
          </li>
          <li>
            A field restores causality: the particle and antiparticle terms each leak, and their difference, the
            commutator, vanishes exactly outside the cone.
          </li>
          <li>
            A step higher than E + m transmits a Dirac wave in negative-energy states (Klein, 1929), which field
            theory reads as pair creation.
          </li>
          <li>
            Squeezing a particle below about ħ/mc mixes in negative energies and costs more than 2mc<sup>2</sup>, so
            the number of particles cannot stay fixed.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
