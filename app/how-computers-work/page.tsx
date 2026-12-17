import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HowComputersWorkIcon } from '@/components/shared/ModuleIcons';
import { HOW_COMPUTERS_WORK_PAGES } from '@/lib/how-computers-work-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'How Computers Work | MathAtlas',
  description:
    'How does a lump of silicon run a program? Build a computer from the bottom up: binary and two’s complement, transistors and logic gates, adders with real gate delays, memory from feedback, a working RISC-V processor, assembly, the stack, a tiny compiler, IEEE 754 floating point, caches, pipelines and branch prediction.',
  keywords: [
    'how computers work',
    'computer architecture',
    'binary',
    'two’s complement',
    'UTF-8',
    'transistors',
    'CMOS',
    'Claude Shannon',
    'logic gates',
    'NAND universality',
    'multiplexer',
    'Karnaugh map',
    'seven-segment display',
    'ripple-carry adder',
    'carry-lookahead adder',
    'ALU',
    'overflow flag',
    'SR latch',
    'D flip-flop',
    'setup time',
    'finite state machine',
    'shift register',
    'SRAM',
    'DRAM',
    'RISC-V',
    'RV32I',
    'single-cycle datapath',
    'control unit',
    'machine code',
    'assembly language',
    'calling convention',
    'call stack',
    'recursion',
    'compiler',
    'parse tree',
    'register allocation',
    'IEEE 754',
    'floating point',
    '0.1 + 0.2',
    'Patriot missile',
    'Ariane 5',
    'cache',
    'locality',
    'set-associative cache',
    'LRU',
    'pipelining',
    'data hazards',
    'forwarding',
    'branch prediction',
    'speculative execution',
    'Spectre',
    'Moore’s law',
    'Dennard scaling',
    'Amdahl’s law',
  ],
  ...moduleShareMetadata('how-computers-work'),
};

export default function HowComputersWorkOverview() {
  return (
    <ModuleOverviewLayout
      name="How Computers Work"
      route="/how-computers-work"
      accentColor="purple"
      icon={<HowComputersWorkIcon size={64} />}
      pages={HOW_COMPUTERS_WORK_PAGES}
    >
      <p className="text-lg text-foreground/80">
        How does a lump of silicon run a program? This module builds a computer from the bottom up, and you build it too: switches become gates, gates become adders and
        memory, those become a working processor, and the processor runs machine code you write. Every part runs live, across{' '}
        <strong>{demoCount(getModule('how-computers-work'))} interactive demonstrations</strong>: a gate-level simulator in which carries ripple and glitches flicker, a
        single-cycle RISC-V processor drawn wire by wire, an assembler, a pipeline, a tiny compiler, a bit-exact floating-point explorer and a cache simulator. Along the
        way come the things every programmer meets and few can explain: why 0.1 + 0.2 is not 0.3, why a cache miss costs hundreds of instructions, why processors guess
        which way a branch will go, and why clock speeds stopped rising around 2005.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for what any machine can compute in principle,{' '}
        <ModuleLink href="/logic">Logic</ModuleLink> for propositional logic and normal forms,{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for bits as a measure of information and error-correcting codes,{' '}
        <ModuleLink href="/algorithms">Algorithms</ModuleLink> for the programs worth running,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for what they cost,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the matrices whose layout in memory decides cache behaviour,{' '}
        <ModuleLink href="/cryptography">Cryptography</ModuleLink> for what timing side channels leak, and{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for the heat that computing must give off.
      </p>
    </ModuleOverviewLayout>
  );
}
