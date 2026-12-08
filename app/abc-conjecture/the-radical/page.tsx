import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RadicalSieve } from '@/components/AbcConjecture/Radical/RadicalSieve';
import { PowerfulNumbers } from '@/components/AbcConjecture/Radical/PowerfulNumbers';
import { RadRatio } from '@/components/AbcConjecture/Radical/RadRatio';

export const metadata: Metadata = {
  title: 'The Radical | abc Conjecture | MathAtlas',
  description:
    'rad(n), the product of the distinct primes dividing n: an animated radical sieve, the powerful numbers where rad(n) is smallest and the Pell equations behind consecutive pairs, and the distribution of rad(n)/n with its limits 6/π² and 0.7044.',
};

export default function TheRadicalPage() {
  return (
    <AbcConjecturePageLayout slug="the-radical">
      <PageHeader title="The Radical" theme="violet">
        <p>
          The radical of a number keeps its primes and forgets their exponents: rad(72) = rad(2³·3²) = 2·3 = 6. It is the squarefree kernel of n, the
          largest squarefree number dividing it. For most numbers it is most of the number. The abc conjecture is about the rare cases where it is
          not, in three numbers at once.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Sieve for the Radical"
          theme="violet"
          description={
            <p>
              Start every number at 1. Each prime p then multiplies all of its multiples by p, once. Step through the primes and watch the grid fill in; the
              shade of a cell is rad(n)/n.
            </p>
          }
        />
        <RadicalSieve />
        <DeepDive title="Computing radicals" accentColor="violet">
          <p>
            The sieve computes rad(n) for every n up to N in about N·log log N steps, the same cost as the sieve of Eratosthenes. The abc demos in this
            module use it to find hits up to two million in a fraction of a second; see{' '}
            <Link href="/abc-conjecture/hunting-for-triples" className="text-module hover:underline">
              Hunting for Triples
            </Link>
            .
          </p>
          <p>
            For a single large number there is no shortcut: computing rad(n) is as hard as deciding whether n is squarefree, and no method is known that
            does that without, in effect, factoring n. This is one reason the abc conjecture is hard to test far out. The record triples, with c up to 10²⁸
            or so, are checked here by factoring with Pollard’s rho method.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Powerful Numbers"
          theme="violet"
          description={
            <p>
              A number is powerful when every prime in it appears at least squared, so rad(n) ≤ √n. Count them up to N against √N, and find the
              consecutive pairs.
            </p>
          }
        />
        <PowerfulNumbers />
        <DeepDive title="Squares times cubes, and Pell" accentColor="violet">
          <p>
            Every powerful number can be written uniquely as a²b³ with b squarefree, which gives the count: summing √(N/b³) over squarefree b gives
            (ζ(3/2)/ζ(3))·√N ≈ 2.173·√N (Erdős and Szekeres, 1935). Paul Bateman and Emil Grosswald (1958) found the next term,
            (ζ(2/3)/ζ(2))·N<sup>1/3</sup> ≈ −1.488·N<sup>1/3</sup>.
          </p>
          <p>
            Consecutive powerful numbers come from Pell equations. Any solution of x² − 2y² = 1 makes x² and 2y² consecutive, and since y is always even,
            2y² is powerful: 9 and 8, 289 and 288, 9801 and 9800, and infinitely many more. Each pair gives an abc triple 1 + n = n + 1, and it is always a
            hit, since rad(n)·rad(n + 1) ≤ √n·√(n + 1) &lt; n + 1, though the quality this guarantees is only just above 1. Erdős conjectured that three consecutive powerful numbers never occur; the abc conjecture
            would allow at most finitely many. More close powers are in{' '}
            <Link href="/abc-conjecture/powers-side-by-side" className="text-module hover:underline">
              Powers Side by Side
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Big Is the Radical?"
          theme="violet"
          description={
            <p>The distribution of rad(n)/n for every n up to N, with the proportion of squarefree numbers and the average ratio.</p>
          }
        />
        <RadRatio />
        <DeepDive title="Densities" accentColor="violet">
          <p>
            A number is squarefree when no p² divides it. The chance of avoiding p² is 1 − 1/p², and the product over all primes is 1/ζ(2) = 6/π² ≈
            0.6079. rad(n)/n is a multiplicative function, equal to p<sup>1−k</sup> on p<sup>k</sup>, and its average is the Euler product ∏(1 −
            1/(p(p + 1))) ≈ 0.7044.
          </p>
          <p>
            Small radicals are rare in a precise sense. An estimate of Nicolaas de Bruijn says that at most x<sup>λ+ε</sup> of the numbers n ≤ x have
            rad(n) ≤ x<sup>λ</sup>, for any fixed λ &lt; 1 and ε &gt; 0 once x is large. That estimate is the starting point for counting exceptional abc triples: see{' '}
            <Link href="/abc-conjecture/almost-always-true" className="text-module hover:underline">
              Almost Always True
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>rad(n) is the product of the distinct primes of n; rad(n) = n exactly when n is squarefree.</li>
          <li>A sieve computes every rad(n) up to N at once; for one large n, finding rad(n) needs factoring.</li>
          <li>Powerful numbers, with rad(n) ≤ √n, number about 2.17·√N, and Pell equations give infinitely many consecutive pairs.</li>
          <li>About 61% of numbers are squarefree, and rad(n)/n averages 0.7044: small radicals are the exception.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/a-plus-b-equals-c" className="text-module hover:underline">
            a + b = c
          </Link>{' '}
          for the conjecture itself,{' '}
          <Link href="/abc-conjecture/quality-and-hits" className="text-module hover:underline">
            Quality and Hits
          </Link>{' '}
          for triples whose radical is smaller than c, and the Number Theory module for the sieve of Eratosthenes and the zeta function.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
