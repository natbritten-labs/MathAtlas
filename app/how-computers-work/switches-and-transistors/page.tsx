import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelaySwitchesDemo } from '@/components/HowComputersWork/SwitchesAndTransistors/RelaySwitchesDemo';
import { CmosGatesDemo } from '@/components/HowComputersWork/SwitchesAndTransistors/CmosGatesDemo';
import { CompoundGateDemo } from '@/components/HowComputersWork/SwitchesAndTransistors/CompoundGateDemo';

export const metadata: Metadata = {
  title: 'Switches and Transistors | How Computers Work | MathAtlas',
  description:
    'Switches in series compute AND and in parallel OR, as Shannon showed in 1937. Build NOT, NAND and NOR from CMOS transistors, see why NAND takes four and AND six, and turn any expression into a single transistor network.',
};

const LINK = 'text-module hover:underline';

export default function SwitchesAndTransistorsPage() {
  return (
    <HowComputersWorkPageLayout slug="switches-and-transistors">
      <PageHeader title="Switches and Transistors" theme="purple">
        <p>
          A computer is built from switches that are opened and closed by electricity. In the 1930s and 1940s they were relays, electromagnets pulling metal contacts together;
          today they are transistors, billions of them, each a few tens of nanometres across. The trick is the same either way: a switch controlled by one signal decides whether
          another signal gets through. Wire switches together and they compute.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Switches Compute"
          theme="purple"
          description={
            <p>
              A battery, some switches and a lamp. Choose a wiring, flip the switches, and follow the yellow path the current takes. The table lists the lamp for every setting of
              the switches.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <RelaySwitchesDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In 1937 Claude Shannon, a 21-year-old graduate student at MIT, wrote a master’s thesis called “A Symbolic Analysis of Relay and Switching Circuits”, published the next
          year in the Transactions of the American Institute of Electrical Engineers. He noticed that the algebra George Boole had published in 1854 for reasoning about true and
          false describes networks of relay contacts exactly: contacts in series behave like AND, contacts in parallel like OR, and a contact that opens when its relay is energised
          like NOT. Designing a switching circuit became a matter of writing and simplifying a formula, the subject of{' '}
          <Link href="/how-computers-work/designing-circuits" className={LINK}>
            Designing Circuits
          </Link>
          .
        </p>
        <TheoremProof
          kind="Rule"
          name="Shannon, 1937"
          accent="purple"
          statement={<>A network of switches built by series and parallel connection conducts exactly when its formula is 1, where series is AND and parallel is OR.</>}
        >
          <p>
            By induction on how the network is built. A single switch conducts when its control is 1 (or 0, for a contact that opens when energised): its formula is the variable
            (or its negation). Two networks in series conduct when current can pass through the first and then the second, so both must conduct: AND. Two in parallel conduct when
            current can pass through either: OR. Every series–parallel network is built from single switches by these two steps.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Gates from Transistors"
          theme="purple"
          description={
            <p>
              Modern chips use CMOS: two kinds of transistor that switch on opposite inputs. Choose a gate and flip its inputs. The yellow path connects the output to the supply (a 1)
              and the blue path connects it to ground (a 0).
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <CmosGatesDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A transistor is a switch with no moving parts. In a MOSFET, the kind in every processor, a voltage on the gate electrode lets current flow along a channel underneath it.
          An n-type transistor conducts when its gate is high (1); a p-type transistor conducts when its gate is low (0), shown with a bubble. Complementary MOS, or CMOS, puts the
          two together: p-type transistors between the supply and the output pull it up to 1, n-type transistors between the output and ground pull it down to 0, and they are wired
          so that exactly one network conducts for every input. Frank Wanlass and Chih-Tang Sah of Fairchild Semiconductor presented the idea in 1963. Its great virtue is that
          once the output has settled, no path runs from the supply to ground, so a CMOS gate uses almost no power except when it switches.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Because an input of 1 can only turn on an n-type transistor, which pulls toward 0, every single CMOS stage inverts. NOT, NAND and NOR come naturally, with two, four and
          four transistors. AND and OR need an inverter after them and cost six. That is why NAND, which can build every other gate (see{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>
          ), is the chip designer’s favourite. Try “Break the pull-up” on NAND and NOR to see what happens when the two networks aren’t duals.
        </p>
        <DeepDive title="From relays to transistors" accentColor="purple">
          <p>
            Relays switch in milliseconds and wear out. Vacuum tubes, used in ENIAC, switch thousands of times faster but burn out and run hot. John Bardeen and Walter Brattain
            built the first transistor, a point-contact device, at Bell Labs in December 1947, and William Shockley followed with the junction transistor; the three shared the 1956
            Nobel Prize in Physics. The metal–oxide–semiconductor field-effect transistor, the MOSFET used here, was made at Bell Labs by Mohamed Atalla and Dawon Kahng in 1959.
            Its simple flat structure is what let millions, then billions, be printed side by side on one chip (see{' '}
            <Link href="/how-computers-work/moores-law-and-beyond" className={LINK}>
              Moore’s Law and Beyond
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="One Network for a Whole Formula"
          theme="purple"
          description={
            <p>
              Type a formula. Its pull-down network is read straight off it, AND in series and OR in parallel, and its pull-up is the dual. The result is one CMOS stage computing
              NOT of the formula.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <CompoundGateDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Shannon’s rule works in reverse: any formula built from AND and OR can be wired as one network. A compound gate like NOT (A·B + C), called an AND-OR-INVERT gate, takes six
          transistors, where an AND gate, an OR gate and an inverter would take fourteen. Chip libraries include many such cells. The limit is speed: every transistor in series adds
          resistance, so a network five deep charges its output slowly, and designers split long chains into several stages instead.
        </p>
        <DeepDive title="Why the pull-up is the dual" accentColor="purple">
          <p>
            Write f for the formula of the pull-down network. It connects the output to ground exactly when f = 1. The pull-up must therefore connect the output to the supply exactly
            when f = 0, that is, conduct when NOT f is 1. Push the NOT inward with De Morgan’s laws: NOT (x AND y) = (NOT x) OR (NOT y), and NOT (x OR y) = (NOT x) AND (NOT y). So
            series becomes parallel, parallel becomes series, and each variable is replaced by its negation, which is exactly what a p-type transistor responds to. The dual network
            computes NOT f with the same input wires. <ModuleLink href="/logic">Logic</ModuleLink> covers De Morgan’s laws and normal forms in full.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Switches in series compute AND and switches in parallel compute OR, a correspondence Claude Shannon set out in his 1937 MIT master’s thesis.</li>
          <li>
            A CMOS gate has a pull-up of p-type transistors and a pull-down of n-type transistors, wired as duals so that exactly one conducts. Otherwise the output floats or the
            supply shorts to ground.
          </li>
          <li>Every CMOS stage inverts. NOT takes two transistors, NAND and NOR four, and AND and OR six, because they need an extra inverter.</li>
          <li>Any AND–OR formula becomes a single network with two transistors for each appearance of a variable, limited in practice by how many transistors sit in series.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>{' '}
          for building circuits from gates, <ModuleLink href="/logic">Logic</ModuleLink> for Boolean algebra and De Morgan’s laws, and{' '}
          <Link href="/how-computers-work/bits-and-binary" className={LINK}>
            Bits and Binary
          </Link>{' '}
          for what the bits mean.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
