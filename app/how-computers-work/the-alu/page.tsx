import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SubtractFlagsDemo } from '@/components/HowComputersWork/TheAlu/SubtractFlagsDemo';
import { ShiftAddDemo } from '@/components/HowComputersWork/TheAlu/ShiftAddDemo';
import { AluSelectorDemo } from '@/components/HowComputersWork/TheAlu/AluSelectorDemo';

export const metadata: Metadata = {
  title: 'The ALU | How Computers Work | MathAtlas',
  description:
    'Subtract by adding the two’s complement, read the zero, negative, carry and overflow flags, multiply by shifting and adding one step at a time, and choose the operation an ALU performs.',
};

const LINK = 'text-module hover:underline';

export default function TheAluPage() {
  return (
    <HowComputersWorkPageLayout slug="the-alu">
      <PageHeader title="The ALU" theme="purple">
        <p>
          The arithmetic logic unit is the part of a processor that calculates. It takes two words, A and B, and an operation code, and produces a result: their sum, their
          difference, their bitwise AND, A shifted by B places, or whether A is less than B. Most of it is the adder from{' '}
          <Link href="/how-computers-work/adding-with-gates" className={LINK}>
            Adding with Gates
          </Link>
          , reused with small changes; the rest is simple gates and a multiplexer to choose the answer.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Subtraction and the Flags"
          theme="purple"
          description={
            <p>
              Flip bits of A and B, or pick an example. The table shows exactly what the adder sees, the carry into every column, and the result. The four lamps are the status
              flags computed from it.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SubtractFlagsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In two’s complement, −B is NOT B + 1 (see{' '}
          <Link href="/how-computers-work/bits-and-binary" className={LINK}>
            Bits and Binary
          </Link>
          ), so A − B = A + NOT B + 1. The ALU subtracts by passing B through a row of XOR gates that invert it when the operation is SUB, and feeding the adder a carry in of 1. One
          adder, one control wire, two operations.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The flags describe the result. Z is set when it is zero and N when its top bit is 1. C is the carry out of the top column: for unsigned numbers it means the answer didn’t
          fit (for subtraction, on ARM and in this demo, C = 1 means no borrow). V is signed overflow, and it has a rule of its own.
        </p>
        <TheoremProof
          kind="Rule"
          name="signed overflow"
          accent="purple"
          statement={
            <>
              Adding two n-bit two’s complement numbers overflows exactly when both have the same sign and the result has the other sign. Equivalently, when the carry into the top
              column differs from the carry out of it.
            </>
          }
        >
          <p>
            If the signs differ, the true sum lies between the two numbers, so it fits. If both are non-negative, the true sum is at most 2·(2<sup>n−1</sup> − 1), and it fits
            exactly when it is below 2<sup>n−1</sup>, that is, when the top bit of the result is 0. If both are negative, the true sum is at least −2<sup>n</sup> and fits exactly
            when it is at least −2<sup>n−1</sup>, when the top bit is 1. In both cases overflow is the sign changing.
          </p>
          <p>
            For the carries, look at the top column, which adds the two sign bits s<sub>a</sub> and s<sub>b</sub> and the carry c coming in. If s<sub>a</sub> = s<sub>b</sub> = 0,
            the result’s sign is c and the carry out is 0, so the sign is wrong exactly when c = 1 ≠ 0. If s<sub>a</sub> = s<sub>b</sub> = 1, the result’s sign is c and the carry
            out is 1, so it is wrong exactly when c = 0 ≠ 1. If the signs differ the carry out equals c. So:
          </p>
          <Formula>V = (carry into the top column) XOR (carry out of the top column).</Formula>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          RISC-V, the instruction set used in{' '}
          <Link href="/how-computers-work/machine-code-and-assembly" className={LINK}>
            Machine Code and Assembly
          </Link>
          , has no flags register at all. Its branch instructions compare two registers directly, and slt and sltu write the result of a comparison into a register. ARM and x86 keep
          flags, set by arithmetic and tested by later branches.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Multiplying by Shifting and Adding"
          theme="purple"
          description={
            <p>
              Step through a binary long multiplication. At each step one bit of the multiplier decides whether a shifted copy of the multiplicand is added to the running product.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <ShiftAddDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Long multiplication in base 2 is easier than in base 10, because each digit of the multiplier is 0 or 1: every row is either the multiplicand, shifted, or nothing. Shifting
          left by k places multiplies by 2<sup>k</sup> and costs only wiring. So an n-bit multiplication is at most n additions, and the product of two n-bit numbers can need 2n
          bits. The base RISC-V instruction set, RV32I, has no multiply instruction; the M extension adds one. Without it, a compiler calls a routine that does exactly what this
          demo does (see{' '}
          <Link href="/how-computers-work/from-code-to-machine-code" className={LINK}>
            From Code to Machine Code
          </Link>
          ).
        </p>
        <DeepDive title="How hardware multiplies faster" accentColor="purple">
          <p>
            Doing the n additions one after another takes n adder delays. A hardware multiplier instead forms all n partial products at once, each just a row of AND gates, and adds
            them in a tree. Carry-save adders take three numbers and return two without propagating any carry, so a tree of them shrinks n rows to two in a number of levels that
            grows like log n, and a single fast adder finishes the job. Booth’s recoding, published by Andrew Booth in 1951, handles a run of 1s in the multiplier with one subtraction and
            one addition instead of an addition per 1, and its radix-4 form halves the number of rows.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Choosing the Operation"
          theme="purple"
          description={
            <p>
              An eight-bit ALU with the ten operations of RISC-V’s register–register instructions. Choose an operation and flip the bits of A and B: every unit computes, and the
              multiplexer passes one result through.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <AluSelectorDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Hardware has no “if”. Every unit in the ALU sees A and B all the time and computes its answer every cycle; the operation code only drives the select lines of the
          multiplexer at the output (see{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>
          ) and a few control wires such as the one that inverts B. In{' '}
          <Link href="/how-computers-work/a-working-cpu" className={LINK}>
            A Working CPU
          </Link>{' '}
          the operation code comes from decoding an instruction, and the ALU also computes memory addresses and branch targets.
        </p>
        <DeepDive title="Signed or unsigned is the reader’s choice" accentColor="purple">
          <p>
            The bits in a register don’t say whether they are signed. The ALU’s add and subtract work for both readings, which is the point of two’s complement. Only a few
            operations must be told: comparison (SLT against SLTU), right shift (SRA against SRL), and the flags a program chooses to test afterwards, carry for unsigned numbers and
            overflow for signed ones. A program that compares a negative signed number with SLTU, or shifts it with SRL, gets a huge positive number, a classic bug.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Subtraction is addition: A − B = A + NOT B + 1. The ALU inverts B and sets the carry in, and the same adder does the rest.</li>
          <li>
            The flags summarise a result: Z zero, N negative, C carry out (unsigned overflow), V signed overflow. V is set when two numbers of the same sign give a result of the other
            sign, which is when the carries into and out of the top column differ.
          </li>
          <li>Multiplication by shift and add takes one step per multiplier bit and one addition per 1 bit. Hardware multipliers add all the rows at once in a tree.</li>
          <li>An ALU computes every operation at once and a multiplexer, steered by the operation code, keeps one.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/adding-with-gates" className={LINK}>
            Adding with Gates
          </Link>{' '}
          for the adder inside,{' '}
          <Link href="/how-computers-work/a-working-cpu" className={LINK}>
            A Working CPU
          </Link>{' '}
          for the ALU in a datapath, and{' '}
          <Link href="/how-computers-work/floating-point" className={LINK}>
            Floating Point
          </Link>{' '}
          for arithmetic on numbers with fractions.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
