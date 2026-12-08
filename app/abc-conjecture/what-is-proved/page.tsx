import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProvedBoundsPlot } from '@/components/AbcConjecture/Bounds/ProvedBoundsPlot';
import { LowerBoundPlot } from '@/components/AbcConjecture/Bounds/LowerBoundPlot';
import { SUnitSearch } from '@/components/AbcConjecture/Bounds/SUnitSearch';

export const metadata: Metadata = {
  title: 'What Is Proved | abc Conjecture | MathAtlas',
  description:
    'The unconditional abc bounds of Stewart and Tijdeman (1986) and Stewart and Yu (1991, 2001) plotted against every hit and record triple, the constructions showing c can exceed rad(abc) by more than any constant factor, and a live search of S-unit equations, where Baker’s method began.',
};

const LINK = 'text-module hover:underline';

export default function WhatIsProvedPage() {
  return (
    <AbcConjecturePageLayout slug="what-is-proved">
      <PageHeader title="What Is Proved" theme="violet">
        <p>
          The abc conjecture asks for c to be at most a little more than rad(abc). What has actually been proved is that c is at most an exponential of a power of
          rad(abc): Cameron Stewart and Robert Tijdeman in 1986, then Stewart and Kunrui Yu in 1991 and 2001. In the other direction, Stewart and Tijdeman showed that
          c can beat rad(abc) by more than any constant factor, which is why the conjecture needs its ε. Between the two lies an enormous gap, and this lesson draws it
          to scale.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Proved Bounds Against the Data"
          theme="violet"
          description={
            <p>
              Each proved bound says how many digits c may have for a given rad(abc). Slide the radical, set the unknown constant, and compare with what the
              conjecture allows and with every triple anyone has found.
            </p>
          }
        />
        <ProvedBoundsPlot />
        <DeepDive title="Linear forms in logarithms" accentColor="violet">
          <p>
            <strong>The three bounds.</strong> Stewart and Tijdeman (Monatshefte für Mathematik, 1986) proved c &lt; exp(K₁ · rad(abc)<sup>15</sup>). Stewart and Yu
            improved the exponent to 2/3 + ε (Mathematische Annalen, 1991) and then to c &lt; exp(K₃ · rad(abc)<sup>1/3</sup> · (log rad(abc))³) (Duke Mathematical
            Journal, 2001). The constants are effective: they could be written down, which is more than the conjecture itself provides.
          </p>
          <p>
            <strong>Where they come from.</strong> If a prime p divides c to a high power, then a + b is very close to 0 in the p-adic sense, so a/(−b) is very close
            to 1, and the p-adic logarithm of a/(−b), a linear combination of logarithms of the primes in a and b with whole-number coefficients, is tiny. Alan
            Baker’s theory of linear forms in logarithms (from 1966, with p-adic versions by Kunrui Yu and others) gives lower bounds for such combinations in terms
            of the primes involved and the size of the coefficients. Played off against each other prime by prime, the two facts limit how high a power of each
            prime can divide c, and that bounds c by an exponential in the radical. The exponential loss is built into the method, and nobody knows how to get a
            polynomial bound this way.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Far Above the Radical"
          theme="violet"
          description={
            <p>
              Plot log(c/rad(abc)) against √(log c)/log log c for the hits and the record triples. The theorems of Stewart–Tijdeman and Bright are straight
              lines here, crossed infinitely often.
            </p>
          }
        />
        <LowerBoundPlot />
        <DeepDive title="Building triples with a small radical" accentColor="violet">
          <p>
            <strong>The theorem.</strong> Stewart and Tijdeman (1986) proved that for every k &lt; 4 there are infinitely many coprime triples with c &gt; rad(abc) ·
            exp(k·√(log c)/log log c). Machiel van Frankenhuysen (Journal of Number Theory, 2000) raised the constant to k = 6.068, and Curtis Bright (Canadian Mathematical Bulletin, 2024) to k = 6.563. In particular c/rad(abc) is
            unbounded, so c &lt; K·rad(abc) fails for every constant K, and the exponent 1 + ε in the conjecture cannot be lowered to 1.
          </p>
          <p>
            <strong>The idea, roughly.</strong> Take many numbers built only from the first few primes, all of about the same size. There are so many of them that,
            by the pigeonhole principle, two must agree modulo a large power of a prime, and then their difference is divisible by that large power. The two numbers
            and their difference, after removing common factors, form a triple whose radical is much smaller than c. How many such numbers there are is what
            produces the √(log c)/log log c. The simpler construction 1 + (3<sup>2<sup>k</sup></sup> − 1) = 3<sup>2<sup>k</sup></sup> gives only a factor of about
            2<sup>k</sup>, which is log c to a fixed power; see{' '}
            <Link href="/abc-conjecture/infinitely-many-hits" className={LINK}>
              Infinitely Many Hits
            </Link>
            .
          </p>
          <p>
            <strong>What is believed.</strong> Olivier Robert, Cameron Stewart and Gérald Tenenbaum (2014) conjectured that the true size of the largest possible c
            for a given radical k is about k·exp(4√(3 log k / log log k)), with lower-order corrections. That is still far below k<sup>1+ε</sup> for any fixed ε.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When the Primes Are Fixed"
          theme="violet"
          description={
            <p>
              Choose a set of primes S and find every coprime a + b = c with all three made only of primes in S. Raise the limit and watch the list stop growing.
            </p>
          }
        />
        <SUnitSearch />
        <DeepDive title="S-unit equations and effective finiteness" accentColor="violet">
          <p>
            <strong>Finitely many.</strong> An equation a + b = c with a, b, c built from a fixed finite set of primes S is an S-unit equation. Carl Ludwig Siegel and
            Kurt Mahler showed in the 1920s and 1930s that it has finitely many solutions, but their proofs gave no way to find them all. Baker’s method does: it
            bounds the exponents, and a computer search below the bound, sharpened by lattice reduction, lists every solution. Benne de Weger, who found several of
            the record abc triples, solved such equations completely for small sets of primes in the 1980s.
          </p>
          <p>
            <strong>Why it matters for abc.</strong> For an S-unit solution, rad(abc) divides the product of the primes in S, so the radical is bounded and c can be
            as large as it likes only if the conjecture is false. Baker’s method shows c is bounded, effectively, for each S; the abc conjecture would say the bound
            is only a little more than the product of S. The proved bounds in the first demo are the same method run with the set of primes allowed to vary.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Proved: c &lt; exp(K · rad<sup>1/3</sup> · (log rad)³) (Stewart and Yu, 2001), after rad<sup>15</sup> (Stewart–Tijdeman, 1986) and rad<sup>2/3+ε</sup> (Stewart–Yu, 1991).</li>
          <li>Conjectured: c &lt; K<sub>ε</sub> · rad<sup>1+ε</sup>. The gap between an exponential and a power is enormous, and every known triple sits near the conjecture.</li>
          <li>c/rad(abc) is unbounded: infinitely many triples beat rad(abc) by exp(k·√(log c)/log log c), k up to 6.563 (Bright, 2024).</li>
          <li>The proofs use Baker’s linear forms in logarithms, which also solve S-unit equations completely for any fixed set of primes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/infinitely-many-hits" className={LINK}>
            Infinitely Many Hits
          </Link>{' '}
          for the simplest family of hits,{' '}
          <Link href="/abc-conjecture/almost-always-true" className={LINK}>
            Almost Always True
          </Link>{' '}
          for what is proved about most triples, and the{' '}
          <Link href="/p-adic-numbers" className={LINK}>
            p-adic Numbers
          </Link>{' '}
          module for p-adic closeness.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
