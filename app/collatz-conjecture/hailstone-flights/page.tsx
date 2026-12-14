import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RecordScanner } from '@/components/CollatzConjecture/HailstoneFlights/RecordScanner';
import { BandedScatter } from '@/components/CollatzConjecture/HailstoneFlights/BandedScatter';
import { StoppingTimes } from '@/components/CollatzConjecture/HailstoneFlights/StoppingTimes';

export const metadata: Metadata = {
  title: 'Hailstone Flights | The Collatz Conjecture | MathAtlas',
  description:
    'Stopping times, heights and peaks computed live: delay and peak records recomputed in the browser against the published tables, and the banded scatter of stopping times.',
};

const LINK = 'text-module hover:underline';

export default function HailstoneFlightsPage() {
  return (
    <CollatzConjecturePageLayout slug="hailstone-flights">
      <PageHeader title="Hailstone Flights" theme="blue">
        <p>
          Every orbit of the Collatz map rises and falls like a hailstone in a storm cloud before it lands on 1. Two numbers measure a flight: how many steps it takes to reach
          1, and how high it climbs on the way. Scanning all starts in order turns up rare record breakers, and plotting every flight at once shows a pattern nobody has fully
          explained.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Record Breakers"
          theme="blue"
          description={
            <p>
              A delay record is a start that takes more steps to reach 1 than any smaller start; a peak record climbs higher than any smaller start. Scan every start up to a limit you
              choose, as far as ten million, in your browser and compare what it finds, record by record, with the published lists.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <RecordScanner />
        </ClientOnly>
        <DeepDive title="Where the published records come from" accentColor="blue">
          <p>
            The lists bundled here are the OEIS sequences A006877 and A006878 (delay records and their step counts) and A006884 and A006885 (peak records and their peaks),
            retrieved in December 2026. Their b-files draw on Eric Roosendaal’s long-running record tables. The largest delay record listed starts at 14,727,207,461,063,895,711,
            just under 2⁶⁴, and takes 2442 steps. Records this large come from searches that check only the residue classes that could hold a record, the same sieving ideas used
            in{' '}
            <Link href="/collatz-conjecture/checking-by-computer" className={LINK}>
              Checking by Computer
            </Link>
            .
          </p>
          <p>
            Delay records are rare: below ten million there are only 54 of them, counting 1, so the step count of a typical start grows slowly with its size. Peak records grow much faster
            than their starts: the peak of a record breaker has roughly twice as many digits as its start, as the record table above shows live.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Banded Scatter"
          theme="blue"
          description={
            <p>
              Plot the number of steps against the start for every start up to a limit you choose, as far as three million. The points do not form a cloud: they lie on curved bands, and runs of
              consecutive starts land on exactly the same height.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <BandedScatter />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Part of the banding is easy to explain. Doubling a start adds one step, so the points for n, 2n, 4n, … repeat the same shape one level higher each time. And when two
          neighbouring orbits merge after a few steps, the two starts share every step after, so they take the same total. Why the bands have the particular shapes they do is
          not understood. On a log scale the bands straighten and climb steadily, as{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>{' '}
          predicts: about 10.4 steps per unit of ln n.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Clocks on One Flight"
          theme="blue"
          description={
            <p>
              The total stopping time counts steps to reach 1. The stopping time counts steps until the orbit first drops below its start. The second is short for most
              starts and follows simple rules; the first does not.
            </p>
          }
        />
        <ClientOnly minHeight={660}>
          <StoppingTimes />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          accent="blue"
          statement={
            <>
              If every n ≥ 2 has a finite stopping time, the Collatz conjecture is true. Even n have stopping time 1, and n ≡ 1 (mod 4) with n &gt; 1 have stopping time 3.
            </>
          }
        >
          <p>
            Suppose every n ≥ 2 eventually drops below itself, and let m be the least start that never reaches 1. Then m ≥ 2, so its orbit reaches some smaller number, which
            reaches 1 because m was the least start that does not. So m reaches 1 after all, a contradiction.
          </p>
          <p>
            For even n the first step gives n/2 &lt; n. For n = 4k + 1 the steps are 12k + 4, 6k + 2, 3k + 1, and 3k + 1 &lt; 4k + 1 when k ≥ 1.
          </p>
        </TheoremProof>
        <DeepDive title="The stopping time is decided by binary digits" accentColor="blue">
          <p>
            Half of all starts (the even ones) drop after one step and a quarter (n ≡ 1 mod 4) after three. The odd starts n ≡ 3 (mod 16) drop after six steps, n ≡ 11 or 23
            (mod 32) after eight, and so on: each stopping time belongs to a set of residue classes modulo a power of 2, as the histogram’s quickly shrinking bars suggest. The reason is
            that the first k steps of an orbit, odd or even, depend only on n mod 2ᵏ, which{' '}
            <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
              Parity Vectors
            </Link>{' '}
            proves and uses to show that almost every start has a finite stopping time.
          </p>
          <p>
            The total stopping time has no such description: it depends on the whole orbit. The word height is used both for the total stopping time and for the peak in
            different sources; this module says steps to reach 1 and peak. The terms stopping time and total stopping time follow Riho Terras (1976) and Jeffrey Lagarias’s
            1985 survey.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>A flight has a total stopping time (steps to reach 1) and a peak (its highest value). For 27 they are 111 and 9232.</li>
          <li>Delay records and peak records are rare. Recomputed live, they match the published lists (OEIS A006877, A006884) exactly.</li>
          <li>Plotted against n, total stopping times lie on curved bands, and consecutive starts often share exactly the same count.</li>
          <li>The stopping time, steps until the orbit first drops below its start, is 1 for even n and 3 for n ≡ 1 (mod 4), and is fixed by n’s residue mod a power of 2.</li>
          <li>If every start eventually drops below itself, every start reaches 1.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/three-n-plus-one" className={LINK}>
            Three n Plus One
          </Link>{' '}
          for single flights,{' '}
          <Link href="/collatz-conjecture/benford-and-the-statistics-of-orbits" className={LINK}>
            Benford and the Statistics of Orbits
          </Link>{' '}
          for the spread of stopping times, and <ModuleLink href="/statistics/looking-at-data">Statistics: Looking at Data</ModuleLink> for reading scatter plots and histograms.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
