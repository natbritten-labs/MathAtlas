import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CircuitBuilderDemo } from '@/components/HowComputersWork/LogicGates/CircuitBuilderDemo';
import { NandChallengeDemo } from '@/components/HowComputersWork/LogicGates/NandChallengeDemo';
import { MuxDecoderDemo } from '@/components/HowComputersWork/LogicGates/MuxDecoderDemo';

export const metadata: Metadata = {
  title: 'Logic Gates | How Computers Work | MathAtlas',
  description:
    'Wire up logic gates by tapping and watch the truth table fill in live. Build every gate from NAND alone and count the cost, then route signals with multiplexers and decoders.',
};

const LINK = 'text-module hover:underline';

export default function LogicGatesPage() {
  return (
    <HowComputersWorkPageLayout slug="logic-gates">
      <PageHeader title="Logic Gates" theme="purple">
        <p>
          A logic gate takes one or more bits and produces a bit. AND outputs 1 when all its inputs are 1, OR when any is, NOT flips its single input, and XOR when exactly one of
          two inputs is 1. Put a bar or a small circle on the output and you get the opposite: NAND, NOR, XNOR. Each gate is a handful of transistors (see{' '}
          <Link href="/how-computers-work/switches-and-transistors" className={LINK}>
            Switches and Transistors
          </Link>
          ), and every gate takes a moment to respond. Wire gates together and you can compute any function of bits at all.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Build a Circuit"
          theme="purple"
          description={
            <p>
              Choose a tool, then tap the diagram: Place puts down a switch, gate or lamp; Wire connects a source to a gate or lamp, in that order; Flip switches toggles inputs. The
              table under the diagram does the same by keyboard. The truth table lists every combination of switches, with the current one highlighted.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CircuitBuilderDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The truth table is the whole story of a circuit without memory: two circuits with the same table are interchangeable, however different their wiring. With n switches the
          table has 2ⁿ rows, and since each row can be 0 or 1, there are 2<sup>2<sup>n</sup></sup> different functions of n bits: 16 of two bits, 256 of three.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Everything from NAND"
          theme="purple"
          description={
            <p>
              Only NAND gates are on offer here. Choose a gate to build, wire NANDs until your truth table matches the target column, and compare your count with the smallest
              construction known. Show a way loads one.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <NandChallengeDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="NAND is universal"
          accent="purple"
          statement={<>Every Boolean function of any number of inputs can be computed by a circuit made only of two-input NAND gates.</>}
        >
          <p>
            Any function can be written as an OR of ANDs of inputs and their negations: one AND for each row of its truth table that outputs 1, matching that row exactly (the sum of
            products in{' '}
            <Link href="/how-computers-work/designing-circuits" className={LINK}>
              Designing Circuits
            </Link>
            ). So it is enough to build NOT, AND and OR from NANDs:
          </p>
          <Formula>NOT a = a NAND a,  a AND b = NOT (a NAND b),  a OR b = (NOT a) NAND (NOT b).</Formula>
          <p>
            The last is De Morgan’s law: NOT (NOT a AND NOT b) = a OR b. ANDs and ORs of more than two inputs are chains of two-input ones. Replacing every gate of the sum of products
            by its NAND construction gives a NAND-only circuit with the same truth table.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          NOR is universal in the same way. Henry Sheffer showed in 1913 that a single operation, now written as the Sheffer stroke, suffices for all of propositional logic, and
          Charles Sanders Peirce had noticed it in unpublished work around 1880. Chips really are built this way: in CMOS, NAND and NOR are the cheapest gates, and an AND is a NAND
          followed by a NOT.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Choosing with Gates"
          theme="purple"
          description={
            <p>
              A multiplexer passes one of its data inputs to its output, chosen by a binary number on its select lines. A decoder lights exactly one of its outputs: the one numbered by
              its input. Flip the switches and follow the yellow wires.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <MuxDecoderDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          These two circuits do the routing inside a processor. A register file reads a register through a multiplexer whose select lines are the register number in the instruction,
          and writes through a decoder that enables exactly one register. The ALU picks its operation the same way: it computes every result at once and a multiplexer keeps the one
          the instruction asked for (see{' '}
          <Link href="/how-computers-work/the-alu" className={LINK}>
            The ALU
          </Link>
          ).
        </p>
        <DeepDive title="Why a multiplexer can compute anything" accentColor="purple">
          <p>
            Wire the data inputs of a 2ⁿ-to-1 multiplexer to constants, 0 or 1, and its select lines become the inputs of a function: the multiplexer looks up the output in the
            table you wired. A 4-to-1 multiplexer with its data inputs set to 0, 1, 1, 0 is an XOR of its two select lines. This is exactly how a field-programmable gate array (FPGA)
            works: its logic is made of small lookup tables, multiplexers whose data inputs are bits of configuration memory, so loading new bits changes the circuit.
          </p>
          <p>
            Claude Shannon’s 1949 paper “The synthesis of two-terminal switching circuits” used the same idea to show that a function of n inputs can always be split on one input:
            f = (NOT x AND f with x = 0) OR (x AND f with x = 1). Repeating the split is building the function out of multiplexers.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A gate computes a bit from bits. A circuit without loops is described completely by its truth table, which has 2ⁿ rows for n inputs.</li>
          <li>NAND alone can build every gate, and so every Boolean function: NOT, AND and OR take one, two and three NANDs, and XOR takes four.</li>
          <li>Multiplexers choose an input by number and decoders light one line by number. Together they route data inside a processor and select rows of memory.</li>
          <li>Every gate takes time to respond. The number of gates on the longest path, the depth, sets how fast a circuit can be.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/designing-circuits" className={LINK}>
            Designing Circuits
          </Link>{' '}
          for turning any truth table into a small circuit, <ModuleLink href="/logic">Logic</ModuleLink> for propositional logic and its normal forms, and{' '}
          <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for circuits as a model of computation.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
