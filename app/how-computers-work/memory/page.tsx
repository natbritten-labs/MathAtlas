import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RamDemo } from '@/components/HowComputersWork/Memory/RamDemo';
import { DramDemo } from '@/components/HowComputersWork/Memory/DramDemo';
import { AddressMapDemo } from '@/components/HowComputersWork/Memory/AddressMapDemo';

export const metadata: Metadata = {
  title: 'Memory | How Computers Work | MathAtlas',
  description:
    'A small RAM built from registers and an address decoder, SRAM and DRAM cells side by side with DRAM’s charge leaking away until refresh, and how the width of an address sets the size of memory.',
};

const LINK = 'text-module hover:underline';

export default function MemoryPage() {
  return (
    <HowComputersWorkPageLayout slug="memory">
      <PageHeader title="Memory" theme="purple">
        <p>
          A register holds one word. A memory holds many, each with a number, its address, and lets you read or write one word at a time by giving its address. Build it from
          the registers of{' '}
          <Link href="/how-computers-work/memory-from-feedback" className={LINK}>
            Memory from Feedback
          </Link>{' '}
          and the decoders and multiplexers of{' '}
          <Link href="/how-computers-work/logic-gates" className={LINK}>
            Logic Gates
          </Link>{' '}
          and you have RAM, random-access memory: any address can be reached as quickly as any other.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A RAM from Registers"
          theme="purple"
          description={
            <p>
              Each row is a register of four flip-flops. Choose an address and the decoder lights one row, which drives the data-out lines. Set the data-in bits and press Write to
              store them in that row alone. Every gate is simulated.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <RamDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Writing and reading share the decoder. To write, the write-enable signal is ANDed with each word line, so at the clock edge only the addressed register loads; to read,
          each output bit is a multiplexer over all the words, steered by the same lines. A real memory chip arranges its cells in a square grid and splits the address in two, a
          row half and a column half, so that two decoders of 2<sup>n/2</sup> lines replace one of 2<sup>n</sup>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="SRAM and DRAM"
          theme="purple"
          description={
            <p>
              Above, an SRAM row; below, a DRAM array whose cells are small capacitors. The bars show each DRAM cell’s charge, and the refresh circuit visits the rows in turn,
              marked by the arrow. Slow the refresh down, or speed up the leak, until bits start to vanish.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <DramDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A flip-flop or latch costs several gates per bit. Static RAM (SRAM) uses the leanest version, two cross-coupled inverters and two access transistors: six transistors
          per bit, holding its value as long as the power is on. It is fast and is used for registers and caches (see{' '}
          <Link href="/how-computers-work/caches" className={LINK}>
            Caches
          </Link>
          ). Dynamic RAM (DRAM) stores each bit as charge on a capacitor behind one transistor, so it packs far more bits into the same area, but the charge leaks away and must be
          read and rewritten, refreshed, many times a second. Robert Dennard at IBM invented the one-transistor DRAM cell; IBM filed the patent in 1967 and it was granted in 1968.
          The first commercially available DRAM chip, Intel’s 1103 of 1970, used three transistors per bit.
        </p>
        <DeepDive title="How often real DRAM is refreshed" accentColor="purple">
          <p>
            The DDR4 standard asks for every cell to be refreshed within a 64-millisecond window at normal temperatures. The memory controller sends 8192 refresh commands per
            window, one about every 7.8 microseconds, each refreshing a slice of the rows; above 85 °C, where leakage is faster, the window halves to 32 milliseconds (figures from
            DDR4 datasheets, such as Micron’s 8Gb DDR4 SDRAM data sheet). While a bank is refreshing it cannot be read or written, so refresh also costs the memory some of its time.
          </p>
          <p>
            The leak in the demo is a simple exponential decay with an illustrative time constant. Real cells vary widely, and many hold their charge far longer than 64
            milliseconds; the window is set to protect the weakest ones.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Addresses and the Memory Map"
          theme="purple"
          description={
            <p>
              Slide the address width to see how much memory an address can reach. Below it is the memory of the RISC-V machine used in this module: run a program and see which
              addresses it fetches instructions from, loads from and stores to. Type an address to find its region.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <AddressMapDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="address width"
          accent="purple"
          statement={
            <>
              An n-bit address can name 2<sup>n</sup> locations. To give each of N locations its own address needs ⌈log<sub>2</sub> N⌉ bits.
            </>
          }
        >
          <p>
            An address is a string of n bits, and each bit can be 0 or 1 independently, so there are 2 × 2 × … × 2 = 2<sup>n</sup> different addresses. Conversely, n bits are
            enough for N locations exactly when 2<sup>n</sup> ≥ N, and the smallest such n is ⌈log<sub>2</sub> N⌉.
          </p>
          <Formula>
            16 bits → 2<sup>16</sup> = 65,536 bytes = 64 KiB,  32 bits → 2<sup>32</sup> bytes = 4 GiB.
          </Formula>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The machine here has 64 KiB, so its addresses need 16 bits, though its registers hold 32 and the upper bits of any valid address are simply zero. Programs share the
          space by convention: instructions from address 0, data from 0x2000, and the stack from the top, 0x10000, growing down, so the two growing regions head towards each other
          from opposite ends. Larger machines use the same plan with more room, and give every program its own map through virtual memory.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>RAM is registers plus an address decoder: the decoder picks one word to write, and multiplexers driven by the same lines pick one word to read.</li>
          <li>SRAM keeps each bit in a loop of two inverters, six transistors in all, and holds it while powered. DRAM keeps each bit as charge on a capacitor, which is denser but leaks and must be refreshed.</li>
          <li>An n-bit address names 2<sup>n</sup> locations, so every extra address bit doubles the memory that can be reached.</li>
          <li>The module’s machine has 64 KiB: code from 0, data from 0x2000, and a stack growing down from 0x10000.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/caches" className={LINK}>
            Caches
          </Link>{' '}
          for why memory is built as a hierarchy,{' '}
          <Link href="/how-computers-work/a-working-cpu" className={LINK}>
            A Working CPU
          </Link>{' '}
          for the processor that reads and writes it, and <ModuleLink href="/information-theory">Information Theory</ModuleLink> for codes that correct bits memory gets wrong.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
