import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CountersDemo } from '@/components/HowComputersWork/SequentialCircuits/CountersDemo';
import { TrafficLightDemo } from '@/components/HowComputersWork/SequentialCircuits/TrafficLightDemo';
import { ShiftRegisterDemo } from '@/components/HowComputersWork/SequentialCircuits/ShiftRegisterDemo';

export const metadata: Metadata = {
  title: 'Sequential Circuits | How Computers Work | MathAtlas',
  description:
    'Counters that ripple and counters that don’t, a traffic-light controller built as a hardware state machine, and shift registers that turn parallel bits into a stream.',
};

const LINK = 'text-module hover:underline';

export default function SequentialCircuitsPage() {
  return (
    <HowComputersWorkPageLayout slug="sequential-circuits">
      <PageHeader title="Sequential Circuits" theme="purple">
        <p>
          A sequential circuit is flip-flops plus logic. The flip-flops hold the present state; the logic works out, from the state and the inputs, what the next state should be;
          and at each clock edge the flip-flops take it (see{' '}
          <Link href="/how-computers-work/memory-from-feedback" className={LINK}>
            Memory from Feedback
          </Link>
          ). With that one pattern you can count, control a junction’s lights, or move bits along a wire one at a time. A processor is the same pattern on a larger scale.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Counting"
          theme="purple"
          description={
            <p>
              Two 4-bit counters, every gate and flip-flop simulated with its delay. In the ripple counter each flip-flop is clocked by the bit below it; in the synchronous one
              they all share the clock. Choose a clock edge and look at what the outputs show just after it.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <CountersDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The ripple counter is cheap: each bit is one flip-flop whose input is its own output inverted, so it toggles on every clock it gets, and bit i gets a clock each time bit
          i − 1 falls from 1 to 0, which is exactly when binary counting carries. But the carry travels one flip-flop at a time, so an n-bit ripple counter takes n flip-flop
          delays to settle and shows wrong counts on the way. The synchronous counter spends an AND chain to decide in advance which bits will toggle, the same carry logic as
          a ripple-carry adder adding 1, and then every bit changes on the same edge.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A State Machine in Hardware"
          theme="purple"
          description={
            <p>
              A main road and a side road. The main road keeps its green until a car waits on the side road; then the lights step through yellow, side green and side yellow and
              come back. Two flip-flops hold the state. Tick the clock, put a car on the side road, and follow the highlighted row of the table.
            </p>
          }
        />
        <ClientOnly minHeight={900}>
          <TrafficLightDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="state machines as circuits"
          accent="purple"
          statement={
            <>
              Any finite state machine with at most 2<sup>k</sup> states can be built from k flip-flops sharing a clock, a combinational circuit computing the next state, and a
              combinational circuit computing the outputs.
            </>
          }
        >
          <p>
            Number the states in binary with k bits and let the flip-flops hold the number of the present state. The next state is a function of the present state’s k bits and
            the input bits, so it has a truth table, and by NAND universality (see{' '}
            <Link href="/how-computers-work/logic-gates" className={LINK}>
              Logic Gates
            </Link>
            ) some circuit computes it. Wire that circuit’s outputs to the flip-flops’ inputs:
          </p>
          <Formula>state ← next(state, input) at every rising edge,  output = out(state) or out(state, input).</Formula>
          <p>
            The outputs are a function of the state (and, for some machines, the input), so they too are a combinational circuit. Each clock edge then performs exactly one step
            of the machine.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This controller is a finite automaton of the kind studied in{' '}
          <ModuleLink href="/theory-of-computation/finite-automata">Theory of Computation’s finite automata lesson</ModuleLink>, with the car sensor as its input alphabet. Its
          lamps depend on the state alone, which makes it a Moore machine; if outputs also depend on the current input it is a Mealy machine. The state numbering here is a Gray
          code, 00, 01, 11, 10, so each step changes one flip-flop, and the next-state logic comes out as small as n1 = s0 and n0 = NOT s1 AND (s0 OR C).
        </p>
        <DeepDive title="The processor’s control as a state machine" accentColor="purple">
          <p>
            The single-cycle processor in{' '}
            <Link href="/how-computers-work/a-working-cpu" className={LINK}>
              A Working CPU
            </Link>{' '}
            needs no state machine for control: everything happens in one clock cycle, and its control unit is a table from opcode to signals. A multi-cycle processor, which
            spends several shorter cycles on each instruction, has a controller exactly like this one, stepping through fetch, decode, execute, memory and write-back states.
            Before chips held enough gates for that, many machines stored the controller’s table in a small memory, an idea called microprogramming that Maurice Wilkes proposed
            in 1951.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Shift Registers"
          theme="purple"
          description={
            <p>
              Eight flip-flops in a row, each taking its neighbour’s output at every clock edge. Send a character down a single wire one bit at a time and read it out all at once,
              or feed the last output back to the first and watch a pattern go round.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <ShiftRegisterDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Wires cost space and power, so most links between chips and machines are serial: USB, Ethernet, PCI Express and the links inside a phone send bits one after another,
          and a shift register at each end converts between the stream and the bytes the processor works with. Wired in a ring with one 1, the same register is a ring counter;
          with exclusive ors in the feedback, it becomes a linear-feedback shift register, which produces long, random-looking bit sequences used in checksums and test patterns.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A sequential circuit is flip-flops holding a state plus combinational logic computing the next state and the outputs; each clock edge takes one step.</li>
          <li>A ripple counter clocks each bit from the one below, so it is cheap but slow to settle and passes through wrong counts. A synchronous counter changes every bit on one edge.</li>
          <li>Any finite state machine can be built this way: number its states in binary, then build the next-state and output tables as gates.</li>
          <li>Shift registers move bits along one place per clock, converting between serial streams and parallel words.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/memory" className={LINK}>
            Memory
          </Link>{' '}
          for many registers addressed by number, <ModuleLink href="/theory-of-computation/finite-automata">Theory of Computation</ModuleLink> for what finite automata can and
          cannot recognise, and <ModuleLink href="/information-theory">Information Theory</ModuleLink> for sending bits reliably down a wire.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
