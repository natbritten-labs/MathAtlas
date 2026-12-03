import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EntropyAccounts } from '@/components/Thermo/SecondLaw/EntropyAccounts';
import { MixingAndStirring } from '@/components/Thermo/SecondLaw/MixingAndStirring';
import { WhatTemperatureIs } from '@/components/Thermo/SecondLaw/WhatTemperatureIs';
import { DALTON } from '@/lib/thermo/constants';
import { perParticle, sackurTetrode } from '@/lib/thermo/entropy';

export const metadata: Metadata = {
  title: 'Temperature and the Second Law | Thermodynamics | MathAtlas',
  description:
    'Entropy is the logarithm of the number of arrangements, and temperature is what its slope is called. Balance two slopes, keep the entropy accounts of melting ice and of the Earth, and stir dye in and out again.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

/** Atomic mass in daltons, and the standard entropy in tables at 298.15 K and 1 bar, J/(mol K). */
const GASES: readonly [string, number, number][] = [
  ['helium', 4.0026, 126.15],
  ['neon', 20.1797, 146.33],
  ['argon', 39.948, 154.85],
];

export default function TheSecondLawPage() {
  const argon = sackurTetrode(39.948 * DALTON, 298.15, 1e5);
  return (
    <ThermoPageLayout slug="the-second-law">
      <PageHeader title="Temperature and the Second Law" theme="rose">
        <p>
          Take the logarithm of the number of arrangements and you have entropy. Ask how fast entropy grows as you add
          energy and you have temperature.
        </p>
        <p>The second law is then not a new law at all: things go where there are more ways to be.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="What Temperature Is"
          theme="rose"
          description={
            <p>
              Drag the energy from one block to the other until the two tangents are equally steep, or let heat flow and
              watch it find that place. Then heat some spins past the point where hotter stops meaning positive.
            </p>
          }
        />
        <WhatTemperatureIs />
        <DeepDive title="One over T Is a Slope" accentColor="rose">
          <p>
            Let a body hold energy E in Ω(E) different ways, and put S = k ln Ω. The logarithm is there because the
            arrangements of two separate bodies multiply, so that their entropies add. Give the body a little more energy
            and S grows at a rate that we call one over its temperature:
          </p>
          <p className={FORMULA}>1/T = slope of S against E = dS/dE</p>
          <p>
            Move a little energy δE from a body at T<sub>1</sub> to one at T<sub>2</sub> and the total changes by δE(1/T
            <sub>2</sub> − 1/T<sub>1</sub>), which is positive exactly when T<sub>1</sub> is the greater. So heat goes from
            hot to cold because “hot” is the name for the side that loses little entropy with its energy. Nothing here
            compares how much energy each has: temperature is not the total energy, nor is heat a stuff that a body is
            full of. Boltzmann’s constant adds no physics. It converts an energy, the natural unit for a temperature, to
            kelvin, and since 2019 its value is fixed by definition. With k = 1 entropy is a pure number, ln Ω, and
            temperature is in joules, or in quanta.
          </p>
          <p>
            For most bodies more energy always means more arrangements, and T is positive. A set of spins in a magnetic
            field can take only so much, and above half of that the slope is negative. Edward Purcell and Robert Pound
            did it in 1951 with the nuclear spins of a lithium fluoride crystal: they turned the magnetic field over
            faster than the spins could follow, and for some minutes most of the spins pointed the costly way. Passing
            through infinite temperature, 1/T goes smoothly through zero, which is why the ruler of hotness in the demo
            is marked in −1/T: from 0<sup>+</sup>, the coldest, through ±∞, to 0<sup>−</sup>, the hottest of all.
          </p>
          <p>
            At the other end the slope grows without limit. Walther Nernst proposed in 1906 that entropy changes vanish
            as the temperature goes to zero, and Planck put it as S → 0: a body in its one lowest state has ln 1. That is
            the third law, and it is why heat capacities must vanish at low temperature. (A few crystals are caught in
            one of many nearly equal arrangements and keep some entropy when cooled.) Absolute zero does not mean that
            everything stops: an oscillator in its lowest state still has its zero-point motion, which cannot be given
            away.
          </p>
          <p>
            Can S itself be measured, and not only its changes? For a gas of single atoms Otto Sackur (1911) and Hugo
            Tetrode (1912) counted states in cells of size h, dividing by N! because atoms of a kind are alike:
          </p>
          <p className={FORMULA}>
            S = Nk [ln((V/N)(2πmkT/h<sup>2</sup>)<sup>3/2</sup>) + 5/2]
          </p>
          <p>
            For argon at 298.15 K and 1 bar this is {argon.toFixed(2)} J/(mol K), or {perParticle(argon).toFixed(1)} k per
            atom. Tables give 154.85 J/(mol K), and adding up measured heat capacities and latent heats from near absolute
            zero agrees within its errors. Planck’s constant, read off from the entropy of a gas, in 1912.
          </p>
          <div className="relative overflow-x-auto">
            <table className="w-full max-w-md text-left text-xs">
              <caption className="sr-only">Sackur–Tetrode entropies beside tabulated ones</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">298.15 K, 1 bar</th>
                  <th className="py-1 pr-3 font-normal">formula, J/(mol K)</th>
                  <th className="py-1 font-normal">tables, J/(mol K)</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {GASES.map(([name, mass, table]) => (
                  <tr key={name} className="border-t">
                    <td className="py-1 pr-3 font-sans">{name}</td>
                    <td className="py-1 pr-3">{sackurTetrode(mass * DALTON, 298.15, 1e5).toFixed(2)}</td>
                    <td className="py-1">{table.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            See also:{' '}
            <Link href="/thermodynamics/counting-arrangements" className={LINK}>
              Counting Arrangements
            </Link>
            ,{' '}
            <Link href="/thermodynamics/the-boltzmann-distribution" className={LINK}>
              The Boltzmann Distribution
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Entropy Accounts"
          theme="rose"
          description={
            <p>
              Pick a process and watch who gains entropy and who loses it. Then try to design one whose total goes down,
              and see where the bar turns red.
            </p>
          }
        />
        <EntropyAccounts />
        <DeepDive title="Clausius, Kelvin and the Total" accentColor="rose">
          <p>
            A body at temperature T that takes in a little heat δQ gains entropy δQ/T, however the heat arrives; a body
            that is pushed slowly, with no heat, gains none. To find the change in anything, imagine a slow way of getting
            from the first state to the last, and add up δQ/T along it: for a block of constant heat capacity C that gives
          </p>
          <p className={FORMULA}>
            ΔS = C ln(T<sub>end</sub>/T<sub>start</sub>), &nbsp;&nbsp; melting: ΔS = L/T, &nbsp;&nbsp; ideal gas at fixed T:
            ΔS = nR ln(V<sub>end</sub>/V<sub>start</sub>)
          </p>
          <p>
            The slow way is only a way of finding the answer. Entropy belongs to the state, so a gas let into a vacuum
            gains as much as one let out slowly. What differs is the surroundings, and that is what makes one of them
            reversible. <em>Spontaneous</em> means that the total, of everything that takes part, goes up. A part may go
            down as far as you like, and in a freezer or a growing plant it does.
          </p>
          <p>
            Rudolf Clausius in 1850, and more sharply in 1854, took as the principle that heat does not pass of itself from a
            colder body to a warmer. Lord Kelvin’s version of 1851 is that no cycle turns heat from a single source wholly into
            work. They are the same law. If heat could climb for nothing, you could send an engine’s waste heat back up and have
            Kelvin’s forbidden engine; if you had Kelvin’s engine, its work could drive a refrigerator, and heat would climb for
            nothing. Both are the statement that the total does not go down, which is how Clausius put it in 1865 after naming
            entropy: “Die Energie der Welt ist constant. Die Entropie der Welt strebt einem Maximum zu.” The energy of the world
            is constant; the entropy of the world strives towards a maximum.
          </p>
          <p>
            What counting adds is how strict the law is. If one state of affairs has a total smaller than another by ΔS, it can come
            about in fewer ways by a factor e<sup>ΔS/k</sup>. For a few particles that is a modest factor and the total slips back now and then, as the two gases
            in the demo show. One joule per kelvin is 7 × 10<sup>22</sup> k.
          </p>
          <p>
            The Earth is not an isolated body, and life on it breaks no law. Light at about 5800 K arrives and the same
            energy leaves at about 255 K. Thermal light carries entropy 4E/3T, and the number of photons goes as E/T, so some
            23 infrared photons leave for each one that came. Whether the whole universe runs down to a final
            evenness, the “heat death” discussed since the 1850s, is a question about gravity and expansion which this
            simple bookkeeping cannot settle. See also:{' '}
            <Link href="/thermodynamics/engines" className={LINK}>
              Engines
            </Link>
            ,{' '}
            <Link href="/thermodynamics/the-arrow-of-time" className={LINK}>
              The Arrow of Time
            </Link>
            ,{' '}
            <Link href="/thermodynamics/maxwells-demon" className={LINK}>
              Maxwell’s Demon
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Mixing and Stirring"
          theme="rose"
          description={
            <p>
              Pull the partition and change how finely you look. Then mix a gas with itself, stir dye in and stir it out again,
              and find the work that mixing could have done.
            </p>
          }
        />
        <MixingAndStirring />
        <DeepDive title="Coarse Graining, and Gibbs’s Puzzle" accentColor="rose">
          <p>
            To count arrangements you must first say which differences you are not looking at. Choose a grid and record only the
            numbers in each cell: the entropy is the logarithm of how many detailed arrangements fit the record. With one cell the
            record never changes; with a cell per molecule it fits one arrangement. In between it hardly matters, because a finer
            grid changes the entropy by nearly the same amount before and after. This is what it means that entropy is not simply disorder: it
            counts what a description leaves open. It is missing information, k ln 2 for each unanswered yes-or-no question. See
            also:{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon Entropy
            </Link>
            .
          </p>
          <p>
            Mixing n<sub>1</sub> and n<sub>2</sub> moles of ideal gases at the same pressure and temperature gains
          </p>
          <p className={FORMULA}>
            ΔS = −R [n<sub>1</sub> ln x<sub>1</sub> + n<sub>2</sub> ln x<sub>2</sub>], &nbsp;&nbsp; x<sub>1</sub> = n<sub>1</sub>/(n
            <sub>1</sub> + n<sub>2</sub>)
          </p>
          <p>
            however alike the two gases are, and nothing at all if they are the same. Josiah Willard Gibbs discussed this in
            1876. There is no half-way: two gases either can be told apart by something, and then a membrane could in principle
            sort them and the mixing could have done work, or they cannot. Counting agrees only if swapping two particles of a
            kind makes no new arrangement. Then the count is divided by N!, the entropy of twice as much gas is twice as much
            (it is <em>extensive</em>), and the gain from pulling the partition drops from 2N ln 2 to about ½ ln(πN). This is
            how nature counts: particles of a kind are identical, not merely hard to label. See also:{' '}
            <Link href="/thermodynamics/quantum-gases" className={LINK}>
              Quantum Gases
            </Link>
            .
          </p>
          <p>
            Stirring an incompressible liquid preserves the area of every patch of dye, however long and thin. The
            fine-grained entropy of the pattern never changes; only the coarse-grained one grows, when threads become finer
            than the grid. So stirring by itself is reversible, as the demo shows. What makes mixing final is the small
            random motion that blurs the threads: it would take an age to spread the dye across the square, but once
            stirring has drawn the threads out it has hardly any way to go. See also:{' '}
            <Link href="/classical-mechanics/phase-space" className={LINK}>
              Phase Space
            </Link>{' '}
            and{' '}
            <Link href="/thermodynamics/the-arrow-of-time" className={LINK}>
              The Arrow of Time
            </Link>
            .
          </p>
          <p>
            Mix through semipermeable pistons, slowly and at one temperature, and the work you can get is T ΔS. For salt and
            fresh water the pressure on the membrane is the osmotic pressure, close to cRT for c moles of dissolved particles
            per unit of volume (Jacobus van ’t Hoff, 1880s): the law of an ideal gas, for the same reason, that the particles
            are far apart and have the whole volume to be in. It comes to about 27 bar for the sea, which makes each cubic metre of
            river worth up to about three quarters of a kilowatt hour where it is thrown away.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Entropy is k times the logarithm of the number of arrangements, and 1/T is its slope against energy.</li>
          <li>
            Heat goes from hot to cold because the cold side gains more entropy from a joule than the hot side loses with it.
          </li>
          <li>
            Any part may lose entropy; the total of everything involved does not, or rather does so with odds that no large
            system ever meets.
          </li>
          <li>
            Entropy counts what a description leaves open: mixing loses sight of which is where, and the work it could have done.
          </li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
