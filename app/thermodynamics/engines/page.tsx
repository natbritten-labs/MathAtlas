import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BackwardsAndReal } from '@/components/Thermo/Engines/BackwardsAndReal';
import { CarnotsLimit } from '@/components/Thermo/Engines/CarnotsLimit';
import { DriveACycle } from '@/components/Thermo/Engines/DriveACycle';

export const metadata: Metadata = {
  title: 'Engines | Thermodynamics | MathAtlas',
  description:
    'Turn heat into motion with a piston and two temperatures. Drive an engine made of particles, try to beat the limit Carnot found in 1824, then run it backwards as a refrigerator and find where real engines lose their work.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function EnginesPage() {
  return (
    <ThermoPageLayout slug="engines">
      <PageHeader title="Engines" theme="rose">
        <p>
          Almost every power station, car and jet does one trick: take heat from something hot, turn part of it into
          motion, and throw the rest away. How small can the thrown-away part be?
        </p>
        <p>
          In 1824 Sadi Carnot found that the answer depends on two temperatures and on nothing else.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Drive a Cycle"
          theme="rose"
          description={
            <p>
              Watch the gas go round Carnot’s four strokes, then grab the piston and press the three buttons to make an
              engine of your own. Slow the piston, hurry it, and try to get work with only one reservoir.
            </p>
          }
        />
        <DriveACycle />
        <DeepDive title="What an Engine Has to Do" accentColor="rose">
          <p>
            A gas pushing a piston out does work, but a piston cannot go out for ever. To be an engine the gas must come
            back to where it started, and then its energy is what it was. So over a whole cycle the work done is the
            heat taken in less the heat given out:
          </p>
          <p className={FORMULA}>
            W = Q<sub>h</sub> − Q<sub>c</sub>, &nbsp;&nbsp; efficiency η = W/Q<sub>h</sub> = 1 − Q<sub>c</sub>/Q
            <sub>h</sub>
          </p>
          <p>
            Here, as engineers do, work is counted positive when the gas does it; some books count it the other way.
            Pushing the piston back in costs work, and the only way to spend less than was gained is to squeeze a gas
            that presses less hard: a cooler one. Cooling it means giving heat to something cold. That is why an engine
            needs a second temperature. Lord Kelvin (then William Thomson) made it a law in 1851, in words close to
            these: no engine working in a cycle can take heat from a single reservoir and turn it wholly into work. The
            demo does not prove it, but it lets you watch attempt after attempt fail. A single expansion can turn heat
            wholly into work, but the gas is left expanded. The law is about cycles.
          </p>
          <p>
            When the gas touches a reservoir at its own temperature, heat crosses a vanishing gap and each step could be
            undone. Move the piston quickly and the gas lags: cooler than the hot reservoir as it expands, warmer than
            the cold one as it is squeezed, and its pressure at the moving wall is off as well, since the molecules near
            the piston have not had time to spread the news. All of these shrink the loop. The dashed loop is the slow
            limit, with <em>isothermal</em> strokes in contact with a reservoir and <em>adiabatic</em> strokes
            insulated. For this flat gas an adiabatic stroke keeps the temperature times the area nearly constant (γ =
            2); in three dimensions the rule is TV<sup>γ−1</sup> constant, with γ = 5/3 for argon and 7/5 for air.
          </p>
          <p>
            Engines came well before the theory. Thomas Newcomen’s of 1712 pumped water from mines by condensing steam
            inside its own cylinder, so each stroke had to warm the metal again. In 1765 James Watt thought of a separate
            condenser, kept cold while the cylinder stayed hot, and cut the coal needed to a fraction. Sadi
            Carnot’s <em>Réflexions sur la puissance motrice du feu</em> (1824) asked what limits any such improvement.
            Carnot reasoned with the caloric theory, in which heat is a fluid that falls from hot to cold and turns a
            wheel on its way, none of it used up. That part was wrong, and the conclusion about the limit survived. See
            also:{' '}
            <Link href="/thermodynamics/heat-and-work" className={LINK}>
              Heat and Work
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Carnot’s Limit"
          theme="rose"
          description={
            <p>
              Pick a cycle and see how much of its box it fills, or draw a loop of your own in the temperature–entropy
              plane. Then open the second tab and claim an engine better than Carnot’s.
            </p>
          }
        />
        <CarnotsLimit />
        <DeepDive title="Reversibility, Temperature and Entropy" accentColor="rose">
          <p>
            A process is <em>reversible</em> if it can be run backwards leaving no trace anywhere. A Carnot cycle is
            made entirely of such steps, so it can be run as a refrigerator with the same heats and the same work, the
            other way. Couple a better engine to it and heat climbs from cold to hot with no other effect, which Rudolf
            Clausius took as the thing that never happens. So no engine is better than a reversible one, and any two
            reversible engines between the same reservoirs must be equally good, whether they use steam, air or anything
            else.
          </p>
          <p>
            Kelvin saw in 1848 that this offers a thermometer that depends on no particular substance. If the efficiency
            of a reversible engine depends only on the two temperatures, then temperature can be <em>defined</em> by it;
            the form used now, settled in 1854, sets T<sub>c</sub>/T<sub>h</sub> equal to Q<sub>c</sub>/Q<sub>h</sub>.
            It agrees with the temperature of an ideal gas, and it has a natural zero.
          </p>
          <p className={FORMULA}>
            Q<sub>h</sub>/T<sub>h</sub> = Q<sub>c</sub>/T<sub>c</sub> &nbsp;&nbsp;⇒&nbsp;&nbsp; η = 1 − T<sub>c</sub>/T
            <sub>h</sub>
          </p>
          <p>
            Read the first equation as a conservation law: heat is not conserved in an engine, but heat divided by
            temperature, added up round a reversible loop, comes back to where it began. So there is a quantity
            belonging to the state of the gas that changes by Q/T. In 1865 Clausius named it <em>entropy</em>. In the
            temperature–entropy plane heat is area, the work is the area inside, and any loop has an efficiency 1 −
            T̄<sub>c</sub>/T̄<sub>h</sub>, where the bars mark the entropy-weighted average temperatures at which heat
            enters and leaves. Those averages lie inside the extremes, and that is Carnot’s limit in one line. What
            entropy counts is the business of{' '}
            <Link href="/thermodynamics/counting-arrangements" className={LINK}>
              Counting Arrangements
            </Link>{' '}
            and{' '}
            <Link href="/thermodynamics/the-second-law" className={LINK}>
              Temperature and the Second Law
            </Link>
            .
          </p>
          <p>
            The price of reversibility is time. Heat flows only across a gap of temperature, and any gap is
            irreversible, so a perfect engine is infinitely slow and has no power. Frank Curzon and Boye Ahlborn asked
            in 1975 for the efficiency at greatest power, taking heat to flow in proportion to the gap and everything
            else to be reversible, and found
          </p>
          <p className={FORMULA}>
            η = 1 − √(T<sub>c</sub>/T<sub>h</sub>)
          </p>
          <p>
            The same formula had been published in the 1950s in studies of nuclear power stations. It is not a law:
            another rule for the flow of heat, or other losses, gives another answer. But it is often a better guess
            than Carnot’s. Curzon and Ahlborn’s example was the West Thurrock coal station, working between 565 °C and
            25 °C: Carnot’s limit is 64%, their formula gives 40%, and the station achieved 36%.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Backwards, and Real"
          theme="rose"
          description={
            <p>
              Run the loop the other way to heat a house, and leave a fridge door open. Then drag an engine’s working
              temperatures to find its greatest power, change the squeeze in a four-stroke engine, and follow the work
              that goes missing.
            </p>
          }
        />
        <BackwardsAndReal />
        <DeepDive title="Lost Work, and Engines That Are Not Heat Engines" accentColor="rose">
          <p>
            Go round the loop anticlockwise and every arrow turns: heat is taken in from the cold side and given out, with
            the work added, at the hot side. For a reversible machine,
          </p>
          <p className={FORMULA}>
            Q<sub>c</sub>/W = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>), &nbsp;&nbsp; Q<sub>h</sub>/W ={' '}
            T<sub>h</sub>/(T<sub>h</sub> − T<sub>c</sub>)
          </p>
          <p>
            The second is always the first plus one, since the work ends up as heat too. Both are usually greater than
            one, with no contradiction: the work moves heat, it does not become all of it. A refrigerator does not break
            the second law either. It cools its inside, but it passes more entropy to the kitchen than it takes from the
            food.
          </p>
          <p>
            Where does a real engine lose its work? Every irreversible step makes entropy, and all the entropy has to be
            carried away with heat at the cold temperature. Heat that must be thrown out cannot become work, so
          </p>
          <p className={FORMULA}>
            lost work = T<sub>c</sub> × (entropy generated)
          </p>
          <p>
            This is the Gouy–Stodola theorem, after Louis Georges Gouy and Aurel Stodola, who worked on it around the
            end of the nineteenth century. It puts friction, throttling, leaks and gaps of temperature on one list in
            joules, which is how engineers decide what to mend first.
          </p>
          <p>
            Robert Stirling patented an engine in 1816 whose <em>regenerator</em>, a mass of metal that stores the heat
            given up in cooling and hands it back, makes its ideal efficiency Carnot’s. Eight years before Carnot, the key to
            an ideal engine was already on paper. Rudolf Diesel set out in the 1890s to build something like Carnot’s
            cycle; what emerged burns its fuel at nearly constant pressure, and gains by its high compression.
            Thermoelectric strips, which turn heat into electricity with no moving parts, obey the same limit. Not
            everything that does work is a heat engine between two reservoirs, though. A muscle works at one temperature
            and draws on chemical energy, which is governed by free energy. A solar cell is driven by light. Both obey the
            second law, with a different sum to do. See also:{' '}
            <Link href="/thermodynamics/free-energy" className={LINK}>
              Free Energy
            </Link>
            ,{' '}
            <Link href="/thermodynamics/maxwells-demon" className={LINK}>
              Maxwell’s Demon
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>
            An engine takes in heat while hot and gives out some while cold; the work is the difference, and with one
            temperature there is none to be had.
          </li>
          <li>
            No engine between T<sub>h</sub> and T<sub>c</sub> beats 1 − T<sub>c</sub>/T<sub>h</sub>, because a better one
            could push heat uphill for nothing.
          </li>
          <li>
            Run backwards, the same loop is a refrigerator or a heat pump, and moves several joules of heat for each
            joule of work.
          </li>
          <li>
            The limit is reached only infinitely slowly; every real step makes entropy, and T<sub>c</sub> times that
            entropy is the work lost.
          </li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
