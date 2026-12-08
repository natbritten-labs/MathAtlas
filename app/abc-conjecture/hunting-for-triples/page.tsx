import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HitsBySize } from '@/components/AbcConjecture/Search/HitsBySize';
import { HowTheSearchWorks } from '@/components/AbcConjecture/Search/HowTheSearchWorks';
import { SearchHistory } from '@/components/AbcConjecture/Search/SearchHistory';

export const metadata: Metadata = {
  title: 'Hunting for Triples | abc Conjecture | MathAtlas',
  description:
    'How mathematicians and volunteers searched for abc hits: ABC@Home’s complete count of every hit below 10^18 in six quality bands, the radical-sorted search that skips almost every split, and the history of the 241 good triples.',
};

export default function HuntingForTriplesPage() {
  return (
    <AbcConjecturePageLayout slug="hunting-for-triples">
      <PageHeader title="Hunting for Triples" theme="violet">
        <p>
          A conjecture about all whole numbers cannot be proved by computer, but it can be tested, and the abc conjecture has been tested hard. From
          2006 the ABC@Home project at Leiden ran on volunteers’ computers and by 2011 had listed every hit with c below 10¹⁸: 14,482,065 of them.
          Alongside it, a long hunt for the best triples, the ones of quality above 1.4, has turned up 241, and none has beaten a record set in 1987.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Hits by Size"
          theme="violet"
          description={
            <p>
              The number of hits with c below 10<sup>k</sup>, for k up to 18, counted by quality. Toggle the bands; rings mark the counts your browser
              computes itself up to two million.
            </p>
          }
        />
        <HitsBySize />
        <DeepDive title="Reading the counts" accentColor="violet">
          <p>
            Every band keeps growing, but at very different rates. All hits together grow by about a factor of 5 per decade at first and by less than 2
            from 10¹⁷ to 10¹⁸. The triples of quality above 1.4 grow by only 14 to 17 per decade near the top: 160 of them have c below 10¹⁸.
          </p>
          <p>
            The conjecture predicts that every band above quality 1 eventually stops growing, however slowly it seems to now. Eighteen decades of data
            cannot show that, and the slowing counts fit equally well with very slow growth for ever. What the data can do is rule out simple
            alternatives, and estimates of how many extreme triples to expect are in{' '}
            <Link href="/abc-conjecture/almost-always-true" className="text-module hover:underline">
              Almost Always True
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How the Search Works"
          theme="violet"
          description={
            <p>
              Checking every split a + b = c costs c/2 tries per c. Choose a c and see how few the radical-sorted search needs, and how many it saves over
              every c up to 100,000.
            </p>
          }
        />
        <HowTheSearchWorks />
        <DeepDive title="Searching by radical" accentColor="violet">
          <p>
            A hit needs rad(a)·rad(b)·rad(c) &lt; c, so rad(a)·rad(b) &lt; c/rad(c). Call that bound R. For most c it is below 2 and nothing needs to be
            tried at all. Otherwise one of a and b has radical below √R, and the numbers below c can be listed in order of radical once and for all, so
            the candidates are the first few entries of that list. A sieve gives every radical up to N at once, so the whole search is fast.
          </p>
          <p>
            ABC@Home could not store radicals up to 10¹⁸. Its algorithm, described in Willem Jan Palenstijn’s Leiden PhD thesis (chapter 7),
            organises the search around the possible radicals instead of a stored table, so the work grows far more slowly than the range. The same organisation, run by Jeroen Demeyer in 2007, proved the list of good triples complete up
            to 20 digits.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A History of the Hunt"
          theme="violet"
          description={
            <p>Drag the year to see the good triples (quality above 1.4) known by then, coloured by who found them, with the milestones of the search.</p>
          }
        />
        <SearchHistory />
        <DeepDive title="Sources and dates" accentColor="violet">
          <p>
            The table of 241 good triples is Bart de Smit’s, last updated on 2 March 2019 and read here through the Internet Archive’s copy of October
            2023. The hit counts are the final results published by the Reken mee met ABC project, as tabulated on Wikipedia (retrieved 8
            December 2026). ABC@Home is no longer active; by 2015 it had found 9,345,651 further hits with c between 10¹⁸ and 2⁶³ without completing
            that range.
          </p>
          <p>
            The record has not moved since Eric Reyssat found 2 + 3¹⁰·109 = 23⁵ in 1987. Every demo in this module recomputes the radicals and
            qualities it shows rather than copying them, and the counts your browser finds agree exactly with the published rows it can reach.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>ABC@Home listed every abc hit with c below 10¹⁸ by 2011: 14,482,065, of which 160 have quality above 1.4.</li>
          <li>A hit needs rad(a)·rad(b) &lt; c/rad(c), so a search sorted by radical can skip almost every split.</li>
          <li>241 triples with quality above 1.4 are known, and the list is complete up to 20 digits.</li>
          <li>Reyssat’s quality 1.6299 from 1987 is still the record; data can test the conjecture but never prove it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/quality-and-hits" className="text-module hover:underline">
            Quality and Hits
          </Link>{' '}
          for the live hit finder and the record table, and{' '}
          <Link href="/abc-conjecture/almost-always-true" className="text-module hover:underline">
            Almost Always True
          </Link>{' '}
          for why the conjecture holds for almost all triples.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
