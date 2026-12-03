import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HowMuchHeatItTakes } from '@/components/Thermo/FirstLaw/HowMuchHeatItTakes';
import { PushAPiston } from '@/components/Thermo/FirstLaw/PushAPiston';
import { TheAreaUnderThePath } from '@/components/Thermo/FirstLaw/TheAreaUnderThePath';

export const metadata: Metadata = {
  title: 'Heat and Work | Thermodynamics | MathAtlas',
  description:
    'There are two ways to give a gas energy: warm it or squeeze it. Push a piston, read the work as an area, and find that only the total of heat and work counts.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function HeatAndWorkPage() {
  return (
    <ThermoPageLayout slug="heat-and-work">
      <PageHeader title="Heat and Work" theme="rose">
        <p>
          Energy can enter a gas in two ways. Put it beside something hotter and its molecules are jostled faster: that
          is heat. Push in a piston and its molecules bounce off faster: that is work. The gas keeps no record of which.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Push a Piston"
          theme="rose"
          description={
            <p>
              Drag the piston, or squeeze the gas slowly and then in a slam, and watch the account of work, heat and
              energy. Then keep the walls warm, let the gas rush into an empty space, and magnify a single bounce.
            </p>
          }
        />
        <PushAPiston />
        <DeepDive title="The First Law" accentColor="rose">
          <p>
            A molecule meets the piston at speed v. If the piston is coming the other way at speed u, then to someone
            riding on the piston the molecule arrives at v + u and, in an elastic bounce, leaves at v + u. Back in the
            box that is v + 2u. Its energy has risen by 2mu(v + u), taken from whoever is pushing. Add up every bounce
            and you have the work done on the gas. Heat is the same thing without the push: molecules of a hot wall,
            jiggling at random, on average hand energy to molecules that hit them. The account is
          </p>
          <p className={FORMULA}>ΔU = Q + W</p>
          <p>
            with Q the heat into the gas and W the work done <em>on</em> it, both counted positive when energy goes in.
            This is the first law of thermodynamics, and here it is nothing more than the conservation of energy with
            every collision counted. (Many books take W as the work done <em>by</em> the gas and write ΔU = Q − W. The
            next demo uses that sign, because there it is an area.) The energy U is a <em>function of state</em>: it
            depends only on the condition the gas is in now. Heat and work are not; they are two ways of delivering
            energy, and once it is delivered there is no such thing as the heat “in” the gas. In 1845 James Joule let
            compressed air expand into an empty vessel and found no change of temperature that he could measure: no
            heat, no work, the same energy. See also:{' '}
            <Link href="/classical-mechanics/momentum-and-collisions" className={LINK}>
              Momentum and Collisions
            </Link>
            .
          </p>
          <p>
            A change in which no heat flows is called <em>adiabatic</em>. If it is also slow, the flat gas here keeps T
            × A constant, where A is its area, and so PA<sup>2</sup> too. In three dimensions, T V<sup>γ − 1</sup> and P V
            <sup>γ</sup> are constant, where γ is 5/3 for single atoms and 7/5 for air. That warms the barrel of a
            bicycle pump. Squeeze air at 20 °C to an eighteenth of its volume, as a diesel engine does, and the ideal
            formula gives about 930 K, or 660 °C: enough to light the fuel with no spark. Air rising past a mountain
            does the reverse. It expands against the thinner air above it, does work, and cools by g/c
            <sub>p</sub> = 9.81/1005, about 9.8 °C for each kilometre, as long as no water condenses.
          </p>
          <p>
            Slow is the cheapest way to squeeze. A fast piston runs into molecules that have had no time to get out of
            its way, so it meets more pressure than the gas has on average and more work is needed for the same final
            volume. A piston pulled away fast meets less pressure and gets less work back, and one that outruns the
            molecules gets none. Squeeze fast and let out fast, and you do not recover what you put in. That loss is a
            first sight of the second law. See also:{' '}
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
          title="The Area Under the Path"
          theme="rose"
          description={
            <p>
              Drag from A to B to take the gas along any path you like, and compare the heat, the work and the change of
              energy in the table. Then switch to a loop and find what its area means.
            </p>
          }
        />
        <TheAreaUnderThePath />
        <DeepDive title="Paths, Adiabats and the Speed of Sound" accentColor="rose">
          <p>
            When a gas at pressure P pushes a piston of area S through a small distance d, the force is PS and the work
            is PSd, which is P times the small increase in volume. So the work done by the gas is the area under its
            path in this diagram, counted negative when the gas is being squeezed. A path can only be drawn if the gas
            has one pressure and one temperature at every moment, so each change must be slow enough for it to settle.
            Such a path can be followed in either direction and is called <em>reversible</em>. The slam and the free
            expansion in the first demo have ends but no path between them.
          </p>
          <p>
            One mole with f ways of moving has U = f/2 RT. Heating it at constant volume takes f/2 R per kelvin. At
            constant pressure the gas also does work R per kelvin as it expands, so the total is (f/2 + 1)R. The ratio
            of the two is γ = 1 + 2/f. With no heat at all, the first law says that the energy lost equals the work
            done, and working that out step by step gives the adiabat:
          </p>
          <p className={FORMULA}>
            isotherm: PV = constant, &nbsp;&nbsp; adiabat: PV<sup>γ</sup> = constant
          </p>
          <p>
            Wherever the two cross, the adiabat is γ times as steep, because a gas that is squeezed with no heat
            escaping also warms up, and pushes back harder. Nicolas Clément and Charles Desormes measured γ for air in
            1819 with little more than a large bottle, a tap and a manometer.
          </p>
          <p>
            Sound is a train of small squeezes. Newton in effect took them to be at constant temperature, which makes the speed
            √(kT/m), with m the mass of a molecule: 290 m/s in air at 20 °C. The true value is 343 m/s, so Newton was
            about 15% low. Laplace saw why. The squeezes come too fast for heat to flow from crest to trough, so they
            are adiabatic, and the air is stiffer by the factor γ:
          </p>
          <p className={FORMULA}>
            c = √(γkT/m) = √(1.4 × 8.314 × 293.15 / 0.02897) = 343 m/s
          </p>
          <p>
            Timing an echo therefore measures γ, and so counts the ways a molecule of air can move. In a loop the gas
            returns to its starting energy, so whatever net work came out was paid for by net heat going in. See also:{' '}
            <Link href="/thermodynamics/engines" className={LINK}>
              Engines
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Much Heat It Takes"
          theme="rose"
          description={
            <p>
              Warm two gases and see why one needs twice the heat, give molecules room to spin, and heat a kilogram of
              ice until it is steam. Then warm water with a falling weight and no heat at all.
            </p>
          }
        />
        <HowMuchHeatItTakes />
        <DeepDive title="From Caloric to the Joule" accentColor="rose">
          <p>
            In the eighteenth century many chemists thought of heat as a substance, <em>caloric</em>, an invisible and
            weightless fluid that flowed from hot bodies to cold and could be neither made nor destroyed. It explained
            mixing very well, since heat lost by one body is heat gained by the other. What it could not explain was
            friction. In 1798 Benjamin Thompson, Count Rumford, reported on the boring of brass cannon in Munich: a
            blunt borer turned by horses brought water to the boil, and the heat kept coming as long as the horses kept
            walking. Something that can be drawn out without limit cannot be a substance stored in the metal.
          </p>
          <p>
            Julius Robert Mayer in 1842, and James Joule in a long series of experiments through the 1840s, put a number on it.
            Mayer worked from the difference between a gas’s two heat capacities, the same difference you measured in
            the first panel. Joule stirred water with falling weights, and his figure of 1850, 772 foot-pounds to warm
            a pound of water by one degree Fahrenheit, comes to 4.15 joules per gram per degree, within 1% of today’s 4.18. A{' '}
            <em>calorie</em> is the heat that warms a gram of water by one degree, now defined as 4.184 J; the Calorie
            on a food label is a thousand of them. Heat and work are measured in the same unit because they are the
            same thing, energy, on the move in two different ways.
          </p>
          <p>
            <em>Heat capacity</em> counts the places a body has to put energy. Each independent way of moving takes an
            average of ½kT, so a mole with f of them holds f/2 RT: 3/2 R = 12.5 J/(mol K) for helium and argon, and 5/2
            R = 20.8 for nitrogen, whose molecules fly in three directions and tumble about two axes. An atom in a solid
            shakes in three directions, with motion and stretching counted separately, making 3R = 24.9. That is the
            rule Dulong and Petit announced in 1819.
          </p>
          <p>
            And it fails, in an orderly way. Two joined atoms should also vibrate, and nitrogen’s at room temperature do
            not. Diamond holds only a quarter of 3R. Hydrogen, cooled far enough, stops tumbling and behaves like
            helium. It is as though each motion were switched off below a temperature of its own, and that was one of
            the first signs that classical physics was not the whole story. See also:{' '}
            <Link href="/thermodynamics/the-boltzmann-distribution" className={LINK}>
              The Boltzmann Distribution
            </Link>
            ,{' '}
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
            The energy of a gas changes by the heat put in plus the work done on it, ΔU = Q + W, and it keeps no record of
            which was which.
          </li>
          <li>
            Squeezing warms a gas because molecules rebound faster from an approaching wall; expanding cools it only if
            it pushes something.
          </li>
          <li>
            Work is the area under the path in the pressure–volume diagram: it depends on the path, and so does the heat,
            but the change of energy does not.
          </li>
          <li>
            Heat capacity counts the places energy can go: more ways to move, a weight to lift or ice to melt all take
            heat without adding as much temperature.
          </li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
