import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TransistorDemo } from '@/components/HowComputersWork/MooresLawAndBeyond/TransistorDemo';
import { DennardDemo } from '@/components/HowComputersWork/MooresLawAndBeyond/DennardDemo';
import { AmdahlDemo } from '@/components/HowComputersWork/MooresLawAndBeyond/AmdahlDemo';

export const metadata: Metadata = {
  title: 'Moore’s Law and Beyond | How Computers Work | MathAtlas',
  description:
    'Fit an exponential to the transistor counts of real chips and measure the doubling time. See clock speeds flatten when Dennard scaling ended in the mid-2000s, and why that led to multicore chips and Amdahl’s law.',
};

const LINK = 'text-module hover:underline';

export default function MooresLawPage() {
  return (
    <HowComputersWorkPageLayout slug="moores-law-and-beyond">
      <PageHeader title="Moore’s Law and Beyond" theme="purple">
        <p>
          The Intel 4004 of 1971 had a few thousand transistors. A large chip today has tens of billions. Everything in this module, from{' '}
          <Link href="/how-computers-work/switches-and-transistors" className={LINK}>
            switches
          </Link>{' '}
          to{' '}
          <Link href="/how-computers-work/caches" className={LINK}>
            caches
          </Link>
          , has been built ever smaller and in ever greater numbers for fifty years. This lesson measures that growth on real data, and looks at what changed when one half of it,
          faster clocks, stopped.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Transistor Counts"
          theme="purple"
          description={
            <p>
              Real chips from 1971 to the present, on a log scale where an exponential is a straight line. Choose the years to fit and read the doubling time. Tap a dot, or use the
              Chip slider, to compare one chip with the trend.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <TransistorDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In April 1965 Gordon Moore, then at Fairchild Semiconductor, published “Cramming more components onto integrated circuits” in <em>Electronics</em>. He observed that the
          number of components on the most economical chip had doubled every year, and expected that to continue for at least ten years. In 1975, at the IEEE International Electron
          Devices Meeting (“Progress in digital integrated electronics”), he revised the rate to a doubling about every two years. That revised form is what is usually called
          Moore’s law. It is an observation about engineering and economics, not a law of nature, and for decades the industry planned its roadmaps around it, which helped make it
          come true. The fitted line in the demo is an ordinary least-squares fit of a straight line to the logarithms of the counts (see{' '}
          <ModuleLink href="/linear-algebra/least-squares">Linear Algebra</ModuleLink>
          ).
        </p>
        <TheoremProof
          kind="Rule"
          name="doubling time"
          accent="purple"
          statement={
            <>
              If a quantity grows as N(t) = N<sub>0</sub> · 2<sup>t / d</sup>, then log<sub>2</sub> N is a straight line in t with slope 1/d, and N doubles every d years.
            </>
          }
        >
          <p>Take logarithms to base 2:</p>
          <Formula>
            log<sub>2</sub> N(t) = log<sub>2</sub> N<sub>0</sub> + t / d.
          </Formula>
          <p>
            Increasing t by d adds exactly 1 to log<sub>2</sub> N, which doubles N. So fitting a line of slope s to (year, log<sub>2</sub> count) gives the doubling time d = 1/s. A
            doubling every two years is a factor of 2<sup>5</sup> = 32 per decade, and about a factor of 30 million over fifty years.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The End of Dennard Scaling"
          theme="purple"
          description={
            <p>
              Typical clock frequency (purple dots) and power (amber squares) of processors by year. Move the yellow break year and compare the fits on each side. Then switch to
              Scaling rules and shrink a transistor.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <DennardDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In 1974 Robert Dennard and colleagues at IBM showed how to shrink a MOS transistor: scale its length, width and oxide thickness by 1/k and its voltage by 1/k as well, and
          it switches k times faster while using 1/k<sup>2</sup> of the power, so k<sup>2</sup> times as many fit in the same area at the same power per area. For thirty years this
          meant every new process brought more transistors and a faster clock for free. It ended in the mid-2000s. Voltages could not keep falling: below a certain point a
          transistor that is switched off still leaks current, and the leakage grows quickly as the voltage threshold is lowered. With the voltage stuck, each shrink raised the
          power per area, and chips reached the limit of what can be cooled. In 2004 Intel cancelled its planned higher-clocked successors to the Pentium 4 and turned to chips with
          two cores. Since then clock speeds have stayed at a few gigahertz while transistor counts have kept growing.
        </p>
        <DeepDive title="Power, heat and the limits of computing" accentColor="purple">
          <p>
            A switching transistor spends energy charging and discharging its capacitance: the dynamic power of a chip is about α C V<sup>2</sup> f, where α is the fraction of
            transistors switching each cycle, C their capacitance, V the voltage and f the clock frequency. Because V enters squared, lowering the voltage was the main lever, and
            raising f without lowering V raises power in proportion. Today a chip can have more transistors than it can power at once; the share that must stay idle at any moment
            has been called dark silicon.
          </p>
          <p>
            There is also a far more distant floor. Landauer’s principle says that erasing one bit of information must release at least kT ln 2 of heat, about 3 × 10
            <sup>−21</sup> joules at room temperature (see <ModuleLink href="/thermodynamics/maxwells-demon">Thermodynamics</ModuleLink>
            ). Present-day logic uses many orders of magnitude more than that per operation, so this limit is not what stopped the clock.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Multicore and Amdahl’s Law"
          theme="purple"
          description={<p>A program with a fraction p that can be split across cores. Set p and the number of cores, and watch the speedup approach its ceiling.</p>}
        />
        <ClientOnly minHeight={600}>
          <AmdahlDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="Amdahl’s law"
          accent="purple"
          statement={
            <>
              If a fraction p of a program’s run time can be divided evenly among n processors and the rest cannot, the speedup is S(n) = 1 / ((1 − p) + p / n), and it never
              exceeds 1 / (1 − p).
            </>
          }
        >
          <p>
            Let the run time on one processor be 1. The serial part takes 1 − p however many processors there are, and the parallel part takes p / n. Speedup is old time over new
            time:
          </p>
          <Formula>S(n) = 1 / ((1 − p) + p / n).</Formula>
          <p>As n grows, p / n shrinks to 0 and S(n) rises towards 1 / (1 − p) without reaching it. With p = 95%, a thousand cores give a speedup below 20.</p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Gene Amdahl made this argument in 1967, at the AFIPS Spring Joint Computer Conference, against relying on many processors instead of one fast one. When clock speeds
          stopped rising, extra transistors went into more cores instead, and Amdahl’s law describes the catch: the extra cores help only the part of a program that has been
          written to use them. In 1988 John Gustafson pointed out the other side: given more processors, people usually solve bigger problems, and the parallel part of a bigger
          problem is often a bigger fraction of it.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The other place transistors have gone is specialisation. A graphics processor (turn on graphics processors in the first demo) has thousands of simple cores that run the
          same instruction on different data, which suits graphics and the matrix arithmetic of machine learning. Phones contain dedicated blocks for video, images and neural
          networks, and data centres use custom accelerators. A circuit built for one job does it with far less energy per operation than a general-purpose core. None of this
          changes what can be computed in principle, and hardware speedups are constant factors: for an algorithm whose running time grows exponentially, doubling the speed adds
          only a little to the size of problem it can handle in a given time (see <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>
          ).
        </p>
        <DeepDive title="Is Moore’s law over?" accentColor="purple">
          <p>
            Transistor counts on the largest chips are still growing, though the doubling has slowed. The cost per transistor, which was the heart of Moore’s original observation,
            has fallen more slowly at recent process generations than it once did, and the names of processes (such as “3 nanometres”) no longer correspond to any physical length
            on the chip. Much of the recent growth comes from building transistors in three dimensions, from stacking and packaging several dies together, and from bigger dies. Fit
            the last fifteen years in the first demo and compare with the decades before.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            Moore predicted in 1965 that component counts would double every year, and in 1975 revised it to about every two years. Real chips fit the second remarkably well.
          </li>
          <li>
            An exponential is a straight line on a log scale; the doubling time is one over the slope of log<sub>2</sub> of the count against time.
          </li>
          <li>
            Dennard scaling (1974) made each smaller transistor faster at the same power per area. It ended in the mid-2000s when voltages stopped falling, and clock speeds
            flattened.
          </li>
          <li>Extra transistors went into more cores and specialised hardware. Amdahl’s law limits multicore speedup to 1 / (1 − p), set by the serial part of the program.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/switches-and-transistors" className={LINK}>
            Switches and Transistors
          </Link>{' '}
          for what is being counted, <ModuleLink href="/linear-algebra/least-squares">Linear Algebra</ModuleLink> for the fit,{' '}
          <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for the physics of heat and information, and{' '}
          <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for what faster hardware cannot change.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Data: transistor counts, a selection of chips, from the Wikipedia article{' '}
          <a href="https://en.wikipedia.org/w/index.php?title=Transistor_count&oldid=1389280420" className="underline" target="_blank" rel="noopener noreferrer">
            “Transistor count”
          </a>{' '}
          (revision of 2 December 2026), Wikipedia contributors,{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="underline" target="_blank" rel="noopener noreferrer">
            CC BY-SA 4.0
          </a>
          . Clock frequency and power, rounded to four significant figures, from Karl Rupp,{' '}
          <a href="https://github.com/karlrupp/microprocessor-trend-data" className="underline" target="_blank" rel="noopener noreferrer">
            “Microprocessor Trend Data”
          </a>
          ,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="underline" target="_blank" rel="noopener noreferrer">
            CC BY 4.0
          </a>
          , with data to 2010 collected by M. Horowitz, F. Labonte, O. Shacham, K. Olukotun, L. Hammond and C. Batten. Intel gives 2,300 transistors for the 4004; the Wikipedia
          table gives 2,250.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
