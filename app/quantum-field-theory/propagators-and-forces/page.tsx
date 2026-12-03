import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ForceFromExchange } from '@/components/QFT/Propagators/ForceFromExchange';
import { ThePole } from '@/components/QFT/Propagators/ThePole';
import { ScatteringAmplitude } from '@/components/QFT/Propagators/ScatteringAmplitude';

export const metadata: Metadata = {
  title: 'Propagators and Forces | Quantum Field Theory | MathAtlas',
  description:
    'How one particle feels another. Place sources on a lattice and compute the force between them from the field’s propagator, see a particle appear as a pole in the complex energy plane and a decaying one as a pole off the axis, and add up the three tree diagrams of a scattering amplitude to recover Rutherford’s formula and the Yukawa potential.',
};

export default function PropagatorsAndForcesPage() {
  return (
    <QFTPageLayout slug="propagators-and-forces">
      <PageHeader title="Propagators and Forces" theme="violet">
        <p>
          How does one particle feel another? In field theory the answer is a single function, the propagator: the
          response of a field at one point to a disturbance at another. Its mass sets the range of the force, its sign
          decides between attraction and repulsion, and its pole is the particle itself.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Force from Exchange"
          theme="violet"
          description={
            <p>
              Drag source B towards A and watch the energy of the pair trace out a curve, then slide the mass to
              shrink or spread the halo. Switch the exchanged field from scalar to vector and see attraction turn into
              repulsion.
            </p>
          }
        />
        <ForceFromExchange />
        <DeepDive title="The Static Propagator, and Yukawa’s Particle" accentColor="violet">
          <p>
            A source J that does not move makes a field that does not change, the solution of (−∇<sup>2</sup> + m
            <sup>2</sup>) φ = J. The solution for a single point source is the Green’s function G of the Klein–Gordon
            operator, and every other solution is a sum of copies of it. In momentum space it could not be simpler:
            G(q) = 1/(q<sup>2</sup> + m<sup>2</sup>), which is what the demo divides by after a Fourier transform. In
            three dimensions this transforms back to e<sup>−mr</sup>/(4πr), in two to K<sub>0</sub>(mr)/(2π). The
            energy of two sources g<sub>A</sub> and g<sub>B</sub> a distance r apart contains a term that depends on r,
            −g<sub>A</sub> g<sub>B</sub> G(r): that term is the force. The same function is the vacuum correlation
            ⟨φ(0) φ(r)⟩ of the free field (See also: The Vacuum Is Not Empty).
          </p>
          <p>
            With m = 0 the potential is Coulomb’s 1/r and the force reaches any distance. With a mass it is cut off
            beyond r ≈ 1/m, which in everyday units is ħ/(mc). In 1935 Hideki Yukawa ran the argument backwards: the
            nuclear force is strong but fades within one or two femtometres, so it should be carried by a particle
            about 200 times as heavy as the electron. The pion, at 139.57 MeV (273 electron masses, range 1.41 fm),
            was found in cosmic-ray tracks in photographic emulsion in 1947 by César Lattes, Giuseppe Occhialini and
            Cecil Powell, and Yukawa received the Nobel Prize in 1949. The weak force is carried by the W boson at
            80.4 GeV, which is why its range is only 0.0025 fm and why it is weak at low energies.
          </p>
          <p>
            The sign of the force depends on the spin of the field exchanged. For a scalar, like charges attract; for
            a vector field such as the photon’s, the time component enters the energy with the opposite sign and like
            charges repel; for the spin-two field of gravity, like charges (masses) attract again. The demo displays
            this sign and does not derive it.
          </p>
          <p>
            “Exchange of virtual particles” is a way of reading 1/(q<sup>2</sup> + m<sup>2</sup>) as a term of
            perturbation theory, the internal line of a diagram. It is not a description of little balls thrown back
            and forth: a thrown ball could only push, and this force can pull. Nothing in the static calculation
            moves at all. The demo is a toy in two space dimensions with sources fixed by hand; real nuclear forces
            involve several mesons, spin, and at short range the quarks and gluons themselves.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Pole"
          theme="violet"
          description={
            <p>
              Slide ε towards zero and watch the imaginary part sharpen into two spikes, then switch between Feynman,
              retarded and advanced to see which side of t = 0 each one lives on. Below, pick the Z boson or the J/ψ,
              or widen Γ yourself, and watch the pole sink and the peak spread.
            </p>
          }
        />
        <ThePole />
        <DeepDive title="A Particle Is a Pole" accentColor="violet">
          <p>
            In real time the propagator in energy and momentum is i/(E<sup>2</sup> − p<sup>2</sup> − m<sup>2</sup> +
            iε). It is large only near E<sup>2</sup> = p<sup>2</sup> + m<sup>2</sup>, the relation between energy and
            momentum for a free particle: the “mass shell”. That is the precise sense in which a particle is a pole of
            the propagator. The position of the pole gives the mass, its residue gives the normalisation of the field
            (how strongly the field creates that particle), and its distance from the real axis gives the decay rate.
            The spectral representation of Gunnar Källén (1952) and Harry Lehmann (1954) shows that this holds in
            interacting theories too, with a continuum of multi-particle states added on.
          </p>
          <p>
            On the real axis the integrand is singular, and the integral means nothing until one says how to pass the
            poles. Passing above both gives the retarded function, the one used in classical radiation problems, which
            vanishes before the source acts. The Feynman rule, +iε, passes below the negative-energy pole and above the
            positive-energy one, and gives e<sup>−iω|t|</sup>/(2ω). It is the boundary condition that the vacuum is
            the state of lowest energy: positive frequencies only, in both directions of time. Rotating time to
            imaginary values (See also: The Path Integral) turns the propagator into the 1/(q<sup>2</sup> + m
            <sup>2</sup>) of the first demo, which has no poles on the path of integration at all, and rotating back
            produces the Feynman prescription automatically. Ernst Stückelberg (1941) and Richard Feynman (1949) read
            the part that runs backward in time with negative energy as an antiparticle running forward with positive
            energy (See also: Why Antiparticles Exist).
          </p>
          <p>
            A particle that can decay has its pole at E ≈ M − iΓ/2. An experiment scans real energies, so it sees the
            Breit–Wigner peak (Gregory Breit and Eugene Wigner, 1936) of full width Γ, and the lifetime is ħ/Γ. For
            the Z boson, M = 91.1876 GeV and Γ = 2.4952 GeV, a lifetime of 2.6 × 10<sup>−25</sup> s, far too short to
            leave a track; the width is the measurement. Every kind of particle the Z can decay into adds to Γ, so
            the width counts them, including the invisible ones: the combined analysis of the LEP experiments,
            published in 2006, gave 2.984 ± 0.008 species of light neutrino. The J/ψ, with M = 3096.9 MeV and
            Γ = 92.6 keV, is a thousand times narrower than typical particles of its mass that decay by the strong
            force.
          </p>
          <p>
            What the demo leaves out: the width is not put in by hand in the full theory but comes from loop diagrams
            (See also: Infinities and Renormalisation), and the Breit–Wigner form is an approximation that is good
            near the peak when Γ is much smaller than M.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Scattering Amplitude"
          theme="violet"
          description={
            <p>
              Drag the outgoing arrow to change the scattering angle and tap a diagram to switch it off. Slide the
              energy through the resonance, then try the three presets that turn the amplitude into Rutherford’s
              formula, the Yukawa potential and a contact interaction.
            </p>
          }
        />
        <ScatteringAmplitude />
        <DeepDive title="Feynman Rules for the Simplest Theory" accentColor="violet">
          <p>
            Take a field φ of mass m and a field Φ of mass M with the interaction −(g/2) φ<sup>2</sup> Φ. The Feynman
            rules are short: a factor −ig for every vertex, a factor i/(p<sup>2</sup> − M<sup>2</sup> + iε) for every
            internal line carrying four-momentum p, and momentum conserved at every vertex. For two φ particles going
            to two, the lowest order has three diagrams and nothing to integrate, so the amplitude is
            𝓜 = −g<sup>2</sup> [1/(s − M<sup>2</sup>) + 1/(t − M<sup>2</sup>) + 1/(u − M<sup>2</sup>)]. The internal
            line is the propagator of the second demo evaluated off its mass shell, which is all that “virtual
            particle” means.
          </p>
          <p>
            The variables s = (p<sub>1</sub> + p<sub>2</sub>)<sup>2</sup>, t = (p<sub>1</sub> − p<sub>3</sub>)
            <sup>2</sup> and u = (p<sub>1</sub> − p<sub>4</sub>)<sup>2</sup> were introduced by Stanley Mandelstam in
            1958. They are the same in every frame of reference and satisfy s + t + u = 4m<sup>2</sup>. Crossing
            symmetry says that one analytic function of them describes three different reactions, reached by moving
            a particle from the initial state to the final state as its antiparticle; here all four particles are
            identical, so the amplitude is symmetric in s, t and u. A rate follows from the amplitude by squaring and
            dividing by the flux: in the centre-of-mass frame with equal masses, dσ/dΩ = |𝓜|<sup>2</sup>/(64π
            <sup>2</sup> s).
          </p>
          <p>
            Three limits connect this to older physics. With M = 0 the t-channel term is g<sup>2</sup>/(4p
            <sup>2</sup> sin<sup>2</sup>(θ/2)), and squaring it gives the 1/sin<sup>4</sup>(θ/2) that Ernest
            Rutherford derived in 1911 from classical orbits to explain alpha particles bouncing back from gold foil;
            in quantum electrodynamics the same form comes from one-photon exchange. At low speed, t = −q
            <sup>2</sup> with q the momentum transfer, the t-channel term is g<sup>2</sup>/(q<sup>2</sup> + M
            <sup>2</sup>), and the Born approximation of ordinary quantum mechanics says an amplitude of this form is
            the Fourier transform of a potential: the Yukawa potential of the first demo, with static charge g/(2m).
            That is where forces come from in field theory. And when M is far above every energy available, each
            propagator is the constant −1/M<sup>2</sup>: the exchange looks like a contact interaction of strength
            g<sup>2</sup>/M<sup>2</sup>, which is how Enrico Fermi’s 1934 theory of beta decay described the weak
            force long before the W boson was known (See also: What Is a Quantum Field Theory?).
          </p>
          <p>
            All of this is tree level, the lowest order in g. The next order has diagrams with closed loops, whose
            momenta are not fixed by the external ones and must be integrated over; those integrals diverge, and
            making sense of them is another story (See also: Infinities and Renormalisation). The toy theory here has
            no spin and no gauge symmetry; the real calculations for electrons and photons carry both, but have the
            same skeleton.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            The static propagator 1/(q<sup>2</sup> + m<sup>2</sup>) is the force law: Coulomb’s 1/r for m = 0, and
            Yukawa’s e<sup>−mr</sup>/r with range ħ/(mc) otherwise.
          </li>
          <li>
            Scalar exchange makes like charges attract and vector exchange makes them repel; “virtual particles” are
            terms in this calculation, not objects in flight.
          </li>
          <li>
            A particle is a pole of the propagator: its position is the mass, and its depth below the real axis is
            half the decay width Γ, with lifetime ħ/Γ.
          </li>
          <li>
            At tree level a scattering amplitude is a sum of propagators, one per diagram, and it contains
            Rutherford’s formula and the Born approximation as limits.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
