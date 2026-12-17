/**
 * How Computers Work Module Configuration
 *
 * How does a lump of silicon run a program? The module builds a computer from the bottom up, and
 * every part of it runs live in lib/computers/: an event-driven gate-level logic simulator with
 * propagation delay, adders and memory built from gates, a RISC-V (RV32I subset) assembler,
 * disassembler, single-cycle machine and five-stage pipeline, a tiny compiler, a bit-exact
 * IEEE 754 library, a cache simulator and branch predictors.
 */
import type { LessonInfo } from './lesson-navigation';

export const HOW_COMPUTERS_WORK_PAGES: LessonInfo[] = [
  {
    slug: 'bits-and-binary',
    title: 'Bits and Binary',
    shortTitle: 'Bits and Binary',
    description:
      'Count in binary with switches, read one number in bases 2, 10 and 16, wrap around the two’s complement wheel to see why −1 is all ones, and watch text you type become UTF-8 bytes',
    demoCount: 3,
  },
  {
    slug: 'switches-and-transistors',
    title: 'Switches and Transistors',
    shortTitle: 'Switches',
    description:
      'Switches in series and in parallel compute AND and OR, as Shannon showed in 1937. Then CMOS: NOT, NAND and NOR built from transistors with their pull-up and pull-down paths lit, and a whole formula turned into one transistor network',
    demoCount: 3,
  },
  {
    slug: 'logic-gates',
    title: 'Logic Gates',
    shortTitle: 'Logic Gates',
    description:
      'Wire up gates by tapping and watch the truth table fill in live. Build every gate from NAND alone and count the cost, then route signals with multiplexers and decoders',
    demoCount: 3,
  },
  {
    slug: 'designing-circuits',
    title: 'Designing Circuits',
    shortTitle: 'Designing Circuits',
    description:
      'Turn any truth table into a circuit, shrink it with a Karnaugh map whose groups form as you edit, and design the decoder that drives a seven-segment display',
    demoCount: 3,
  },
  {
    slug: 'adding-with-gates',
    title: 'Adding with Gates',
    shortTitle: 'Adding',
    description:
      'Half adders, full adders and the ripple-carry adder, with the carry crawling through the gates in slow motion. Then carry lookahead, and the delay measured as the adder grows: linear against logarithmic',
    demoCount: 3,
  },
  {
    slug: 'the-alu',
    title: 'The ALU',
    shortTitle: 'The ALU',
    description:
      'Subtract by adding the two’s complement, read the zero, negative, carry and overflow flags, multiply by shifting and adding one step at a time, and choose the operation an ALU performs',
    demoCount: 3,
  },
  {
    slug: 'memory-from-feedback',
    title: 'Memory from Feedback',
    shortTitle: 'Feedback',
    description:
      'Two cross-coupled NOR gates remember a bit. Build up to the D latch and the edge-triggered flip-flop, then run the clock too fast and watch the simulator catch the timing violation',
    demoCount: 3,
  },
  {
    slug: 'sequential-circuits',
    title: 'Sequential Circuits',
    shortTitle: 'Sequential Circuits',
    description:
      'Counters that ripple and counters that don’t, a traffic-light controller built as a hardware state machine, and shift registers that turn parallel bits into a stream',
    demoCount: 3,
  },
  {
    slug: 'memory',
    title: 'Memory',
    shortTitle: 'Memory',
    description:
      'A small RAM built from registers and an address decoder, SRAM and DRAM cells side by side with DRAM’s charge leaking away until refresh, and how the width of an address sets the size of memory',
    demoCount: 3,
  },
  {
    slug: 'a-working-cpu',
    title: 'A Working CPU',
    shortTitle: 'A Working CPU',
    description:
      'A single-cycle RISC-V processor drawn wire by wire. Step an instruction through fetch, decode and execute with the active wires lit, and look up the control unit’s signals for every opcode',
    demoCount: 3,
  },
  {
    slug: 'machine-code-and-assembly',
    title: 'Machine Code and Assembly',
    shortTitle: 'Machine Code',
    description:
      'Write RISC-V assembly and see it assemble to bits with every field coloured. Run loops and branches on the simulator, and read and write memory one word at a time',
    demoCount: 3,
  },
  {
    slug: 'functions-and-the-stack',
    title: 'Functions and the Stack',
    shortTitle: 'The Stack',
    description:
      'Call and return with the return address, the calling convention that lets functions share registers, and recursion with the stack growing and shrinking as you step',
    demoCount: 3,
  },
  {
    slug: 'from-code-to-machine-code',
    title: 'From Code to Machine Code',
    shortTitle: 'Compiling',
    description:
      'A tiny compiler, end to end: type a program, see its parse tree, the registers given to its variables and the RISC-V it becomes, then run that code on the same simulator',
    demoCount: 3,
  },
  {
    slug: 'floating-point',
    title: 'Floating Point',
    shortTitle: 'Floating Point',
    description:
      'Flip the sign, exponent and fraction bits of an IEEE 754 number, add 0.1 and 0.2 bit by bit, watch the gaps between floats grow, and work through the Patriot missile clock drift and Ariane 5’s first flight',
    demoCount: 4,
  },
  {
    slug: 'caches',
    title: 'Caches',
    shortTitle: 'Caches',
    description:
      'Run real access patterns through a cache and watch the hit rate: rows against columns, arrays against linked lists. Then associativity and LRU, and the memory hierarchy’s latencies',
    demoCount: 3,
  },
  {
    slug: 'pipelines-and-prediction',
    title: 'Pipelines and Prediction',
    shortTitle: 'Pipelines',
    description:
      'A five-stage pipeline with hazards, stalls and forwarding. Branch predictors guessing on real branches from programs on the simulator, their accuracy measured, and why speculation led to Spectre',
    demoCount: 3,
  },
  {
    slug: 'moores-law-and-beyond',
    title: 'Moore’s Law and Beyond',
    shortTitle: 'Moore’s Law',
    description:
      'Transistor counts of real chips on a log scale, the end of Dennard scaling around 2005 and the clock speeds that flattened with it, why we went multicore, and Amdahl’s law',
    demoCount: 3,
  },
];
