import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { OneDimensionIsNotEnough } from '@/components/Thermo/Ising/OneDimensionIsNotEnough';
import { PaintingMagnets } from '@/components/Thermo/Ising/PaintingMagnets';
import { TheTemperatureWhereItDecides } from '@/components/Thermo/Ising/TheTemperatureWhereItDecides';

export const metadata: Metadata = {
  title: 'The Ising Model | Thermodynamics | MathAtlas',
  description:
    'A grid of tiny magnets that like to agree with their neighbours. Paint and cool 65,536 of them, measure the temperature where they make up their minds against Onsager’s exact answer, and see why a chain never does.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function TheIsingModelPage() {
  return (
    <ThermoPageLayout slug="the-ising-model">
      <PageHeader title="The Ising Model" theme="rose">
        <p>
          A grid of arrows, each up or down, each preferring to match its four neighbours, all shaken by heat.
        </p>
        <p>It is the simplest thing that can change its mind all at once.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Painting Magnets"
          theme="rose"
          description={
            <p>
              Paint patches with your finger, then drag the temperature through 2.269 and back. In the other tabs, tap one
              spin to see its chances, and push the whole lattice back and forth with a field.
            </p>
          }
        />
        <PaintingMagnets />
        <DeepDive title="A Model of Agreement" accentColor="rose">
          <p>
            Wilhelm Lenz proposed the model in 1920 as a picture of a magnet, and gave it to a student, Ernst Ising, who
            solved it for a chain in a thesis of 1924 (published in 1925). The chain never orders. Ising argued that the same would hold in
            two and three dimensions, which is wrong, and the model was put aside for a decade. Its energy is
          </p>
          <p className={FORMULA}>
            E = −J Σ<sub>neighbours</sub> s s′ − h Σ s, &nbsp;&nbsp; s = +1 or −1
          </p>
          <p>
            and its states have Boltzmann’s probabilities, e<sup>−E/kT</sup>/Z. A spin surrounded by its own kind costs 8J to turn over; in
            the film it is tried again and again and refused nearly always, which is all that “order” amounts to. That way of simulating, accept
            with chance min(1, e<sup>−ΔE/kT</sup>), was published in 1953 by Nicholas Metropolis, Arianna and Marshall Rosenbluth, and
            Augusta and Edward Teller, for hard discs, on an early computer at Los Alamos. It needs only differences of energy, never Z. See also:{' '}
            <Link href="/thermodynamics/the-boltzmann-distribution" className={LINK}>
              The Boltzmann Distribution
            </Link>{' '}
            and{' '}
            <Link href="/probability/markov-chains" className={LINK}>
              Markov Chains
            </Link>
            .
          </p>
          <p>
            Rudolf Peierls saw in 1936 why the plane differs from the chain. Draw the boundary round an island of wrong spins. If it
            has ℓ steps it costs 2Jℓ. How many such boundaries are there? At each step it can go on in at most three directions, so
            no more than about 3<sup>ℓ</sup>, and
          </p>
          <svg viewBox="0 0 320 130" className="mx-auto my-2 w-full max-w-md" role="img" aria-label="An island of down spins in a sea of up spins, with its boundary of fourteen broken bonds.">
            {Array.from({ length: 5 }, (_, y) =>
              Array.from({ length: 13 }, (_, x) => {
                const down = (y === 1 && x >= 5 && x <= 7) || (y === 2 && x >= 4 && x <= 7) || (y === 3 && x === 5);
                const cx = 16 + 24 * x;
                const cy = 17 + 24 * y;
                return (
                  <g key={`${x} ${y}`} stroke={down ? '#38bdf8' : '#fb7185'} strokeWidth={2} fill="none">
                    <path d={down ? `M${cx} ${cy - 7}V${cy + 7}M${cx - 4} ${cy + 3}L${cx} ${cy + 7}L${cx + 4} ${cy + 3}` : `M${cx} ${cy + 7}V${cy - 7}M${cx - 4} ${cy - 3}L${cx} ${cy - 7}L${cx + 4} ${cy - 3}`} />
                  </g>
                );
              }),
            )}
            <path d="M124 29H196V77H148V101H124V77H100V53H124Z" fill="none" stroke="#fbbf24" strokeWidth={2.5} />
          </svg>
          <p>
            each length weighs at most (3e<sup>−2J/kT</sup>)<sup>ℓ</sup>. When it is cold enough for the bracket to be well below one, long boundaries are
            hopelessly rare, however large the lattice, and most spins agree. (Robert Griffiths and Roland Dobrushin made the argument
            watertight in the 1960s.) In a chain a boundary is two points, whatever the size of the island, and nothing stops it.
          </p>
          <p>
            The same sum describes other things. Call up “an atom here” and down “no atom” and it is a <em>lattice gas</em>, whose
            magnetisation is a density and whose transition is condensation. Call them copper and zinc and, with J negative, it is the ordering of brass. John Hopfield in
            1982 built a memory out of Ising spins joined by many different Js, each standing for a nerve cell that is firing or not. It has been used for opinions too, with more caution needed: people are not
            at thermal equilibrium, and what the model shows is only that mild agreement between neighbours can be enough to
            produce a landslide. See also:{' '}
            <Link href="/thermodynamics/phase-changes" className={LINK}>
              Phase Changes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Temperature Where It Decides"
          theme="rose"
          description={
            <p>
              Watch four sizes of lattice being measured beside the exact curves, then drag a line to where the curves of
              different sizes cross. The other tabs count every state, time a lattice’s changes of mind, and race two ways of simulating it.
            </p>
          }
        />
        <TheTemperatureWhereItDecides />
        <DeepDive title="Onsager’s Answer" accentColor="rose">
          <p>
            Turn every spin over and the energy (with no field) is unchanged, so by symmetry the average of m is exactly zero, at any
            temperature, on any finite lattice. What changes below T<sub>c</sub> is the time it takes to see it. The two directions
            are valleys of the free energy with a pass between, and the pass rises in proportion to the side L, because crossing it means carrying a wall
            right across the lattice. The wait grows like e<sup>2Lσ/kT</sup>, where σ is the free energy of a wall for each step of its length. For a lattice with no end the wait is
            for ever: the symmetry of the law is broken by the state. A finite lattice has no phase transition, strictly. Z is a finite sum of
            exponentials, smooth in T, and corners can appear only in the limit. This is <em>spontaneous symmetry breaking</em>. See also:{' '}
            <Link href="/quantum-field-theory/symmetry-breaking" className={LINK}>
              Symmetry Breaking
            </Link>
            .
          </p>
          <p>
            Hendrik Kramers and Gregory Wannier located T<sub>c</sub> in 1941 without solving the model. Expand Z when it is hot and
            you get a sum over closed curves, each weighted by tanh(J/kT) to its length. Expand it when it is cold and you get a sum over the closed boundaries of islands,
            each weighted by e<sup>−2J/kT</sup> to its length. On a square lattice these are the same curves. So hot and cold are mirror images, and a single singular point must sit at the
            mirror:
          </p>
          <p className={FORMULA}>
            tanh(J/kT<sub>c</sub>) = e<sup>−2J/kT<sub>c</sub></sup>, &nbsp; that is &nbsp; sinh(2J/kT<sub>c</sub>) = 1, &nbsp; kT<sub>c</sub> = 2J/ln(1 + √2) = 2.269J
          </p>
          <p>
            Lars Onsager found Z itself in 1944. The energy is −√2 J at T<sub>c</sub>, and the heat capacity becomes infinite there as −ln |T −
            T<sub>c</sub>|, so gently that a simulation must be large to show it. Bruria Kaufman simplified the solution in 1949, and gave the formula for a finite lattice that
            the thin curves in the demo come from. Onsager announced the magnetisation without giving a proof; Chen-Ning Yang published one in 1952:
          </p>
          <p className={FORMULA}>
            m = (1 − sinh<sup>−4</sup>(2J/kT))<sup>1/8</sup>
          </p>
          <p>
            That one eighth was a shock, because the theory of the time, in which each spin feels the average of the rest, always gives one half: m =
            tanh(4Jm/kT) near T = 4J/k. No one has solved the plane in a field, nor the cube. Kurt Binder’s cumulant (1981) reads T<sub>c</sub> from small
            lattices because at T<sub>c</sub>, and only there, a lattice looks statistically the same at every size. And there single spins are a poor way to simulate: patches as wide as the lattice change only at their edges, and the memory
            grows as about L<sup>2.17</sup>. Robert Swendsen and Jian-Sheng Wang (1987) and Ulli Wolff (1989) turn whole clusters at once, joining
            like neighbours with chance 1 − e<sup>−2J/kT</sup>, the one value for which every cluster can be turned over without further ado. See also:{' '}
            <Link href="/thermodynamics/critical-points" className={LINK}>
              Critical Points and Universality
            </Link>{' '}
            and{' '}
            <Link href="/quantum-field-theory/the-renormalisation-group" className={LINK}>
              The Renormalisation Group
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Dimension Is Not Enough"
          theme="rose"
          description={
            <p>
              Cool the chain and watch its walls wander, meet and come back. Then widen it a row at a time, price the islands of
              the plane, and run the same rule in three dimensions.
            </p>
          }
        />
        <OneDimensionIsNotEnough />
        <DeepDive title="Walls, Islands and Dimension" accentColor="rose">
          <p>
            In a chain each bond is broken or not without regard to the others, so Z is one bond’s sum to the power N: Z = 2(2 cosh(J/kT))<sup>N−1</sup> for an open chain.
            Hence a mean energy of −J tanh(J/kT), a heat capacity with a smooth bump and no spike, walls on a share 1/(1 + e<sup>2J/kT</sup>) of the bonds, and
            runs of mean length 1 + e<sup>2J/kT</sup>. At a temperature of 0.2 J/k that is 22,000 spins; at 0.1 it is five hundred million. The length is never infinite until T = 0, though to a short cold
            chain it may as well be.
          </p>
          <p>
            The argument is about free energy. One wall costs 2J, and has N places to be, which is worth kT ln N. A long enough chain always
            takes the bargain. Two chains side by side can trade at 4J, three at 6J; a strip of width W always forgets, at a distance growing
            as e<sup>Wσ/kT</sup>. Only when the width is endless too does the price outrun the freedom. One is therefore the <em>lower critical
            dimension</em> of the Ising model: order at T &gt; 0 needs more than that. Spins that can point any way in a plane or in space are easier to mislead,
            since they can turn a little at a time and need no sharp wall. David Mermin and Herbert Wagner proved in 1966 that with short-range forces such spins do not order even in two
            dimensions.
          </p>
          <p>
            The conclusion depends on forces being short. If spins a distance r apart are joined by a coupling falling as r<sup>−α</sup>, Freeman Dyson showed in
            1969 that the chain does order when α lies between 1 and 2, because a wall then costs more the longer the runs on either side of it. Something similar happens to
            DNA when it is warmed. As a plain chain of open and closed pairs it could only come undone gradually; but an open stretch is a
            loop, and the number of ways to close a loop depends on its whole length, so the pieces affect one another at a distance. In the model of Douglas Poland and Harold Scheraga (1966) that makes
            a true transition possible.
          </p>
          <p>
            In three dimensions the model orders below 4.5115 J/k, known only from simulation and from series, to many digits. Many physicists have tried to solve the
            cube exactly. In very many dimensions each spin has so many neighbours that their average hardly varies, and mean field, kT<sub>c</sub> = 2dJ, becomes
            right.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-1 pl-5">
          <li>Each spin only looks at its neighbours, yet below 2.269 J/k the whole lattice agrees: order is made of local preference.</li>
          <li>Heat decides by counting: a wall costs 2J a step, and has more shapes the longer it is.</li>
          <li>A finite lattice only takes longer and longer to change its mind; a true phase transition needs an endless one.</li>
          <li>In one dimension a wall is a single point and always worth having, so a chain never orders above absolute zero.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
