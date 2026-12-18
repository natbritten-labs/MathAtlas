import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PipelineDemo } from '@/components/HowComputersWork/PipelinesAndPrediction/PipelineDemo';
import { PredictorDemo } from '@/components/HowComputersWork/PipelinesAndPrediction/PredictorDemo';
import { SpectreDemo } from '@/components/HowComputersWork/PipelinesAndPrediction/SpectreDemo';

export const metadata: Metadata = {
  title: 'Pipelines and Prediction | How Computers Work | MathAtlas',
  description:
    'A five-stage RISC-V pipeline with hazards, stalls and forwarding. Branch predictors guessing on real branches from programs on the simulator, their accuracy measured, and why speculation led to Spectre.',
};

const LINK = 'text-module hover:underline';

export default function PipelinesAndPredictionPage() {
  return (
    <HowComputersWorkPageLayout slug="pipelines-and-prediction">
      <PageHeader title="Pipelines and Prediction" theme="purple">
        <p>
          The processor in{' '}
          <Link href="/how-computers-work/a-working-cpu" className={LINK}>
            A Working CPU
          </Link>{' '}
          does all the work of an instruction in one long clock cycle, and most of its circuits sit idle most of the time. A pipeline splits the work into stages, like an assembly
          line, and keeps a different instruction in each. The difficulty is that instructions depend on each other, and on branches whose direction is not yet known. Modern
          processors answer with forwarding, stalls and, above all, guessing.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Five-Stage Pipeline"
          theme="purple"
          description={
            <p>
              Step a program through the pipeline one clock cycle at a time. Each row is an instruction, each column a cycle. Watch for stalls (dashed orange), forwarding (green
              dots) and flushed instructions (struck through), then switch forwarding off.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PipelineDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The stages are fetch (IF), decode and read registers (ID), execute (EX), memory access (MEM) and write back (WB), with a register between each pair holding the
          instruction’s progress. A data hazard arises when an instruction needs a register that an instruction just ahead of it has not written yet. Forwarding sends the value
          straight from the end of EX or MEM to where it is needed, so most hazards cost nothing; a load followed at once by a use of its result still costs one stall, because the
          value only exists after MEM. A control hazard arises at every branch: by the time it is decided in EX, two more instructions have been fetched, and if the branch is taken
          they must be thrown away.
        </p>
        <TheoremProof
          kind="Rule"
          name="the performance equation"
          accent="purple"
          statement={<>The time a program takes is the number of instructions it executes, times the average cycles per instruction (CPI), times the length of a clock cycle.</>}
        >
          <Formula>time = instructions × CPI × clock period</Formula>
          <p>
            Each factor is a design choice. A pipeline with k stages cuts the clock period to roughly 1/k of the single-cycle machine’s, because each stage does a k-th of the work,
            while ideally keeping CPI at 1, since one instruction still finishes every cycle. Hazards push CPI up:
          </p>
          <Formula>CPI = 1 + (stall cycles + flushed cycles) ÷ instructions.</Formula>
          <p>
            So a pipeline is worth having exactly as long as the hazards it causes cost less than the clock speed it gains. Forwarding and branch prediction exist to keep the
            second term small.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Branch Prediction"
          theme="purple"
          description={
            <p>
              Each program runs on the simulator and every conditional branch is recorded. Step through the branches to watch a predictor learn; the bars compare every predictor on
              the whole run.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PredictorDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Instead of waiting, fetch guesses which way each branch will go and carries on; a wrong guess flushes the work done since. Branches are very predictable: a loop branch
          goes the same way every time but the last. A 1-bit predictor remembers each branch’s last outcome. A 2-bit saturating counter (J. E. Smith, 1981) needs two surprises in a
          row to change its guess, so one loop exit does not spoil the next run of the loop. gshare (Scott McFarling, 1993) indexes its counters by the branch address mixed with
          the outcomes of the last few branches, so it can learn patterns that depend on the path taken. Modern predictors combine many such tables and are right well over 95% of
          the time on typical code.
        </p>
        <DeepDive title="Deeper pipelines and out-of-order execution" accentColor="purple">
          <p>
            Fast processors go much further than five stages. They fetch and decode several instructions per cycle, rename registers to remove false dependences, and execute
            instructions out of program order as soon as their operands are ready, keeping hundreds in flight. A reorder buffer then retires them in program order, so the
            architectural result is exactly what in-order execution would give. All of it depends on prediction: with hundreds of instructions in flight, the processor is usually
            many branches ahead of the last one it has confirmed.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Speculation and Spectre"
          theme="purple"
          description={
            <p>
              A model of the bounds-check attack. Train the predictor, then call the victim with an index past the end of its array. The bars show how long each of 256 cache lines
              takes to read afterwards.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <SpectreDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Work done along a wrongly predicted path is discarded: registers and memory are restored as if it never happened. The designers’ assumption was that this made speculation
          invisible. In January 2018, Paul Kocher and colleagues, and independently Jann Horn of Google Project Zero, showed that it is not: speculative instructions leave traces
          in the cache, and the cache’s timing can be measured (see{' '}
          <Link href="/how-computers-work/caches" className={LINK}>
            Caches
          </Link>
          ). Spectre trains the predictor so that the victim speculatively reads memory it is not allowed to, and uses the value to choose which cache line to load. The
          architectural results are rolled back; the cache is not. Meltdown, found independently by Horn, by Moritz Lipp and colleagues, and by Werner Haas and Thomas Prescher of Cyberus Technology, and disclosed at the same time, exploited a related flaw in how some
          processors checked permissions during speculation.
        </p>
        <DeepDive title="Why Spectre is still with us" accentColor="purple">
          <p>
            Meltdown could be fixed in hardware and by separating kernel and user memory more strictly. Spectre is a consequence of speculation itself, so the defences are partial:
            fences or masking of array indices at sensitive bounds checks (the “fence” option above), compilers that insert them automatically, browsers that made their timers
            coarser, and processors that partition or flush predictor state between programs. Each defence costs some performance, and new variants keep appearing. Side channels in
            general, from timing to power use, are a central concern of practical <ModuleLink href="/cryptography">Cryptography</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A pipeline overlaps instructions in stages. Ideally one finishes every cycle, with a clock several times faster than a single-cycle design.</li>
          <li>Data hazards are mostly removed by forwarding; a load used at once still stalls. Control hazards cost a flush whenever a branch is guessed wrong.</li>
          <li>Branch predictors learn from history. Two-bit counters tolerate a single surprise; global history catches patterns that depend on the path.</li>
          <li>Speculation is invisible to a program’s results but not to its timing. Spectre (2018) used the cache to read data through mispredicted branches.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/moores-law-and-beyond" className={LINK}>
            Moore’s Law and Beyond
          </Link>{' '}
          for why processors turned to parallelism, <ModuleLink href="/cryptography">Cryptography</ModuleLink> for side-channel attacks, and{' '}
          <ModuleLink href="/data-structures/choosing-a-structure">Data Structures: Choosing a Structure</ModuleLink> for the associative operations that let work be split into pieces and combined.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
