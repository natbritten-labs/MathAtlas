import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DatapathStepperDemo } from '@/components/HowComputersWork/AWorkingCpu/DatapathStepperDemo';
import { PhasesDemo } from '@/components/HowComputersWork/AWorkingCpu/PhasesDemo';
import { ControlTableDemo } from '@/components/HowComputersWork/AWorkingCpu/ControlTableDemo';

export const metadata: Metadata = {
  title: 'A Working CPU | How Computers Work | MathAtlas',
  description:
    'A single-cycle RISC-V processor drawn wire by wire. Step an instruction through fetch, decode and execute with the active wires lit, and look up the control unit’s signals for every opcode.',
};

const LINK = 'text-module hover:underline';

export default function AWorkingCpuPage() {
  return (
    <HowComputersWorkPageLayout slug="a-working-cpu">
      <PageHeader title="A Working CPU" theme="purple">
        <p>
          A processor is built from a handful of parts made of gates. A register holds the address of the next instruction, the program counter or PC. Memory holds the instructions and
          the data (see{' '}
          <Link href="/how-computers-work/memory" className={LINK}>
            Memory
          </Link>
          ). A register file of 32 registers, an ALU (see{' '}
          <Link href="/how-computers-work/the-alu" className={LINK}>
            The ALU
          </Link>
          ) and a few multiplexers do the work, and a control unit sets the multiplexers for each instruction. The machine here runs RISC-V, a real instruction set: its RV32I
          base, minus a few instructions a single program never needs. Its design is the textbook single-cycle processor, in which every instruction is done in one clock cycle.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Datapath"
          theme="purple"
          description={
            <p>
              Choose a program and step through it. After each instruction the wires it used are lit in yellow, the values that travelled on them are listed beside the diagram, and
              the callout says what each part did.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <DatapathStepperDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Every instruction uses the left half of the diagram the same way: the PC addresses instruction memory, the word that comes out is split into its fields, and an adder
          computes PC + 4. What differs is the right half. An add lights both register ports, the ALU and the write-back path; a load adds the data memory; a store sends a
          register to memory and writes nothing back; a branch uses the ALU only to compare, and the target adder above it to compute where to go. Five multiplexers make the
          difference, and the control unit sets them.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Fetch, Decode, Execute"
          theme="purple"
          description={
            <p>
              One instruction, slowed down. Type an instruction or pick one, then step through its phases; each lights only its own wires, and the lines in monospace say what
              moves where, in register-transfer notation.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <PhasesDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="the single-cycle clock"
          accent="purple"
          statement={<>In a single-cycle processor the clock period must cover the slowest instruction, so every instruction takes as long as the slowest one.</>}
        >
          <p>
            Each instruction starts at one rising edge, when the PC changes, and its results are written to the PC, the register file and memory at the next. By the rule in{' '}
            <Link href="/how-computers-work/memory-from-feedback" className={LINK}>
              Memory from Feedback
            </Link>{' '}
            the period must cover the longest path between those edges for any instruction the machine might meet. For a load that path runs through every block in turn:
          </p>
          <Formula>T ≥ t(instruction memory) + t(register read) + t(ALU) + t(data memory) + t(write-back multiplexer) + t(setup)</Formula>
          <p>
            An add skips data memory but must still wait for the clock. Splitting the work into stages, each with its own shorter clock cycle, removes this waste; that is
            pipelining, the subject of{' '}
            <Link href="/how-computers-work/pipelines-and-prediction" className={LINK}>
              Pipelines and Prediction
            </Link>
            .
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Control Unit"
          theme="purple"
          description={
            <p>
              The control unit reads the opcode, the low seven bits of the instruction, and looks up one row of this table. Choose an instruction or tap a row to see its signals
              and the datapath they produce.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ControlTableDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The table has a row per kind of instruction, not per instruction: add, sub, and, or and the rest of the register–register group share a row and differ only in the ALU
          operation, which a second small table picks from the funct3 and funct7 fields. RISC-V was designed to make this decoding cheap. The opcode is always in the same seven
          bits, and the register numbers rd, rs1 and rs2 are always in the same places, so the register file can start reading before the control unit has decided anything.
        </p>
        <DeepDive title="RISC-V, and why this machine uses it" accentColor="purple">
          <p>
            RISC-V began in May 2010 at the University of California, Berkeley, where Krste Asanović and the graduate students Yunsup Lee and Andrew Waterman, working in David
            Patterson’s Parallel Computing Laboratory, set out to design a clean instruction set for research and teaching. The first manual was a Berkeley technical report in
            2011. The specification is open: anyone may build a RISC-V processor without a licence, and it is now maintained by RISC-V International. The “V” marks it as the fifth
            in a line of Berkeley RISC designs that began with Patterson’s RISC I in the early 1980s.
          </p>
          <p>
            The processor in these lessons is the single-cycle design found in computer-architecture textbooks, built from the parts in this module; it is not a copy of any
            course’s machine. Real RISC-V chips are pipelined and much more elaborate, but they run the same instructions with the same encodings, so the instructions written here mean the same on them.
          </p>
        </DeepDive>
        <DeepDive title="The stored-program idea" accentColor="purple">
          <p>
            The diagram draws instruction memory and data memory as two boxes, but in this machine they are one array, and a program could in principle overwrite its own
            instructions. Keeping the program in the same memory as the data is the stored-program idea. Its first published description was John von Neumann’s “First Draft of a
            Report on the EDVAC”, dated 30 June 1945. The report carried only von Neumann’s name, but it described the EDVAC design being worked out at the Moore School with J.
            Presper Eckert and John Mauchly, the designers of ENIAC, who had been discussing storing programs in memory before he joined; historians still argue over how the credit
            should be shared.
          </p>
          <p>
            Why one machine that reads its program from memory can run any program at all is the subject of{' '}
            <ModuleLink href="/theory-of-computation/universal-machines">Theory of Computation’s universal machines lesson</ModuleLink>, where a universal Turing machine reads
            another machine’s description from its tape.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A processor is a PC, memory, a register file, an ALU, an immediate generator and multiplexers, steered by a control unit.</li>
          <li>Each instruction is fetched, decoded (fields split, registers read, immediate built), executed by the ALU, given its memory access, written back, and the PC moves on.</li>
          <li>The control unit is a lookup table from opcode to control signals; funct3 and funct7 choose the ALU operation.</li>
          <li>A single-cycle processor runs every instruction in one clock period, so the slowest instruction, a load, sets the clock for all of them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/machine-code-and-assembly" className={LINK}>
            Machine Code and Assembly
          </Link>{' '}
          for writing programs for this processor,{' '}
          <Link href="/how-computers-work/pipelines-and-prediction" className={LINK}>
            Pipelines and Prediction
          </Link>{' '}
          for running several instructions at once, and <ModuleLink href="/theory-of-computation/universal-machines">Theory of Computation</ModuleLink> for universal machines.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
