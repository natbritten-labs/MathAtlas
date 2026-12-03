import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AnEnginePoweredByOneBit } from '@/components/Thermo/Demon/AnEnginePoweredByOneBit';
import { RunTheDoor } from '@/components/Thermo/Demon/RunTheDoor';
import { ThePriceOfForgetting } from '@/components/Thermo/Demon/ThePriceOfForgetting';

export const metadata: Metadata = {
  title: 'Maxwell’s Demon | Thermodynamics | MathAtlas',
  description:
    'Work the door between two rooms of gas, or hand it to a demon and count the bits it writes down. Run an engine on one bit of information, then find the price of forgetting: kT ln 2 of heat for every bit erased.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function MaxwellsDemonPage() {
  return (
    <ThermoPageLayout slug="maxwells-demon">
      <PageHeader title="Maxwell’s Demon" theme="rose">
        <p>
          In 1867 James Clerk Maxwell imagined a being small enough to see molecules, working a tiny door between two rooms.
          Let the fast ones through one way and the slow ones the other, and one room heats while the other cools, with no
          work done.
        </p>
        <p>It took more than a century to find out what is wrong.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Run the Door"
          theme="rose"
          description={
            <p>
              Watch the demon part hot from cold, then spoil its eyesight or take over the door yourself. After that let a
              spring do the job, first cold and then left alone.
            </p>
          }
        />
        <RunTheDoor />
        <DeepDive title="A Very Observant and Neat-Fingered Being" accentColor="rose">
          <p>
            The demon first appears in a letter from Maxwell to Peter Guthrie Tait in December 1867, and in print in
            Maxwell’s <em>Theory of Heat</em> of 1871. Maxwell did not think of it as a machine anyone might build. The point was
            that the second law is of a different kind from Newton’s laws: it is true of molecules in crowds, handled by
            beings who cannot see them one at a time. The name is Kelvin’s, from 1874.
          </p>
          <p>
            The gas in the demo is an ideal gas to a good approximation, so the entropy of a room with N discs at temperature T in an area A is, up to a
            constant for each disc,
          </p>
          <p className={FORMULA}>S = N k ln(A T/N)</p>
          <p>
            (in three dimensions, N k ln(V T<sup>3/2</sup>/N)). It goes down while the demon works, whether by parting
            temperatures or by squeezing the gas into one room. What goes up is the length of the record. A
            one-way door that opens for a share p of the arrivals gains ln((1 − p)/p) of entropy each time it opens, so on
            average p ln((1 − p)/p) per decision. That is always less than the entropy of a yes or no with probability p:
          </p>
          <p className={FORMULA}>p ln((1 − p)/p) &lt; −p ln p − (1 − p) ln(1 − p) ≤ ln 2</p>
          <p>
            Such a demon never comes near ln 2 for each bit it writes. The best it can do is about 0.28, when one arrival in five is let
            through, because most of its notebook is dull. Compress the notebook and the two come closer as the sorting goes on. When a share ε of the readings
            are wrong, each carries less, ln 2 − H(ε) at most, and the sorting stops where mistakes balance successes: at (1 −
            ε)/ε discs on the right for each on the left.
          </p>
          <p>
            Could the door work itself, with no one to look and nothing to remember? In 1912 Marian Smoluchowski considered
            valves of every sort, of which a trapdoor on a spring is the simplest. To be opened by a single molecule it must be
            very light and its spring very weak. But such a door is also kicked about by the molecules it stops, until it has the
            same average energy as they do, ½kT for its motion. Then it opens by itself, as often as it is opened.
            Computer simulations by Petros Skordos and Wojciech Zurek, in 1992, showed just that. Keep the door cold
            and it rectifies, but then it is a heat engine between two temperatures, and there is nothing to explain. No passive device at one
            temperature can do the job, for a general reason: its equilibrium is a state in which everything, door and all, is equally likely
            to go forwards and backwards.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="An Engine Powered by One Bit"
          theme="rose"
          description={
            <p>
              Reduce the gas to one particle and the demon to one question. Run the cycle, hurry it, try guessing instead of
              looking, and then find out what a doubtful bit is worth.
            </p>
          }
        />
        <AnEnginePoweredByOneBit />
        <DeepDive title="Information as Fuel" accentColor="rose">
          <p>
            Leo Szilard’s paper of 1929 boiled the demon down to one molecule. Drop a partition in the middle; find out which
            side the molecule is on; let it push the partition away, as a piston, while the walls keep it at temperature T. A single particle in a length
            x pushes with an average force kT/x, and the area under that curve from half the box to the whole of it is
          </p>
          <p className={FORMULA}>W = kT ln 2</p>
          <p>
            which is drawn from the one bath as heat. Szilard concluded that the second law could be saved only if finding out,
            or remembering, has a price in entropy, and that one binary decision must cost at least k ln 2.
          </p>
          <p>
            If the reading is wrong with probability ε, the average work from stopping the piston at a share x of the box
            is kT[(1 − ε) ln 2x + ε ln 2(1 − x)]. Its peak is at x = 1 − ε, where it equals kT[ln 2 − H(ε)]. The bracket is
            the <em>mutual information</em> I between the reading and the truth (see also{' '}
            <Link href="/information-theory/mutual-information" className={LINK}>
              Mutual Information
            </Link>
            ). Takahiro Sagawa and Masahito Ueda showed in 2008 and 2010 that this is general. However the system is measured and
            whatever is then done to it, the work that can be got from one heat bath beyond the loss of free energy is bounded by
          </p>
          <p className={FORMULA}>⟨W⟩ ≤ kT I</p>
          <p>
            It has been done. In 2010 Shoichi Toyabe and colleagues watched a small bead on a tilted staircase of a
            potential, and put a barrier behind it each time it happened to jump up; it climbed, on information. In 2014 Jonne
            Koski and colleagues ran a Szilard engine on one electron in a tiny metal box, and measured close to kT ln 2 for each
            bit.
          </p>
          <p>
            The ratchet and pawl is another of Smoluchowski’s examples, made famous by Richard Feynman’s lectures of the early
            1960s. It looks as though it can turn only one way. But the pawl must be as warm as something, and if that is as warm as
            the vane, it lifts by itself with the probability e<sup>−ε/kT</sup>, where ε is the energy to lift it over a tooth. The vane
            manages to turn the wheel by a tooth with the very same probability. With T<sub>1</sub> ≠ T<sub>2</sub> it is a heat engine. It stalls
            when (ε + load)/T<sub>1</sub> = ε/T<sub>2</sub>, and there its efficiency, load/(ε + load), is Carnot’s 1 − T
            <sub>2</sub>/T<sub>1</sub>. Juan Parrondo and Pep Español pointed out in 1996 that a real one touches both gases at
            once and so conducts heat even when stalled, which is what the leak in the demo does. See also:{' '}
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
          title="The Price of Forgetting"
          theme="rose"
          description={
            <p>
              Drag the handle to reset two hundred random bits: barrier down, tilt, barrier up, level. Then do it slower, ask
              which logic gates need paying for, and add up the demon’s whole account.
            </p>
          }
        />
        <ThePriceOfForgetting />
        <DeepDive title="Where the Entropy Went" accentColor="rose">
          <p>
            For thirty years after Szilard the usual answer was that looking is what costs: to see a molecule you must scatter light off it. In 1961 Rolf Landauer, at IBM, asked instead what computing must
            cost, and found that only one kind of step has to: the kind that cannot be run backwards. Two states of a memory that become one cannot both be followed by the same
            motion of everything, so the difference must go somewhere, into the surroundings. Erasing one random bit at temperature T gives off, on average, at least
          </p>
          <p className={FORMULA}>Q ≥ kT ln 2</p>
          <p>
            Charles Bennett showed in 1973 that any computation can be arranged in steps that run backwards, and in 1982 that a
            measurement can be, too: it only copies a bit onto a blank. So neither looking nor thinking need cost anything. But the demon’s notebook
            is finite. To go round again it must be wiped, and that costs at least as much as the bits ever earned. Leave it unwiped and the demon has simply used up a blank tape,
            as an engine uses up fuel.
          </p>
          <p>
            Erase imperfectly, so that the bit is 1 with a probability p rather than with certainty, and the least work is kT[ln 2 − H(p)]. Go
            through the steps in a time τ and the average exceeds the least by an amount proportional to 1/τ, for τ long enough. Work varies from run to run, and some runs cost less than the bound,
            which is about averages. (The exact statement about all the runs together is Jarzynski’s; see also{' '}
            <Link href="/thermodynamics/free-energy" className={LINK}>
              Free Energy
            </Link>
            .) In 2012 Antoine Bérut and colleagues carried out this very protocol with a bead of glass two thousandths of a millimetre across, in water, held by a laser
            in two wells. As they took longer over it the average heat came down towards kT ln 2, some 3 × 10<sup>−21</sup> J.
          </p>
          <p>
            Is the matter closed? Most physicists think so, but not all philosophers of physics. John Earman and John Norton argued in 1998 and 1999 that such
            arguments face a choice. Either the demon is taken to be a physical system obeying the second law, and then nothing needs to be said about information; or it is not, and
            then a principle about information needs support of its own. The reply is that Landauer’s principle may indeed be
            the second law in other words, and that it is worth having, because it says where in the cycle the cost must fall. What the demo shows is the first horn: every part of it obeys
            the ordinary statistics of jiggling things, and the account balances. See also:{' '}
            <Link href="/information-theory/shannon-entropy" className={LINK}>
              Shannon Entropy
            </Link>
            , the same H, and{' '}
            <Link href="/thermodynamics/counting-arrangements" className={LINK}>
              Counting Arrangements
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A demon can lower the entropy of a gas, by no more than k ln 2 for each bit it writes down.</li>
          <li>A door that works itself is only a warm door: at one temperature no passive device can sort.</li>
          <li>One known bit can be turned into kT ln 2 of work; a doubtful one into kT[ln 2 − H(ε)].</li>
          <li>Looking and copying can be free, but forgetting cannot: erasing a random bit gives off kT ln 2 at least.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
