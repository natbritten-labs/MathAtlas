import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EncoderDemo } from '@/components/HowComputersWork/MachineCode/EncoderDemo';
import { AssemblyEditorDemo } from '@/components/HowComputersWork/MachineCode/AssemblyEditorDemo';
import { MemoryLoopDemo } from '@/components/HowComputersWork/MachineCode/MemoryLoopDemo';

export const metadata: Metadata = {
  title: 'Machine Code and Assembly | How Computers Work | MathAtlas',
  description:
    'Write RISC-V assembly and see it assemble to bits with every field coloured. Run loops and branches on the simulator, and read and write memory one word at a time.',
};

const LINK = 'text-module hover:underline';

export default function MachineCodeAndAssemblyPage() {
  return (
    <HowComputersWorkPageLayout slug="machine-code-and-assembly">
      <PageHeader title="Machine Code and Assembly" theme="purple">
        <p>
          The processor in{' '}
          <Link href="/how-computers-work/a-working-cpu" className={LINK}>
            A Working CPU
          </Link>{' '}
          reads 32-bit words from memory and obeys them. Those words are machine code. Nobody writes them by hand: assembly language gives each instruction a name and its operands
          a readable form, add t2, t0, t1 instead of 0x006283b3, and an assembler translates line by line. Everything else, every compiler and operating system, ends up as words
          like these.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="From Instruction to Bits"
          theme="purple"
          description={
            <p>
              Type a RISC-V instruction to see the word it becomes, each field in its own colour: the opcode in purple, the destination register in green, source registers in blue
              and pink, the function fields in amber and orange, and the immediate in lime. Or switch direction and decode a word.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <EncoderDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          RISC-V has six instruction formats and keeps every field it can in the same place in all of them: the opcode always in bits 6 to 0, rd in 11 to 7, rs1 in 19 to 15 and
          rs2 in 24 to 20. The price is immediates chopped into pieces, which looks strange to a person and costs the hardware nothing, since rearranging wires is free.
        </p>
        <TheoremProof
          kind="Rule"
          name="building any 32-bit constant"
          accent="purple"
          statement={
            <>
              Any 32-bit constant c can be loaded with two instructions, lui then addi: take the upper part U = ⌊(c + 2048) / 4096⌋ (mod 2<sup>20</sup>) and the lower part L = c −
              4096U, which always lies between −2048 and 2047.
            </>
          }
        >
          <p>
            addi’s immediate has 12 bits in two’s complement, so it reaches −2048 to 2047, and lui sets the upper 20 bits of a register, which is adding a multiple of 4096. With U
            as defined, 4096U ≤ c + 2048 &lt; 4096U + 4096, and subtracting 2048 + 4096U throughout gives −2048 ≤ L &lt; 2048. Then
          </p>
          <Formula>lui rd, U  then  addi rd, rd, L  gives  4096U + L = c (mod 2<sup>32</sup>).</Formula>
          <p>
            The rounding by 2048 matters because addi sign-extends its immediate: when bit 11 of c is 1, L is negative and U is one more than the plain upper bits. The
            pseudo-instruction li does this for you; try li t0, 100000 in the encoder.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Write and Run Assembly"
          theme="purple"
          description={
            <p>
              Choose a program or write your own. The listing shows each instruction’s address and machine word, and the registers the program uses update as you step. Errors
              are listed by line.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <AssemblyEditorDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          There are no loops or if statements in machine code, only branches: compare two registers and, if the condition holds, add an offset to the PC. A loop is a branch that
          jumps backwards; an if is a branch that jumps over the code it should skip. RV32I also has no multiply instruction (that is the M extension), which is why the factorial
          program multiplies by adding in an inner loop.
        </p>
        <DeepDive title="Why so few instructions: RISC" accentColor="purple">
          <p>
            Around 1980, processors were growing ever larger instruction sets, with complicated instructions that did several things at once. Two university projects argued the
            opposite. At Berkeley, David Patterson’s RISC project, which coined the name “reduced instruction set computer”, ran from 1980 and produced the RISC I chip; at
            Stanford, John Hennessy’s MIPS project began in 1981. IBM’s 801, a research machine designed in the late 1970s, followed the same idea. Their case was that simple
            instructions of one fixed size, with memory touched only by loads and stores, let the hardware be simple enough to pipeline and to clock fast, and that compilers rarely
            used the complicated instructions anyway.
          </p>
          <p>
            The idea won: ARM processors, in almost every phone, were designed on the same principles, and RISC-V, used here, is a Berkeley design in the same line. Patterson and Hennessy shared the
            2017 Turing Award for it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Loops, Branches and Memory"
          theme="purple"
          description={
            <p>
              Sum an array or sort one, and watch the words in memory as the program loads and stores them. Edit the array to change the program’s data; step to each memory
              access in turn, or run to the end and read the counts.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <MemoryLoopDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Arithmetic works only on registers; memory is reached only by lw and sw, each computing an address as a register plus a constant. To walk through an array, the program
          keeps the address of the current element in a register and adds 4, the size of a word, each time round. Element i of an array starting at address a is at a + 4i, the
          same calculation a compiler emits for a[i] in any language.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          That the program and its data sit in the same memory, as bytes like any others, is what makes one processor able to run any program; see{' '}
          <ModuleLink href="/theory-of-computation/universal-machines">Theory of Computation’s universal machines</ModuleLink> for the idea in its purest form.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Machine code is 32-bit words; assembly names them. Each word is split into fields: opcode, registers, function codes and an immediate, in one of six formats.</li>
          <li>Immediates are 12 or 20 bits in two’s complement; larger constants take two instructions, lui and addi, which li produces for you.</li>
          <li>Loops and ifs are conditional branches that add an offset to the PC. A loop is a branch backwards.</li>
          <li>Only loads and stores touch memory. An array is a run of words, and element i is 4i bytes past the start.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/functions-and-the-stack" className={LINK}>
            Functions and the Stack
          </Link>{' '}
          for calls and recursion,{' '}
          <Link href="/how-computers-work/from-code-to-machine-code" className={LINK}>
            From Code to Machine Code
          </Link>{' '}
          for a compiler that writes this assembly, and <ModuleLink href="/algorithms">Algorithms</ModuleLink> for sorting methods that beat bubble sort.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
