import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MicrostatesAndMacrostates } from '@/components/Thermo/Arrangements/MicrostatesAndMacrostates';
import { SharingEnergy } from '@/components/Thermo/Arrangements/SharingEnergy';
import { TheLikelyBecomesTheCertain } from '@/components/Thermo/Arrangements/TheLikelyBecomesTheCertain';

export const metadata: Metadata = {
  title: 'Counting Arrangements | Thermodynamics | MathAtlas',
  description:
    'Why does heat spread out? Because there are more ways for it to be spread. Share energy between two blocks, count every arrangement, and watch the likely become the certain.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function CountingArrangementsPage() {
  return (
    <ThermoPageLayout slug="counting-arrangements">
      <PageHeader title="Counting Arrangements" theme="rose">
        <p>
          There is no law forcing the air in a room to spread out. Every particular arrangement of its molecules is as likely as every
          other; it is only that almost all the arrangements look spread out.
        </p>
        <p>Counting is the whole explanation, of this and of why heat flows from hot to cold.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Microstates and Macrostates"
          theme="rose"
          description={
            <p>
              Every possible arrangement of the discs is a tile: watch the gas wander over them, tap one to follow it, and add discs. The other
              tabs go on to numbers too large to draw, and to a hand of cards.
            </p>
          }
        />
        <MicrostatesAndMacrostates />
        <DeepDive title="One Assumption, and Boltzmann’s Tomb" accentColor="rose">
          <p>
            A complete description of where everything is and how it moves is a <em>microstate</em>. What we trouble to measure, such as how many are on the
            left, is a <em>macrostate</em>, and it covers many microstates. Their number is its <em>multiplicity</em>, written Ω. For N particles
            in two halves, with n on the left,
          </p>
          <p className={FORMULA}>Ω(n) = N! / (n! (N − n)!)</p>
          <p>
            which is a row of Pascal’s triangle, and the whole row adds up to 2<sup>N</sup>. Statistical mechanics makes one assumption: <em>an isolated system left to itself
            is equally likely to be found in any of the microstates open to it</em>. This is the postulate of equal a priori probabilities. It has been
            proved for very few systems; it is adopted because everything that follows from it agrees with experiment. The demo’s gas was not told about it, and obeys it
            within the scatter.
          </p>
          <p>
            On Boltzmann’s grave in Vienna is carved S = k log W. W, our Ω, stands for <em>Wahrscheinlichkeit</em>, probability, and log means the natural logarithm. Boltzmann
            tied entropy to the number of arrangements in 1877; the formula in this form, with the constant k, is Max Planck’s, from 1900–1901. Why a logarithm? Put two separate systems
            side by side, and every arrangement of one goes with every arrangement of the other, so Ω multiplies; a quantity that is to add, as volume and energy do, must
            be its logarithm.
          </p>
          <p>
            Some choices are ours. Are the halves the right cells, or should there be eight, or a thousand? Should speeds be counted as well? A finer description has more
            microstates and gives a different Ω. But the conclusion hardly depends on it: for any reasonable coarse description of 10<sup>22</sup> particles, one
            macrostate and its near neighbours hold practically everything. See also:{' '}
            <Link href="/probability/distributions" className={LINK}>
              Probability Distributions
            </Link>
            ,{' '}
            <Link href="/classical-mechanics/phase-space" className={LINK}>
              Phase Space
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sharing Energy"
          theme="rose"
          description={
            <p>
              Let quanta hop at random between two blocks, and drag the split on the chart to send the energy back where it was. Then set a big cold block beside a small hot one,
              and look at the factor per quantum.
            </p>
          }
        />
        <SharingEnergy />
        <DeepDive title="Stars, Bars and the Flow of Heat" accentColor="rose">
          <p>
            In 1907 Einstein modelled a solid as a collection of oscillators, each holding a whole number of equal quanta. Write an arrangement as a row of q stars, the quanta, with N − 1 bars
            separating one oscillator from the next. There are q + N − 1 symbols in the row, and an arrangement is a choice of which of them are stars:
          </p>
          <p className={FORMULA}>Ω(N, q) = (q + N − 1)! / (q! (N − 1)!)</p>
          <p>
            Two blocks hold q<sub>A</sub> and q<sub>B</sub> = q − q<sub>A</sub> quanta in Ω<sub>A</sub>Ω<sub>B</sub> ways. Add this up over every split and you
            recover Ω for the two blocks taken as one, which is Vandermonde’s identity. One more quantum multiplies a block’s count by
          </p>
          <p className={FORMULA}>Ω(N, q + 1) / Ω(N, q) = (q + N) / (q + 1)</p>
          <p>
            That is large when there are few quanta for each oscillator and falls towards 1 when there are many: energy is worth most, in arrangements, to the block that has
            least of it per oscillator. Only that matters, not the size of the block or its total energy. A quantum that moves from one to the other raises the total count if the receiver’s
            factor beats the giver’s. Where the factors are equal, the product is at its greatest. A quantity that decides which way heat flows, and is equal in two bodies when it stops, is what
            we have been calling temperature. See also:{' '}
            <Link href="/thermodynamics/the-second-law" className={LINK}>
              Temperature and the Second Law
            </Link>
            .
          </p>
          <p>
            When there are many quanta to each oscillator, Ω ≈ (eq/N)<sup>N</sup>, so ln Ω ≈ N ln(q/N) + N, and the factor is about 1 + N/q. The hopping rule matters too. It picks an
            <em> oscillator</em> to give, not a quantum: then a hop and its reverse have the same chance, and a walk with that symmetry visits all its states alike. Had it
            picked a quantum, crowded oscillators would give more often, and arrangements would no longer be equally likely. See also:{' '}
            <Link href="/probability/markov-chains" className={LINK}>
              Markov Chains
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Likely Becomes the Certain"
          theme="rose"
          description={
            <p>
              Drag the ruler away from an even split and change N, from ten particles to the air in a room. Then shuffle cards, dye or coins, and meet two reasons
              to distrust the word “disorder”.
            </p>
          }
        />
        <TheLikelyBecomesTheCertain />
        <DeepDive title="How Unlikely, and Where It Shows" accentColor="rose">
          <p>
            The number on the left is a sum of N independent choices, so its mean grows as N and its spread as √N: here N/2 and √N/2. The relative width is therefore 1/√N. Further out, the
            odds of a fraction ½(1 + δ) fall off as
          </p>
          <p className={FORMULA}>
            e<sup>−N I(δ)</sup>, &nbsp; I(δ) = ½[(1 + δ) ln(1 + δ) + (1 − δ) ln(1 − δ)] ≈ ½δ<sup>2</sup>
          </p>
          <p>
            The rate I is the entropy that one particle lacks when the split is uneven, in units of k: an improbable state is one of lower entropy, and its odds are e<sup>ΔS/k</sup>, where
            ΔS is the (negative) difference. This is the simplest case of the theory of large deviations. See also:{' '}
            <Link href="/probability/central-limit" className={LINK}>
              The Central Limit Theorem
            </Link>
            ,{' '}
            <Link href="/information-theory/aep" className={LINK}>
              The Asymptotic Equipartition Property
            </Link>
            .
          </p>
          <p>
            Fluctuations of 1/√N can be seen where N is small or the instrument is keen. A speck of dust a thousandth of a millimetre across is struck unevenly enough to jiggle: Brownian motion. Within a cube the size of a wavelength of light
            the air’s density varies by about one part in two thousand, enough to scatter sunlight, blue more than red, and colour the sky. The electrons in any resistor make a faint random voltage, Johnson noise, which every sensitive receiver must live
            with. Outside such cases thermodynamics is, for practical purposes, exact.
          </p>
          <p>
            Entropy is often called disorder. The word serves when a deck is shuffled or dye spreads, and misleads elsewhere. Computer experiments by Alder and Wainwright in 1957 showed hard spheres, which neither attract nor
            store energy, freezing into a crystal when packed closely enough: lined up, each has more room to rattle, and there are more arrangements in all. Big particles in a crowd of small ones clump for the reason
            in the demo, worked out by Asakura and Oosawa in 1954. Oil and water separate in part because water molecules near oil have
            fewer arrangements open to them. In each case the neater picture has the larger count, and it is the count that grows.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Every arrangement is equally likely; what we notice covers many arrangements or few, and the many win.</li>
          <li>Heat flows to the block that gains the larger factor of arrangements from a quantum, whichever block has more energy.</li>
          <li>The relative width of the peak is 1/√N, so for everyday amounts of matter the likely is as good as certain.</li>
          <li>Entropy counts the arrangements a description allows; it is not how untidy one of them looks.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
