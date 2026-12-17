import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HalfFullAdderDemo } from '@/components/HowComputersWork/AddingWithGates/HalfFullAdderDemo';
import { RippleCarryDemo } from '@/components/HowComputersWork/AddingWithGates/RippleCarryDemo';
import { LookaheadDemo } from '@/components/HowComputersWork/AddingWithGates/LookaheadDemo';

export const metadata: Metadata = {
  title: 'Adding with Gates | How Computers Work | MathAtlas',
  description:
    'Half adders, full adders and the ripple-carry adder, with the carry crawling through the gates in slow motion. Then carry lookahead, and the delay measured as the adder grows: linear against logarithmic.',
};

const LINK = 'text-module hover:underline';

export default function AddingWithGatesPage() {
  return (
    <HowComputersWorkPageLayout slug="adding-with-gates">
      <PageHeader title="Adding with Gates" theme="purple">
        <p>
          Adding two numbers is the most common thing a processor does, and it is built from nothing but the gates in{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>
          . Binary addition works column by column exactly like the method taught for decimal, with one simplification: each column only ever adds 0s and 1s. The interesting part
          is time. A carry can travel the whole width of the number, and the circuit isn’t finished until it arrives.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="One Column at a Time"
          theme="purple"
          description={
            <p>
              A half adder adds two bits; a full adder adds two bits and a carry coming in from the column to its right. Tap the switches and check each row of the table against
              the gates.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <HalfFullAdderDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The two outputs of a full adder, carry and sum, are the number of its inputs that are 1, written in binary. The sum bit is 1 when that count is odd, an XOR of the three
          inputs; the carry is 1 when at least two are 1, the majority function. In 1937 (the Computer History Museum says 1936) George Stibitz, a mathematician at Bell Labs, wired two telephone relays, two
          flashlight bulbs and strips cut from a tin can on his kitchen table into a one-bit binary adder. It became known as the Model K, for kitchen, and it led to Bell Labs’
          relay calculators.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Carry Ripples"
          theme="purple"
          description={
            <p>
              Chain full adders, each passing its carry to the next, and you can add numbers of any width. Change A or B and watch the new values sweep through, one gate delay at a
              time. The timing diagram records every change of every sum bit.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <RippleCarryDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each full adder can only finish once the carry from its right has arrived, and producing its own carry takes two more gate delays, an AND and then an OR. So the carry
          crawls from the lowest bit to the highest, and an n-bit ripple-carry adder needs about 2n gate delays in the worst case: 1111 + 0001 carries through every bit. Meanwhile
          the sum bits further left have already computed an answer from the carry they had before, so they can flip to a wrong value and back. These glitches are harmless as
          long as nobody reads the sum before it settles, which is the job of the clock in{' '}
          <Link href="/how-computers-work/memory-from-feedback" className={LINK}>
            Memory from Feedback
          </Link>
          : the clock period must be longer than the slowest path through the adder.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Looking Ahead"
          theme="purple"
          description={
            <p>
              The carries can be computed without waiting for each other. Both adders below are built gate by gate at every width from 2 to 64 bits and simulated. Slide along the
              widths and switch between delay and gate count.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <LookaheadDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Every column can decide two things the moment its inputs arrive: whether it will generate a carry on its own (a and b both 1), and whether it would propagate a carry that
          came in (exactly one of them 1). The carry out of a block of columns depends only on these two facts for each column, and the facts for two neighbouring blocks combine
          into the facts for the block they make together. That combining step is associative, which is the key to doing it fast.
        </p>
        <TheoremProof
          kind="Theorem"
          name="carry lookahead"
          accent="purple"
          statement={
            <>
              The carries of an n-bit addition can all be computed with about log<sub>2</sub> n rounds of combining, so the delay of an adder can grow with log n instead of n.
            </>
          }
        >
          <p>
            For each column i let g<sub>i</sub> = a<sub>i</sub>·b<sub>i</sub> (generate) and p<sub>i</sub> = a<sub>i</sub> ⊕ b<sub>i</sub> (propagate). A block of columns has
            a pair (G, P): it generates a carry out of its own, or passes on the one coming in. A higher block (G, P) next to a lower block (G′, P′) makes
          </p>
          <Formula>(G, P) ∘ (G′, P′) = (G + P·G′, P·P′),</Formula>
          <p>
            since the pair generates a carry if the high block does, or if the high block propagates one that the low block generated. This operation is associative, so the
            combined pair for every prefix of columns can be computed by a parallel prefix: in round r, each column combines with the column 2<sup>r−1</sup> places below it. After
            ⌈log<sub>2</sub> n⌉ rounds every column knows the carry into it, and each round is two gate delays.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The lookahead adder simulated here is the Kogge–Stone form, from Peter Kogge and Harold Stone’s 1973 paper on solving recurrences in parallel by recursive doubling. It is
          among the fastest adders and also among the largest: its gate count grows like n log n and its wiring is dense. Real processors choose among many prefix adders that trade
          speed against area, such as Brent–Kung and Han–Carlson, but every 64-bit adder in a fast processor computes its carries in a logarithmic number of steps.
        </p>
        <DeepDive title="The same trick elsewhere" accentColor="purple">
          <p>
            Parallel prefix, also called a scan, works for any associative operation: running sums, running maxima, and the carries here. It is a basic tool of parallel computing,
            used on graphics processors to sort and to compact arrays, and it is the reason the depth of a circuit for adding n-bit numbers can be logarithmic. In circuit
            complexity, addition belongs to the class of problems solvable by circuits of polynomial size and logarithmic depth; see{' '}
            <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for such classes.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A half adder is an XOR for the sum and an AND for the carry. A full adder adds a carry in too: sum is the XOR of three bits, carry is their majority.</li>
          <li>A ripple-carry adder chains n full adders. The carry crawls through them, so the delay grows linearly with n, and sum bits glitch until it arrives.</li>
          <li>Generate and propagate signals combine associatively, so a parallel prefix computes every carry in about log₂ n rounds.</li>
          <li>Carry lookahead trades gates for time: its delay grows like log n but its gate count like n log n.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/the-alu" className={LINK}>
            The ALU
          </Link>{' '}
          for subtraction and the other operations built round the adder,{' '}
          <Link href="/how-computers-work/designing-circuits" className={LINK}>
            Designing Circuits
          </Link>{' '}
          for gate count and depth, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for circuit depth as a measure of parallel time.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
