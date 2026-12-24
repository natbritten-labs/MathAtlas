import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CountingIdenticalThings } from '@/components/Thermo/QuantumGases/CountingIdenticalThings';
import { TheColdestMatter } from '@/components/Thermo/QuantumGases/TheColdestMatter';
import { TheColourOfHotThings } from '@/components/Thermo/QuantumGases/TheColourOfHotThings';

export const metadata: Metadata = {
  title: 'Quantum Gases | Thermodynamics | MathAtlas',
  description:
    'Classical physics predicts that an oven should glow with infinite light. Count energy in packets and particles as identical, and find the colour of hot things, the stiffness of metals, the size of dead stars and the coldest matter there is.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function QuantumGasesPage() {
  return (
    <ThermoPageLayout slug="quantum-gases">
      <PageHeader title="Quantum Gases" theme="rose">
        <p>
          Classical physics says a warm oven should glow with infinite light. The mistake was in the counting. Count energy
          in whole packets, and count identical particles as truly identical, and out come the colour of the Sun, the
          hardness of metals and a kind of matter colder than anything known in nature.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Colour of Hot Things"
          theme="rose"
          description={
            <p>
              Drag along the oven’s spectrum to see which waves can afford a packet, then shrink h and watch the light run
              away. In the next tab, drag a temperature from the cold of space to a blue star.
            </p>
          }
        />
        <TheColourOfHotThings />
        <DeepDive title="Packets of Light" accentColor="rose">
          <p>
            Light in a closed oven is a set of standing waves, and each wave is an oscillator. Between f and f + df there are
            8πf<sup>2</sup>/c<sup>3</sup> df of them per unit volume, more and more as f grows. Equipartition would give each
            kT, and the sum has no end: that is the law of Rayleigh and Jeans. If instead a wave can hold only whole
            multiples of hf, Boltzmann’s factor makes its average
          </p>
          <p className={FORMULA}>
            hf/(e<sup>hf/kT</sup> − 1)
          </p>
          <p>
            which is kT for low frequencies and next to nothing once hf is several kT. Multiply by the number of waves and the
            curve turns over, at a wavelength of 2.898 mm K ÷ T (Wien’s displacement law). The area under it is finite: a
            black surface sends out σT<sup>4</sup>, with σ = 2π<sup>5</sup>k<sup>4</sup>/15h<sup>3</sup>c<sup>2</sup> = 5.67
            × 10<sup>−8</sup> W/(m<sup>2</sup> K<sup>4</sup>). The cube of h stands underneath, so there is no classical
            limit of the total. Gustav Kirchhoff had shown by thermodynamics alone, in 1859 and 1860, that all black bodies
            at one temperature must have the same spectrum: if two differed, a filter between them would carry heat from cold to hot.
          </p>
          <p>
            Max Planck gave the formula to the German Physical Society on 19 October 1900, as a fit, and its derivation from
            counting packets on 14 December. Both h (then 6.55 × 10<sup>−34</sup> J s, about 1.2% low) and k came out of the measured
            curves. The story that Planck was rescuing physics from a catastrophe is not how it went: the name “ultraviolet
            catastrophe” is Paul Ehrenfest’s, of 1911. Planck counted packets for the oscillators in the walls; it was Albert
            Einstein who argued, in 1905, that light itself behaves as if made of quanta, and in 1907 gave the same average to the
            vibrations of a solid. Peter Debye in 1912 replaced Einstein’s single frequency by the sound waves of the solid, up to
            as many as it has ways to move. The heat capacity when cold is then (12π<sup>4</sup>/5)R(T/θ)<sup>3</sup> per mole, as measured.
          </p>
          <p>
            The whole sky glows with such a spectrum, at 2.725 K. The satellite COBE, launched in November 1989, measured it
            in its first weeks, and when the curve was shown the following January the room broke into applause. See also:{' '}
            <Link href="/thermodynamics/the-boltzmann-distribution" className={LINK}>
              The Boltzmann Distribution
            </Link>
            ,{' '}
            <Link href="/quantum-field-theory/fields-from-oscillators" className={LINK}>
              From Oscillators to Fields
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Counting Identical Things"
          theme="rose"
          description={
            <p>
              Tap a tile to see which states merge when the labels come off. Then heat a metal’s sea, squeeze a box of
              particles, and add mass to a dead star until nothing can hold it up.
            </p>
          }
        />
        <CountingIdenticalThings />
        <DeepDive title="Bosons and Fermions" accentColor="rose">
          <p>
            Two electrons are not very similar; they are identical, with nothing to say which is which. An arrangement is then
            just a list of how many are in each place. That resolves the puzzle of mixing a gas with itself: dividing by N!
            is right for a dilute gas because it undoes the labels. When places are scarce N! is not right
            either, and one must count lists. Nature has two sorts. Bosons (photons, helium-4 atoms, rubidium-87 atoms) may
            share a place in any number; fermions (electrons, protons, neutrons) never do, as Wolfgang Pauli proposed for
            electrons in 1925. N particles in M places have M<sup>N</sup> labelled states, (N + M − 1)!/N!(M − 1)! as bosons
            and M!/N!(M − N)! as fermions. Which sort a particle is goes with its spin, whole or half-odd, a theorem of relativistic quantum
            theory that is not proved here. See also:{' '}
            <Link href="/quantum-field-theory/relativity-and-antiparticles" className={LINK}>
              Why Antiparticles Exist
            </Link>
            ,{' '}
            <Link href="/thermodynamics/the-second-law" className={LINK}>
              Temperature and the Second Law
            </Link>
            .
          </p>
          <p>
            Let a level exchange particles with a large bath at chemical potential μ. A fermion level holds none or one; a
            boson level any number, and the sum is a geometric series. The averages are
          </p>
          <p className={FORMULA}>
            1/(e<sup>(E−μ)/kT</sup> + 1) &nbsp; for fermions, &nbsp;&nbsp; 1/(e<sup>(E−μ)/kT</sup> − 1) &nbsp; for bosons,
          </p>
          <p>
            and both are e<sup>−(E−μ)/kT</sup> when small. With exactly N particles the demo builds the sum over states a level at
            a time, Z<sub>n</sub> → Z<sub>n</sub> + xZ<sub>n−1</sub> with x = e<sup>−E/kT</sup>, where the second Z is the new one
            for bosons and the old one for fermions. Satyendra Nath Bose derived Planck’s law by counting light quanta so, in 1924;
            Einstein carried it to atoms in 1924 and 1925; Enrico Fermi and Paul Dirac treated particles that exclude one another in 1926.
          </p>
          <p>
            Electrons at density n fill levels up to E<sub>F</sub> = (ħ<sup>2</sup>/2m)(3π<sup>2</sup>n)<sup>2/3</sup>: 7 eV in
            copper, the thermal energy of a gas at 81 600 K. At room temperature about kT/E<sub>F</sub> of them can be moved, by
            about kT each, so their heat capacity is (π<sup>2</sup>/2)R(kT/E<sub>F</sub>) per mole. This was Arnold Sommerfeld’s account of 1927 and 1928. The sea
            has pressure at absolute zero, ⅖nE<sub>F</sub>, which is much of what resists squeezing a metal.
          </p>
          <p>
            In a white dwarf that pressure holds up a star. While the electrons are slow it grows as ρ<sup>5/3</sup>, and the
            radius as M<sup>−1/3</sup>. As they approach the speed of light it grows only as ρ<sup>4/3</sup>, exactly the power by
            which gravity’s demand grows on squeezing, so only one mass can balance:
          </p>
          <p className={FORMULA}>
            M = (√(3π)/2) × 2.018 × (ħc/G)<sup>3/2</sup>/(μ<sub>e</sub>m<sub>u</sub>)<sup>2</sup>
          </p>
          <p>
            where 2.018 comes from the Lane–Emden equation of index 3, m<sub>u</sub> is the atomic mass unit and μ<sub>e</sub> = 2 of them go with each electron.
            Wilhelm Anderson in 1929 and Edmund Stoner in 1930 found that relativity sets a limit, for stars of uniform density;
            Subrahmanyan Chandrasekhar, working it out on the voyage from India to England in 1930 and publishing in 1931, did it
            for a star in balance throughout. It is not a limit on burnt-out stars in general: neutrons are fermions too, with a (less certain) limit of their own.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Coldest Matter"
          theme="rose"
          description={
            <p>
              Drag the temperature of a trap down through the critical one, then let the cloud go and press “Cool through it”.
              In the fourth tab, lower the edge of a trap and watch what is left grow cold.
            </p>
          }
        />
        <TheColdestMatter />
        <DeepDive title="Condensation, and the Thread of the Module" accentColor="rose">
          <p>
            For bosons μ must stay below the lowest level. Cool a box of them and μ creeps up towards it; but even with μ there,
            all the higher levels together hold only 2.612 atoms per cubed wavelength, λ = h/√(2πmkT). Any more must be in
            the lowest state. So condensation begins at nλ<sup>3</sup> = 2.612, and the share in one state is 1 − (T/T<sub>c</sub>)
            <sup>3/2</sup> in a box and 1 − (T/T<sub>c</sub>)<sup>3</sup> in a round trap, where kT<sub>c</sub> = 0.94 ħωN
            <sup>1/3</sup>. In a box of one or two dimensions the higher levels can always hold everyone, because so many lie near the bottom,
            and the ideal gas never condenses. Finite clouds are counted exactly with
          </p>
          <p className={FORMULA}>
            N Z<sub>N</sub>(β) = Σ<sub>j</sub> Z<sub>1</sub>(jβ) Z<sub>N−j</sub>(β), &nbsp; j = 1 to N,
          </p>
          <p>
            and the chance of at least j atoms in a state of energy E is e<sup>−jβE</sup>Z<sub>N−j</sub>/Z<sub>N</sub>. Photons in an
            ordinary oven do not condense, since their number is not fixed: cooled, they are absorbed. In 2010 a group
            in Bonn kept the number fixed, with dye between curved mirrors, and saw light condense at room temperature.
          </p>
          <p>
            Einstein saw all this in 1925, for a gas nobody could make. Eric Cornell and Carl Wieman’s group condensed rubidium-87 in
            June 1995, near 170 nK; Wolfgang Ketterle’s group condensed sodium months later, with up to half a million atoms; the three shared the Nobel
            Prize of 2001. Superfluidity is related but distinct: liquid helium flows without friction below 2.17 K though its
            atoms push so hard on each other that under a tenth are in the lowest state, and an ideal condensate, with no forces
            at all, would not be a superfluid by Landau’s criterion. The coldest effective temperatures come from letting a cloud expand and gently
            focusing it: 38 pK in a drop tower in 2021, and 9.7 pK (from 7.0 to 12.9) on the Tiangong space station, reported on 5 November 2026.
          </p>
          <p>
            One idea has run through every lesson. Take whatever arrangements there are, count them, and expect the kind there is
            most of. Counting gave entropy; the slope of entropy gave temperature; what a bath loses by lending
            gave Boltzmann’s factor; and energy against entropy gave melting, magnets and life. Quantum mechanics did not change the
            principle. It changed what counts as an arrangement, and starlight, metals, dead stars and condensates are the difference that makes. See also:{' '}
            <Link href="/thermodynamics/counting-arrangements" className={LINK}>
              Counting Arrangements
            </Link>
            ,{' '}
            <Link href="/quantum-mechanics/identical-particles" className={LINK}>
              Identical Particles
            </Link>
            ,{' '}
            <Link href="/quantum-field-theory/particles-depend-on-the-observer" className={LINK}>
              Particles Depend on the Observer
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A wave can hold only whole packets hf, so fast waves stay empty, and hot things glow with a finite light whose colour tells their temperature.</li>
          <li>Identical particles are counted by how many are in each place: bosons then bunch, and fermions never share, with no force involved.</li>
          <li>Fermions fill a sea that resists squeezing at absolute zero, which keeps electrons from soaking up heat and holds up white dwarfs, up to about 1.4 Suns.</li>
          <li>Cold enough for their waves to overlap, bosons run out of room in the higher levels and gather in one state.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
