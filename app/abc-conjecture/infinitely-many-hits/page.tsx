import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DoubleTheExponent } from '@/components/AbcConjecture/Infinite/DoubleTheExponent';
import { WhyEpsilon } from '@/components/AbcConjecture/Infinite/WhyEpsilon';
import { FactorTree } from '@/components/AbcConjecture/Infinite/FactorTree';

export const metadata: Metadata = {
  title: 'Infinitely Many Hits | abc Conjecture | MathAtlas',
  description:
    'The family 1 + (x^(2^k) − 1) = x^(2^k) gives a hit for every k (for x = 5, from k = 2), with c/rad(abc) growing without bound, which is why the abc conjecture needs its ε. Double the exponent, watch the quality fall towards 1, and factor the tree of x^(2^j) + 1.',
};

export default function InfinitelyManyHitsPage() {
  return (
    <AbcConjecturePageLayout slug="infinitely-many-hits">
      <PageHeader title="Infinitely Many Hits" theme="violet">
        <p>
          The simplest guess would be rad(abc) &gt; c for every triple, or at least c &lt; K·rad(abc) for some fixed K. Both are false, and an
          argument a few lines long shows it: take a = 1 and c = 3<sup>2<sup>k</sup></sup>, and the power of 2 hidden in b grows with every
          squaring. That is why the abc conjecture is stated with an exponent 1 + ε, and why the ε cannot be dropped.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Double the Exponent"
          theme="violet"
          description={
            <p>
              Choose x and k. The triple is 1 + (x<sup>2<sup>k</sup></sup> − 1) = x<sup>2<sup>k</sup></sup>; each step of k squares c, and b picks up
              one more factor of 2.
            </p>
          }
        />
        <DoubleTheExponent />
        <DeepDive title="The power of 2 in b" accentColor="violet">
          <p>
            For odd x, write b = x<sup>2<sup>k</sup></sup> − 1 = (x − 1)(x + 1)(x² + 1)(x⁴ + 1)···(x<sup>2<sup>k−1</sup></sup> + 1). An odd square is 1 more
            than a multiple of 8, so every factor x<sup>2<sup>j</sup></sup> + 1 with j ≥ 1 is 2 times an odd number. Counting the 2s gives the
            lifting-the-exponent formula: the power of 2 dividing b is 2 to the v(x − 1) + v(x + 1) + k − 1, where v(n) is the exponent of 2 in n. For
            x = 3 that is 2<sup>k+2</sup>.
          </p>
          <p>
            Since rad(b) counts that 2 only once, rad(b) ≤ 2b/2<sup>k+2</sup>, and so rad(abc) = 3·rad(b) ≤ 3b/2<sup>k+1</sup> &lt; c. From k = 1,
            8 + 1 = 9, every member is a hit, and c/rad(abc) is at least 2<sup>k+1</sup>/3, which passes any constant K you name.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why the Conjecture Needs ε"
          theme="violet"
          description={
            <p>
              Two views of the same family for x = 3. Above, the quality, which falls towards 1; below, c/rad(abc) against k with a constant K that it soon passes.
            </p>
          }
        />
        <WhyEpsilon />
        <DeepDive title="Ratio up, quality down" accentColor="violet">
          <p>
            c/rad(abc) grows like 2<sup>k</sup>, but c = 3<sup>2<sup>k</sup></sup> grows doubly exponentially. On a logarithmic scale the gain is
            tiny. The quality the construction guarantees, log c / log(3b/2<sup>k+1</sup>), is about 2<sup>k</sup>·log 3 divided by 2<sup>k</sup>·log 3 − (k + 1)·log 2, which tends to 1. The true quality is higher only if the odd part of b happens to have repeated primes; the conjecture predicts it too tends to 1.
          </p>
          <p>
            Can one do better? Stewart and Tijdeman (1986) built infinitely many triples whose ratio c/rad(abc) is at least exp(C·√(log rad)/log log rad) for a constant C, far faster than any power of log rad; later work improved C. All of these still have quality tending to 1.
            The details are in{' '}
            <Link href="/abc-conjecture/what-is-proved" className="text-module hover:underline">
              What Is Proved
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Factor Tree"
          theme="violet"
          description={
            <p>
              The factors of b = x<sup>2<sup>k</sup></sup> − 1, one per squaring, each factorised. Every factor brings one more 2 and some new odd
              primes.
            </p>
          }
        />
        <FactorTree />
        <DeepDive title="New primes at every step" accentColor="violet">
          <p>
            Two factors x<sup>2<sup>i</sup></sup> + 1 and x<sup>2<sup>j</sup></sup> + 1 with i &lt; j share no odd prime: x<sup>2<sup>j</sup></sup> − 1 is a
            multiple of x<sup>2<sup>i</sup></sup> + 1, so any common divisor also divides their difference, 2. This is the argument that Fermat numbers
            2<sup>2<sup>n</sup></sup> + 1 are pairwise coprime, the basis of a classical proof that there are infinitely many primes.
          </p>
          <p>
            The odd part of each factor is close to the factor itself, and usually squarefree, so it contributes nearly its full size to rad(b). Only the
            repeated 2s are saved. Factoring the large members is real work: x<sup>2<sup>j</sup></sup> + 1 for j around 8 has over a hundred digits,
            and the demo factors what it can within a budget and bounds the rest.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>1 + (3<sup>2<sup>k</sup></sup> − 1) = 3<sup>2<sup>k</sup></sup> is a hit for every k ≥ 1: b is divisible by 2<sup>k+2</sup>.</li>
          <li>c/rad(abc) is at least 2<sup>k+1</sup>/3, so no bound c &lt; K·rad(abc) can hold; the conjecture needs the exponent 1 + ε.</li>
          <li>The quality these hits are guaranteed falls towards 1, so they are consistent with the conjecture.</li>
          <li>Each squaring adds one factor x<sup>2<sup>j</sup></sup> + 1, which brings one more 2 and new odd primes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/quality-and-hits" className="text-module hover:underline">
            Quality and Hits
          </Link>{' '}
          for measuring hits,{' '}
          <Link href="/abc-conjecture/what-is-proved" className="text-module hover:underline">
            What Is Proved
          </Link>{' '}
          for the best constructions known, and{' '}
          <Link href="/abc-conjecture/a-plus-b-equals-c" className="text-module hover:underline">
            a + b = c
          </Link>{' '}
          for the statement.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
