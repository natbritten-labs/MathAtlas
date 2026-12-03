import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ReverseEverything } from '@/components/Thermo/ArrowOfTime/ReverseEverything';
import { UrnsAndReturns } from '@/components/Thermo/ArrowOfTime/UrnsAndReturns';
import { WhichWayIsTheFilmRunning } from '@/components/Thermo/ArrowOfTime/WhichWayIsTheFilmRunning';

export const metadata: Metadata = {
  title: 'The Arrow of Time | Thermodynamics | MathAtlas',
  description:
    'Every collision runs equally well backwards, yet eggs never unbreak. Reverse every velocity in an exactly reversible gas, count how long returns take, and ask which way a film of molecules is running.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function TheArrowOfTimePage() {
  return (
    <ThermoPageLayout slug="the-arrow-of-time">
      <PageHeader title="The Arrow of Time" theme="rose">
        <p>
          Film two billiard balls colliding, run the film backwards, and nobody can tell. Film a glass breaking, run that
          backwards, and everyone can. The laws are the same in both films.
        </p>
        <p>So where does the arrow come from?</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Reverse Everything"
          theme="rose"
          description={
            <p>
              Let the gas spread, then press <em>Reverse all velocities</em>. Now try it again with one disc nudged by a
              millionth of its radius, or in ordinary arithmetic, and reverse early or late.
            </p>
          }
        />
        <ReverseEverything />
        <DeepDive title="Loschmidt’s Objection, and Where the Arrow Slips In" accentColor="rose">
          <p>
            In 1872 Ludwig Boltzmann proved that a quantity now called H, worked out from the spread of molecular
            velocities, can only fall as a gas collides. Four years later Josef Loschmidt raised the obvious difficulty. Newton’s
            laws are the same in both directions of time. For every motion in which H falls there is another, with every
            velocity reversed, in which it rises. So no theorem about H can follow from the laws of motion alone.
          </p>
          <p>
            Both were right. The proof has an assumption in it, which Paul and Tatiana Ehrenfest later named
            the <em>Stosszahlansatz</em>, or molecular chaos: that two molecules about to collide are strangers, their
            velocities unrelated. Before a collision that is reasonable, since they come from different places. After one it is
            false, since they have just met. Assuming it before collisions and not after is a choice of direction, and the
            arrow enters there. The reversed gas in the demo is exactly the case in which it fails: molecules about to collide are related
            in great detail, because they have all met before. Boltzmann’s answer, in 1877, was to count. The states that lead back to the
            corner exist, but they are an unimaginably small share of all the states that look the same. A nudge moves the gas off them,
            and almost any nudge will do. The entropy drawn under the gas is <em>coarse-grained</em>: it looks only at
            how many discs are in each cell. The fine-grained entropy, which keeps track of everything, never
            changes at all (see also{' '}
            <Link href="/classical-mechanics/phase-space" className={LINK}>
              Phase Space
            </Link>
            , in Classical Mechanics, for Liouville’s theorem).
          </p>
          <p>
            Errors grow by a constant factor in each stretch of time, e<sup>λt</sup>, so the time before a nudge of size δ spoils the return
            is only
          </p>
          <p className={FORMULA}>t ≈ (1/λ) ln(radius/δ)</p>
          <p>
            That is chaos (see also{' '}
            <Link href="/classical-mechanics/chaos" className={LINK}>
              Chaos
            </Link>
            ). Ordinary computer arithmetic rounds at the sixteenth digit, which is a nudge like any other. The demo gets round it as Dominique Levesque and Loup Verlet did in
            1993: positions and steps are whole numbers, forces are rounded to whole numbers, and adding a whole number
            and subtracting it again gives back exactly what there was. The rounded forces are not quite Newton’s. But they
            depend on the positions alone, and that is all reversing needs.
          </p>
          <p>
            Something close to the demo has been done with matter. In 1950 Erwin Hahn set the magnetic moments of nuclei turning
            together, let them fall out of step until no signal was left, and gave them a pulse of radio waves that in effect turned the order of the runners
            round. The fast ones were now behind, and after an equal time all came level and a signal reappeared: a <em>spin
            echo</em>. The order had not gone, it had only become invisible. Even so the echo weakens the longer it is
            left, because the spins also disturb one another and their surroundings, and the pulse does not reverse that. Echoes of this kind are used every day
            in magnetic resonance imaging.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Urns and Returns"
          theme="rose"
          description={
            <p>
              Run ten balls fast and count how often they all come back; then slide N up and watch the wait. In the second tab
              compare what happens before and after a rare fluctuation, and in the third turn a ring that has forgotten nothing.
            </p>
          }
        />
        <UrnsAndReturns />
        <DeepDive title="Recurrence, and Why Nobody Sees It" accentColor="rose">
          <p>
            Henri Poincaré proved in 1890 that a mechanical system confined to a finite region with a fixed energy will, from almost
            every starting state, come back as close as you like to where it began, and do so again and again. In 1896 Ernst Zermelo turned this against
            Boltzmann: if everything returns, entropy cannot rise for ever. Boltzmann agreed that it would not, and pointed
            to the waiting time. The Ehrenfests invented their urns, in 1907, to let the argument be settled by
            counting.
          </p>
          <p>
            Each urn arrangement is a string of N choices, and each tick flips one. All 2<sup>N</sup> strings are equally
            visited in the long run, so the chance of n balls in the first urn is binomial, and the average wait between
            visits to any set of states is one over its share of the time:
          </p>
          <p className={FORMULA}>
            π<sub>n</sub> = N!/(n! (N − n)!) ÷ 2<sup>N</sup>, &nbsp;&nbsp; mean time between visits to n = 1/π<sub>n</sub>
          </p>
          <p>
            (The second statement holds for any settled chain of this kind; Kac proved a general form in 1947.) For all the balls in one named urn it is 2<sup>N</sup> ticks.
            At N = 10 that is 1024. A cubic centimetre of air at 0 °C and one atmosphere, about a thimbleful, holds N = 2.7 × 10<sup>19</sup> molecules, and 2
            <sup>N</sup> is about 10 to the power 8 × 10<sup>18</sup>. The unit hardly matters: ticks, seconds or ages of the
            universe change the exponent by less than forty. Meanwhile the approach to even is quick: the average excess
            shrinks by the factor 1 − 2/N each tick.
          </p>
          <p>
            The urns also satisfy <em>detailed balance</em>: in the long run the step from n to n + 1 is made just as often as the step back,
            π<sub>n</sub>(N − n)/N = π<sub>n+1</sub>(n + 1)/N. Such a chain is reversible: any stretch of history and the same
            stretch reversed are equally likely, which is why the averaged fluctuation is symmetrical. A high count is nearly always near the top of its excursion, so it was lower
            before and will be lower after. See also:{' '}
            <Link href="/probability" className={LINK}>
              Probability
            </Link>
            .
          </p>
          <p>
            Mark Kac’s ring (1956) makes the same point with no chance in it. The guess that a share μ of white and black balls alike meet marks at each
            tick gives an excess of (1 − 2μ)<sup>t</sup>. It is Boltzmann’s assumption in miniature. Averaged over every placing of the
            marks, the guess is exactly right up to t = N, because until then each ball has met t different edges. After that
            the edges repeat, pairs of crossings cancel, and the average is (1 − 2μ)<sup>2N − t</sup> until everything is back
            at 2N. For a large ring with μ fixed, the guess is excellent for any time short compared with N. That is how an
            irreversible law can be a good description of a reversible world.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Which Way Is the Film Running?"
          theme="rose"
          description={
            <p>
              Watch a clip, turn it round, and change the number of discs: when does the direction become plain? Then
              follow the low entropy of an egg back to where it came from.
            </p>
          }
        />
        <WhichWayIsTheFilmRunning />
        <DeepDive title="The Past Hypothesis, and What It Leaves Open" accentColor="rose">
          <p>
            Describe a gas by where its discs are, in coarse cells, and not by how they move. Say that a film begins in coarse state A and ends in B, and that A has W
            <sub>A</sub> arrangements and B has W<sub>B</sub>. Reversing velocities pairs every motion from A to B with one
            from B to A, and Liouville’s theorem says that motion never squeezes a set of states, so the two sets are the same size:
          </p>
          <p className={FORMULA}>
            W<sub>A</sub> P(A → B) = W<sub>B</sub> P(B → A) &nbsp;&nbsp;⇒&nbsp;&nbsp; P(A → B)/P(B → A) = W<sub>B</sub>/W
            <sub>A</sub> = e<sup>ΔS/k</sup>
          </p>
          <p>
            If somebody prepared one end of the film, and all arrangements of that end were equally likely, this ratio is the odds on
            which end it was (in the demo k = 1). If nobody prepared either end, the film is as likely as its reverse. So the arrow is not in the gas: it is in
            what is known about how the gas began. Counting, on its own, says that a lopsided state should have come
            from an evener one just as surely as it will go to one. Everybody’s memory says otherwise. The only known cure is to add a fact about the past.
          </p>
          <p>
            That fact can be pushed back, from egg to hen to sunlight to a smooth early universe, and not removed. David Albert called it the <em>past
            hypothesis</em> in <em>Time and Chance</em> (2000): the universe began in a state of very low entropy. Why it did is unsolved.
            Boltzmann had a suggestion in 1895, credited there to an assistant, Dr Schuetz: the universe as a whole is in equilibrium, and we live in a vast and rare fluctuation,
            because only there could anybody live. The trouble is that smaller fluctuations are overwhelmingly commoner. A single brain, complete with
            false memories, is far cheaper than a galaxy, so if the suggestion were right you should expect to be one of those, and to see
            no orderly world beyond what you need. This is now called the Boltzmann brain objection, and proposals about the early universe are still
            tested against it.
          </p>
          <p>
            Gravity changes what counts as special. Particles that attract lose energy by falling together, and get hotter as
            they do, so a smooth cloud is far from equilibrium. The limit is a black hole, whose entropy is a quarter of
            its area in Planck units: about 10<sup>77</sup> k for one the mass of the Sun, against very roughly 10<sup>58</sup> k for the
            Sun itself. How to count the arrangements of a gravitational field in general is not known. See also:{' '}
            <Link href="/loop-quantum-gravity/black-hole-entropy" className={LINK}>
              Black Hole Entropy
            </Link>
            , in Loop Quantum Gravity.
          </p>
          <p>
            Are the laws themselves quite symmetrical? Not perfectly. Some processes governed by the weak nuclear force
            run at slightly different rates from their time-reverses; indirect evidence came with the discovery of CP violation in
            1964, and direct evidence in the 1990s. But reversing time together with exchanging matter for antimatter and
            left for right is still a symmetry, as far as anyone can tell, and these effects are far too small and special to
            have anything to do with eggs. See also:{' '}
            <Link href="/thermodynamics/counting-arrangements" className={LINK}>
              Counting Arrangements
            </Link>
            ,{' '}
            <Link href="/thermodynamics/the-second-law" className={LINK}>
              Temperature and the Second Law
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
          <li>The laws that move molecules run equally well backwards: reverse every velocity exactly and a gas gathers itself up again.</li>
          <li>Almost any nudge, however small, spoils the return, because the motions that unmix are a vanishing share of all motions.</li>
          <li>
            Returns are certain, but the wait grows like 2<sup>N</sup>; with ten balls you see it often, with a thimbleful of air never.
          </li>
          <li>
            A gas left alone has no arrow. The arrow comes from a special beginning, and why the universe had one is an open
            problem.
          </li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
