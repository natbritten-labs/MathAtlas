import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TripleExplorer } from '@/components/AbcConjecture/Statement/TripleExplorer';
import { SmallPrimesBigPrime } from '@/components/AbcConjecture/Statement/SmallPrimesBigPrime';
import { EverySplit } from '@/components/AbcConjecture/Statement/EverySplit';

export const metadata: Metadata = {
  title: 'a + b = c | abc Conjecture | MathAtlas',
  description:
    'The abc conjecture stated through examples: add two coprime numbers, factor all three with every prime in colour, compare rad(abc) with c, see why sums of small primes almost always bring in a large new prime, and try every split of one c.',
};

export default function APlusBEqualsCPage() {
  return (
    <AbcConjecturePageLayout slug="a-plus-b-equals-c">
      <PageHeader title="a + b = c" theme="violet">
        <p>
          Adding and multiplying are the two oldest operations in arithmetic, and they barely talk to each other. Knowing the prime factors of a and b
          tells you almost nothing about the prime factors of a + b. The abc conjecture, stated by Joseph Oesterlé and David Masser in 1985, turns that
          impression into a precise statement, and it would settle a long list of famous problems at once.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Three Numbers and Their Primes"
          theme="violet"
          description={
            <p>
              Choose a and b, or a preset. c is their sum. Each number is factorised, every prime in its own colour, and the product of the distinct
              primes, rad(abc), is set beside c.
            </p>
          }
        />
        <TripleExplorer />
        <DeepDive title="The statement" accentColor="violet">
          <p>
            An <strong>abc triple</strong> is three positive whole numbers a, b, c with a + b = c and no prime dividing all of them (for a sum, that is the
            same as a and b being coprime, and then a, b, c are pairwise coprime). The <strong>radical</strong> rad(n) is the product of the distinct
            primes dividing n, so rad(abc) = rad(a)·rad(b)·rad(c).
          </p>
          <p>
            <strong>The abc conjecture.</strong> For every ε &gt; 0 there are only finitely many abc triples with c &gt; rad(abc)<sup>1+ε</sup>.
            Equivalently, for every ε &gt; 0 there is a constant K<sub>ε</sub> with c &lt; K<sub>ε</sub>·rad(abc)<sup>1+ε</sup> for all triples. The ε
            cannot be removed: the lesson{' '}
            <Link href="/abc-conjecture/infinitely-many-hits" className="text-module hover:underline">
              Infinitely Many Hits
            </Link>{' '}
            builds triples where c/rad(abc) is as large as you like.
          </p>
          <p>
            The two found it from different directions: Oesterlé from Szpiro’s conjecture about elliptic curves (see{' '}
            <Link href="/abc-conjecture/szpiro-and-the-frey-curve" className="text-module hover:underline">
              Szpiro and the Frey Curve
            </Link>
            ), and Masser from the analogy with polynomials, where the statement had already been proved, by Stothers in 1981 and independently by Mason
            in 1983. That theorem is the model for everything: see{' '}
            <Link href="/abc-conjecture/polynomials-mason-stothers" className="text-module hover:underline">
              The Theorem for Polynomials
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Small Primes In, a Big Prime Out"
          theme="violet"
          description={
            <p>
              Every cell is a sum 2<sup>i</sup> + 3<sup>j</sup>, shaded by how much of it is a single prime that neither summand had. Tap a cell to factor
              it.
            </p>
          }
        />
        <SmallPrimesBigPrime />
        <DeepDive title="S-unit equations" accentColor="violet">
          <p>
            Fix a finite set of primes S and ask for solutions of a + b = c with a, b, c all built from primes in S. Kurt Mahler proved in 1933 that there
            are only finitely many; Alan Baker’s theory of linear forms in logarithms (1966 onwards) made the bound effective, so for any given S the
            solutions can be listed by computer. For S = {'{2, 3, 5, 7}'} the grid above shows the ones of the form 2<sup>i</sup> + 3<sup>j</sup>.
          </p>
          <p>
            The abc conjecture is a far stronger, uniform version. It does not fix the primes. It says that whatever primes appear, their product cannot be
            much smaller than c, except finitely often for each ε. The best unconditional results, which come from Baker’s method, are much weaker: see{' '}
            <Link href="/abc-conjecture/what-is-proved" className="text-module hover:underline">
              What Is Proved
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One c, Every Split"
          theme="violet"
          description={
            <p>
              Fix c and try every coprime way of writing it as a + b. Each dot is one split, at height rad(abc)/c on a log scale: below the green line is a
              hit, where rad(abc) &lt; c.
            </p>
          }
        />
        <EverySplit />
        <DeepDive title="Why c has to be special" accentColor="violet">
          <p>
            Since rad(abc) = rad(a)·rad(b)·rad(c) and rad(b) ≥ 2 whenever b ≥ 2, a hit needs c/rad(c) &gt; 2: c must have a large repeated part, like a
            high power of a small prime. For squarefree c, three in five of all numbers, no split can work. Powers such as 2¹¹, 3⁸ and 5⁶ give the
            most room, and even then only a handful of splits, with a and b themselves full of repeated small primes, fall below the line.
          </p>
          <p>
            Hits exist in every range (there are 14,482,065 of them with c below 10¹⁸), but they are a vanishing proportion of all triples. The lesson{' '}
            <Link href="/abc-conjecture/almost-always-true" className="text-module hover:underline">
              Almost Always True
            </Link>{' '}
            counts how rare the extreme ones are.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>An abc triple is a + b = c with a and b coprime; rad(abc) is the product of the distinct primes dividing abc.</li>
          <li>Usually rad(abc) is much larger than c. A hit, rad(abc) &lt; c, needs all three numbers built from repeated small primes.</li>
          <li>The abc conjecture (Oesterlé and Masser, 1985): for each ε &gt; 0, c &gt; rad(abc)<sup>1+ε</sup> for only finitely many triples.</li>
          <li>Sums of numbers made of small primes almost always contain a large new prime.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/the-radical" className="text-module hover:underline">
            The Radical
          </Link>{' '}
          for rad(n) itself,{' '}
          <Link href="/abc-conjecture/quality-and-hits" className="text-module hover:underline">
            Quality and Hits
          </Link>{' '}
          for measuring how good a triple is, and the Number Theory module for primes and factoring.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
