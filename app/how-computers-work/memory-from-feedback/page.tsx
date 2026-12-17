import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SrLatchDemo } from '@/components/HowComputersWork/MemoryFromFeedback/SrLatchDemo';
import { LatchFlipFlopDemo } from '@/components/HowComputersWork/MemoryFromFeedback/LatchFlipFlopDemo';
import { AccumulatorClockDemo } from '@/components/HowComputersWork/MemoryFromFeedback/AccumulatorClockDemo';

export const metadata: Metadata = {
  title: 'Memory from Feedback | How Computers Work | MathAtlas',
  description:
    'Two cross-coupled NOR gates remember a bit. Build up to the D latch and the edge-triggered flip-flop, then run the clock too fast and watch the simulator catch the timing violation.',
};

const LINK = 'text-module hover:underline';

export default function MemoryFromFeedbackPage() {
  return (
    <HowComputersWorkPageLayout slug="memory-from-feedback">
      <PageHeader title="Memory from Feedback" theme="purple">
        <p>
          The circuits in{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>{' '}
          and{' '}
          <Link href="/how-computers-work/adding-with-gates" className={LINK}>
            Adding with Gates
          </Link>{' '}
          have no memory: their outputs depend only on their inputs right now. Feed a gate’s output back into the gates that drive it and that changes. The loop can hold
          itself in one of two states, and which one it is in records something that happened earlier. That loop is a bit of memory, and every register, cache and counter in a
          processor is built from it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Gates That Remember"
          theme="purple"
          description={
            <p>
              Each NOR gate’s output is wired into the other’s input. Press S to set the latch and R to reset it, then let go of both and see what it does. Try both at once, and
              then let go of them together.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SrLatchDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          With S and R both 0, each NOR inverts the other’s output, and two inverters in a ring agree with themselves in two ways: Q = 1, Q̄ = 0 or Q = 0, Q̄ = 1. A pulse on S
          pushes the ring into the first, a pulse on R into the second, and it stays there. The same circuit was first built from two vacuum tubes by William Eccles and Frank
          Jordan, who filed a patent on their “trigger relay” in June 1918 and described it in print in 1919. It is still called a flip-flop.
        </p>
        <DeepDive title="Metastability: the third state" accentColor="purple">
          <p>
            Releasing S and R together leaves the latch balanced between its two stable states, like a ball on the top of a hill. In the simulator, where both gates are
            perfectly matched, it rocks back and forth for ever. Real gates are analog circuits, and a real latch sits near the balance point for a while before random noise
            tips it one way; the time it takes has no upper bound, though long waits become exponentially unlikely.
          </p>
          <p>
            The same thing happens to a flip-flop whose input changes just as the clock edge arrives. Circuits that take signals from outside, such as a key press or data
            from another clock domain, pass them through two flip-flops in a row, so the first has a whole clock period to settle before anything reads it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Latches and Flip-Flops"
          theme="purple"
          description={
            <p>
              A D latch adds two AND gates so that one data input D replaces S and R, and an enable input decides when the latch listens. A flip-flop is two latches in a row.
              Both get the same D and the same clock; draw D in the slots and compare their outputs.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <LatchFlipFlopDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The D latch never sees the forbidden input, because its two AND gates turn D into S = D and R = NOT D. But it is transparent: while the clock is high, every change of
          D runs straight through to Q. In a circuit where the output of a latch feeds logic that feeds the same latch, a change could race round the loop several times in one
          clock pulse. The flip-flop fixes this. Its first latch, the master, is open while the clock is low; its second, the slave, is open while the clock is high. At no
          moment are both open, so the output changes only once per cycle, to the value D had at the instant the clock rose: the rising edge.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A register is a row of flip-flops sharing one clock, one per bit, with a multiplexer in front of each so that a load signal chooses between the new value and the old
          one. The 32 registers of the processor in{' '}
          <Link href="/how-computers-work/a-working-cpu" className={LINK}>
            A Working CPU
          </Link>{' '}
          are 32 of these, each 32 bits wide.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Fast Can the Clock Go?"
          theme="purple"
          description={
            <p>
              A register feeds an 8-bit ripple-carry adder whose sum goes back into the register, so each rising edge adds K. Every gate of the adder is simulated with its delay.
              Slide the clock period down until something breaks, then switch off the setup check.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <AccumulatorClockDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="the minimum clock period"
          accent="purple"
          statement={
            <>
              A synchronous circuit works only if, for every path from a flip-flop through combinational logic to a flip-flop, the clock period is at least the clock-to-Q delay
              plus the path’s delay plus the setup time.
            </>
          }
        >
          <Formula>T ≥ t(clock to Q) + t(logic, slowest path) + t(setup)</Formula>
          <p>
            At a rising edge the first flip-flop takes t(clock to Q) to show its new value. The logic then takes up to t(logic) for that change to reach the second flip-flop’s
            input, and that input must be steady for t(setup) before the next edge for the flip-flop to capture it reliably. All three must fit between two edges. The slowest
            path, the critical path, sets the clock speed for the whole chip, which is why the carry chain of an adder matters so much.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The adder’s delay depends on the numbers: adding 1 to 0111 1111 sends a carry through all eight bits, while adding 1 to 0000 0000 does not. The clock must allow for
          the slowest case even if it is rare, because the chip cannot know in advance which numbers are coming. A faster adder, such as the carry-lookahead adder in{' '}
          <Link href="/how-computers-work/adding-with-gates" className={LINK}>
            Adding with Gates
          </Link>
          , shortens the critical path and lets the clock run faster. With a gate delay of around ten picoseconds, a path 20 gates deep allows a clock of a few gigahertz; this is
          an order of magnitude, not a measurement of any particular chip.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Two NOR gates fed back into each other form an SR latch, which has two stable states and so stores one bit. S = R = 1 is forbidden: releasing it can leave the latch oscillating or metastable.</li>
          <li>A D latch copies D while its enable is high and holds while it is low. A flip-flop, two latches in a row, takes D only at the clock’s rising edge.</li>
          <li>A register is a row of flip-flops on one clock. Registers and the logic between them make a synchronous circuit, which changes state once per clock cycle.</li>
          <li>The clock period must cover the clock-to-Q delay, the slowest logic path and the setup time. Clock faster and flip-flops capture half-finished values.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/sequential-circuits" className={LINK}>
            Sequential Circuits
          </Link>{' '}
          for counters and state machines built from flip-flops,{' '}
          <Link href="/how-computers-work/memory" className={LINK}>
            Memory
          </Link>{' '}
          for RAM, and <ModuleLink href="/theory-of-computation/finite-automata">Theory of Computation</ModuleLink> for machines with finitely many states.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
