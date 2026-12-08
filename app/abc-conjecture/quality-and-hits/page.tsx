import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HitFinder } from '@/components/AbcConjecture/Hits/HitFinder';
import { QualityScatter } from '@/components/AbcConjecture/Hits/QualityScatter';
import { RecordTable } from '@/components/AbcConjecture/Hits/RecordTable';

export const metadata: Metadata = {
  title: 'Quality and Hits | abc Conjecture | MathAtlas',
  description:
    'A hit is an abc triple with rad(abc) < c, and its quality is log c / log rad(abc). Find every hit up to two million live in the browser, plot qualities against size, and browse the 241 known triples of quality above 1.4 with every radical recomputed.',
};

export default function QualityAndHitsPage() {
  return (
    <AbcConjecturePageLayout slug="quality-and-hits">
      <PageHeader title="Quality and Hits" theme="violet">
        <p>
          Call a triple a <strong>hit</strong> when rad(abc) &lt; c. To say how good a hit is, compare the sizes on a logarithmic scale: the{' '}
          <strong>quality</strong> is q = log c / log rad(abc), so c = rad(abc)<sup>q</sup>. Hits are exactly the triples with q &gt; 1, and the abc
          conjecture says that for every ε &gt; 0 only finitely many have q &gt; 1 + ε. The best quality anyone has found, after decades of searching,
          is 1.6299.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Find Every Hit"
          theme="violet"
          description={
            <p>
              Choose N and search every c up to it, in your browser. The table lists the hits found so far, best quality first; select one to see its
              factorisations.
            </p>
          }
        />
        <HitFinder />
        <DeepDive title="The first hits" accentColor="violet">
          <p>
            The smallest hit is 1 + 8 = 9: rad(1·8·9) = 6. Below 100 there are six: 1 + 8 = 9, 5 + 27 = 32, 1 + 48 = 49, 1 + 63 = 64, 1 + 80 = 81 and
            32 + 49 = 81. Below 10⁵ there are 418, the number in the complete enumeration by ABC@Home, and the search here finds the same 418.
          </p>
          <p>
            Many hits have a = 1, since then only b and c need small radicals, and many come from powers: 1 + 80 = 81 is 1 + 2⁴·5 = 3⁴. Benne de
            Weger’s 1 + 2·3⁷ = 5⁴·7 (1988), with quality 1.5679, is the best triple with c below 10⁵ and the fifth best known of any size.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Quality Against Size"
          theme="violet"
          description={
            <p>
              Every hit found live, as a green dot, and the 241 known triples of quality above 1.4, in orange, at their quality and number of digits.
              Point at a dot to read it.
            </p>
          }
        />
        <QualityScatter />
        <DeepDive title="What the picture suggests" accentColor="violet">
          <p>
            Nearly all hits have quality below 1.2, and the best ones are scattered without any visible trend upwards as c grows. That is what the
            conjecture predicts: above any line q = 1 + ε, the dots should eventually stop. Reyssat’s 1.6299 (1987) has stood for almost forty years,
            through searches that covered every c below 10¹⁸ and found all good triples with up to 20 digits.
          </p>
          <p>
            The conjecture predicts more than finiteness. Robert, Stewart and Tenenbaum (2014) proposed a precise refinement, that c is less than
            rad(abc)·exp((4√3 + o(1))·√(log k / log log k)) with k = rad(abc), and conversely that triples exceeding a slightly smaller bound occur
            infinitely often. Constructions of such triples are in{' '}
            <Link href="/abc-conjecture/what-is-proved" className="text-module hover:underline">
              What Is Proved
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Record Table"
          theme="violet"
          description={
            <p>
              The 241 known abc triples with quality above 1.4, from Bart de Smit’s list. Sort them, page through, and select one: its radical and quality
              are recomputed from scratch.
            </p>
          }
        />
        <RecordTable />
        <DeepDive title="Who found them, and how" accentColor="violet">
          <p>
            The first good triples were found in the 1980s: Eric Reyssat’s record and Benne de Weger’s triples, some
            from his work on S-unit equations with lattice reduction. Abderrahmane Nitaj, alone or with others, is credited with 100 of the 241, all dated 1993. Jerzy Browkin and Juliusz Brzeziński, Tim Dokchitser, Traugott Schulmeiss and others followed; Frank Rubin found half of
            the 62 with more than 20 digits.
          </p>
          <p>
            Bart de Smit at Leiden maintains the list. Jeroen Demeyer’s run of the ABC@Home algorithm in 2007 showed that it is complete up to 20
            digits, so any new good triple must be larger. The search itself is the subject of{' '}
            <Link href="/abc-conjecture/hunting-for-triples" className="text-module hover:underline">
              Hunting for Triples
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A hit is a triple with rad(abc) &lt; c; its quality is q = log c / log rad(abc), so hits are the triples with q &gt; 1.</li>
          <li>Hits are rare but endless: 418 with c below 10⁵, 14,482,065 below 10¹⁸.</li>
          <li>The best known quality is 1.6299, Reyssat’s 2 + 3¹⁰·109 = 23⁵ from 1987; only 241 triples are known with q &gt; 1.4.</li>
          <li>The conjecture says that above every line q = 1 + ε there are only finitely many triples.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/infinitely-many-hits" className="text-module hover:underline">
            Infinitely Many Hits
          </Link>{' '}
          for a family of hits that never ends,{' '}
          <Link href="/abc-conjecture/hunting-for-triples" className="text-module hover:underline">
            Hunting for Triples
          </Link>{' '}
          for how the search works, and{' '}
          <Link href="/abc-conjecture/fermat-from-abc" className="text-module hover:underline">
            Fermat from abc
          </Link>{' '}
          for what a bound on quality would prove.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
