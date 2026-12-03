import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BorrowingFromABath } from '@/components/Thermo/Boltzmann/BorrowingFromABath';
import { ItExplainsThings } from '@/components/Thermo/Boltzmann/ItExplainsThings';
import { ThePartitionFunction } from '@/components/Thermo/Boltzmann/ThePartitionFunction';

export const metadata: Metadata = {
  title: 'The Boltzmann Distribution | Thermodynamics | MathAtlas',
  description:
    'How likely is an atom to have borrowed an energy E from its warm surroundings? Count the loans, weigh the air, build levels and sum them, and explain hydrogen’s heat, cooking, starlight, nerves and magnets with one exponential.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function TheBoltzmannDistributionPage() {
  return (
    <ThermoPageLayout slug="the-boltzmann-distribution">
      <PageHeader title="The Boltzmann Distribution" theme="rose">
        <p>
          A single atom touching something large and warm borrows energy from it. How likely is it to have borrowed an
          amount E? Each unit borrowed leaves the large system fewer arrangements, by the same factor every time.
        </p>
        <p>
          The answer is e<sup>−E/kT</sup>, and nearly everything follows from it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Borrowing from a Bath"
          theme="rose"
          description={
            <p>
              Make the bath bigger, switch to the logarithmic axis, and watch the counted bars climb onto a straight line.
              Then find the same line in discs under gravity, and in the air.
            </p>
          }
        />
        <BorrowingFromABath />
        <DeepDive title="Why an Exponential" accentColor="rose">
          <p>
            Let the pair share a fixed energy E<sub>0</sub>, with every arrangement of the whole equally likely. If the small
            system is in one particular state, of energy E, then the bath has E<sub>0</sub> − E, and the number of ways the
            whole can be like that is the number of ways the bath can: Ω(E<sub>0</sub> − E). So that is the probability, up
            to a constant. The small system counts only through what it has taken. Now expand the logarithm for a small loan:
          </p>
          <p className={FORMULA}>
            ln Ω(E<sub>0</sub> − E) = ln Ω(E<sub>0</sub>) − E (d ln Ω/dE) + … = constant − E/kT
          </p>
          <p>
            because the slope of k ln Ω is 1/T. The next term is of order E<sup>2</sup> over the bath’s whole heat capacity,
            and for a large bath it is nothing. Hence, with β = 1/kT,
          </p>
          <p className={FORMULA}>
            P(state) = e<sup>−βE</sup>/Z
          </p>
          <p>
            This is the chance of one <em>state</em>. If g states share an energy, the chance of that energy is g times as much.
            It is also a statement about shares of time and of crowds, not about any one moment, and the state of least energy is
            always the likeliest single one. Boltzmann’s constant only converts units: kT at room temperature is
            4 × 10<sup>−21</sup> J, or a fortieth of an electronvolt. Ludwig Boltzmann reached the factor in 1868, generalising
            Maxwell’s law of speeds (which is this, with E = ½mv<sup>2</sup>) to molecules in any field of force. Josiah Willard
            Gibbs made it the starting point of statistical mechanics in 1902, and named it the canonical distribution.
          </p>
          <p>
            Under gravity E includes mgh, and numbers fall as e<sup>−mgh/kT</sup>. The same follows from mechanics alone: the pressure
            must drop by the weight of each slice, and P = nkT. What surprises is that the column is equally warm throughout.
            Each molecule slows as it climbs, but the slow ones never arrive, and since the factor for speed is itself an
            exponential in ½mv<sup>2</sup>, taking mgh off everyone and dropping those who cannot pay leaves exactly the same
            shape. The real atmosphere is colder higher up because it is stirred and heated from below, not because of this.
            Jean Perrin, in 1908 and 1909, counted grains of gum at different heights in a drop of water, found the exponential,
            and from kT/mg found k, and so Avogadro’s number. See also:{' '}
            <Link href="/thermodynamics/random-motion" className={LINK}>
              Random Motion
            </Link>
            ,{' '}
            <Link href="/thermodynamics/the-second-law" className={LINK}>
              Temperature and the Second Law
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Partition Function"
          theme="rose"
          description={
            <p>
              Drag the levels, change how many states share them, and sweep the temperature: one sum predicts every curve, and a
              hopping crowd checks it. Then measure a heat capacity from nothing but a wobble.
            </p>
          }
        />
        <ThePartitionFunction />
        <DeepDive title="Everything from One Sum" accentColor="rose">
          <p>
            The constant that makes the probabilities add to one is the partition function, written Z after the German{' '}
            <em>Zustandssumme</em>, sum over states:
          </p>
          <p className={FORMULA}>
            Z = Σ g<sub>i</sub> e<sup>−βE<sub>i</sub></sup>
          </p>
          <p>
            Reckoned from the lowest level it is roughly the number of states within kT of the bottom: one when cold, all of them
            when hot. Differentiating brings the energies down, so Z holds every average:
          </p>
          <p className={FORMULA}>U = −∂ ln Z/∂β, &nbsp;&nbsp; F = −kT ln Z, &nbsp;&nbsp; S = −∂F/∂T = (U − F)/T</p>
          <p className={FORMULA}>
            C = ∂U/∂T = Var(E)/kT<sup>2</sup>
          </p>
          <p>
            The last is worth a second look. How much heat a body takes in for a degree is fixed by how much its energy wobbles
            while nobody is heating it. Levels of two independent parts add, so their factors multiply, Z = Z<sub>1</sub>Z
            <sub>2</sub>, and U, S, C and F add. For N parts the energy grows as N and its wobble as √N, which is why
            a spoonful at fixed temperature might as well have fixed energy. The energy itself is found where (ways to hold
            it) × e<sup>−E/kT</sup> is greatest: a race between a rising count and a falling factor.
          </p>
          <p>
            Two levels a gap Δ apart give the hump in the heat capacity described by Walter Schottky in 1922, 0.439 k high at
            kT = 0.417 Δ. An oscillator gives Einstein’s curve of 1907, which froze out the heat capacity of solids. Levels with many states win
            when it is warm, since a level’s own F is E − kT ln g, and where two of these cross the crowd changes over. See also:{' '}
            <Link href="/thermodynamics/free-energy" className={LINK}>
              Free Energy
            </Link>
            .
          </p>
          <p>
            There is another way to the same place. Of all the ways to spread a crowd over levels with a given average energy, ask
            which has the most arrangements, that is, the greatest −Σ p ln p. Setting its slope to zero with the number and
            the energy held fixed gives ln p = −α − βE: Boltzmann’s factor again. Edwin Jaynes argued in 1957 that this is the
            least presumptuous guess for anyone who knows only the average. See also:{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon Entropy
            </Link>
            . The Metropolis rule used for the hopping is the same one that samples posteriors in{' '}
            <Link href="/statistics/bayesian-statistics" className={LINK}>
              Bayesian Statistics
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="It Explains Things"
          theme="rose"
          description={
            <p>
              Warm hydrogen from 10 K and watch its heat capacity climb in steps, then drag a barrier, a star’s temperature, a
              nerve’s voltage and a magnet’s field. It is the same factor five times.
            </p>
          }
        />
        <ItExplainsThings />
        <DeepDive title="Five Formulas and Their Caveats" accentColor="rose">
          <p>
            <strong>Heat capacities.</strong> If energies run smoothly, every term like ½mv<sup>2</sup> averages ½kT whatever its
            coefficient: equipartition. For a gas of two-atom molecules that makes 7/2 R, and it was never seen. James Clerk
            Maxwell thought this the greatest difficulty the molecular theory had met. The way out was that energies come in
            steps. A motion whose first step is much more than kT is frozen, and holds nothing. Arnold Eucken in 1912 cooled hydrogen until it behaved like a gas of single atoms. The
            exact shape of the curve was understood in 1927, when David Dennison saw that the two kinds of hydrogen, with
            parallel and opposed nuclear spins, do not convert during a measurement: each has its own Z, and the capacities are
            mixed three to one.
          </p>
          <p>
            <strong>Rates.</strong> Svante Arrhenius in 1889: rate = A e<sup>−E/RT</sup>. A barrier near 53 kJ/mol is what makes
            25 to 35 °C double a rate; other barriers give other factors, so “ten degrees doubles it” is a rule of thumb, and
            it fails outright where hotter ruins the machinery, as in living things. Cold-blooded creatures such as crickets chirp faster when warm for this kind of reason, within
            a narrow range. Counting the chance of being at the top and the time spent there gives Kramers’s rate of 1940, the dotted line.
          </p>
          <p>
            <strong>Stars.</strong> The share of atoms with an electron at the second level is 4e<sup>−10.2 eV/kT</sup>. Meghnad
            Saha in 1920 gave the balance between atoms and ions, in which the free electron’s enormous number of states per
            unit volume stands against 13.6 eV:
          </p>
          <p className={FORMULA}>
            N<sup>+</sup>/N = (2kT/P<sub>e</sub>)(Z<sup>+</sup>/Z)(2πm<sub>e</sub>kT/h<sup>2</sup>)<sup>3/2</sup> e
            <sup>−χ/kT</sup>
          </p>
          <p>
            That is why hydrogen, which costs 13.6 eV, is half ionised when kT is only 0.8. In a thesis of 1925 Cecilia Payne
            (later Payne-Gaposchkin) used these two formulas to turn strengths of lines into numbers of atoms, and found the stars
            alike in their heavier elements and overwhelmingly made of hydrogen and helium. Pressed by Henry Norris Russell, Payne
            called that last result almost certainly not real. It was right, as Russell agreed within four years.
          </p>
          <p>
            <strong>Channels.</strong> With two states whose energies differ by ze(V − V<sub>½</sub>), the share open is
            1/(1 + e<sup>−ze(V − V½)/kT</sup>). Alan Hodgkin and Andrew Huxley used this form in 1952, before anyone had
            seen a channel; Erwin Neher and Bert Sakmann recorded single ones in 1976. Real gates have several moving parts, so
            the two-state curve is a first approximation.
          </p>
          <p>
            <strong>Magnets.</strong> For spins with energies ±μB, M = Nμ tanh(μB/kT), which is Nμ<sup>2</sup>B/kT when kT is
            large: Curie’s law. The entropy depends on B/T alone, so spins cut off from heat keep B/T as the field is lowered.
            Peter Debye and William Giauque each proposed cooling this way in 1926, and in 1933 Giauque and MacDougall reached
            a fraction of a kelvin with it. The spins’ own interactions set a floor, as the residual field does in the demo:
            absolute zero is not reached. See also:{' '}
            <Link href="/thermodynamics/the-ising-model" className={LINK}>
              The Ising Model
            </Link>
            , where the spins do act on each other, and{' '}
            <Link href="/thermodynamics/quantum-gases" className={LINK}>
              Quantum Gases
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>
            A state that costs E is e<sup>−E/kT</sup> times as likely, because lending E costs the bath that factor of its arrangements.
          </li>
          <li>Air thins with height without getting colder by it: each kind of molecule has its own scale height, kT/mg.</li>
          <li>The partition function counts the states within reach, and energy, entropy, heat capacity and free energy all come out of it.</li>
          <li>A body’s heat capacity is the wobble of its energy; a motion whose first step is far above kT holds no heat at all.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
