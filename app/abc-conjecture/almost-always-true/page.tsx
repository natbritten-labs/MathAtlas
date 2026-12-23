import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CountTheExceptions } from '@/components/AbcConjecture/Exceptional/CountTheExceptions';
import { ExponentLadder } from '@/components/AbcConjecture/Exceptional/ExponentLadder';
import { AlmostAlways } from '@/components/AbcConjecture/Exceptional/AlmostAlways';

export const metadata: Metadata = {
  title: 'Almost Always True | abc Conjecture | MathAtlas',
  description:
    'The exceptional set of the abc conjecture: count the triples with rad(abc) < c^(1−ε) live, set them against de Bruijn’s classical bound X^(2/3) and the power savings of Browning, Lichtman and Teräväinen (2024), Bernert and Li (2025) and their merged paper (2026), and see why a random triple is never a hit.',
};

const LINK = 'text-module hover:underline';

export default function AlmostAlwaysTruePage() {
  return (
    <AbcConjecturePageLayout slug="almost-always-true">
      <PageHeader title="Almost Always True" theme="violet">
        <p>
          The abc conjecture says that for each ε &gt; 0 only finitely many triples have rad(abc) &lt; c<sup>1−ε</sup>. Without using abc itself, nobody can prove finitely many. What can
          be proved is that there are few: among the roughly X² coprime triples with c ≤ X, the exceptions number at most about X<sup>2/3</sup>, a classical
          count, and since 2024 a run of papers has pushed that exponent down to 0.6. In that sense the conjecture is true almost always. These are preprints
          from 2024 to 2026, cited by arXiv number and date.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Count the Exceptions"
          theme="violet"
          description={
            <p>
              Choose ε and count, live, every triple with c ≤ X and rad(abc) &lt; c<sup>1−ε</sup>. The curve is the count for every X at once, on log scales,
              so its slope is the exponent of growth. Compare it with the slopes the theorems allow.
            </p>
          }
        />
        <CountTheExceptions />
        <DeepDive title="Why few triples can have a small radical" accentColor="violet">
          <p>
            <strong>The classical count.</strong> If rad(abc) &lt; c<sup>λ</sup> with c ≤ X, then each of a, b and c has a small radical too. N. G. de Bruijn
            counted the numbers up to x whose radical is at most x<sup>λ</sup>: there are at most x<sup>λ+ε</sup> of them, so numbers with small radicals are
            rare. Choosing a and b from such sparse sets, and asking that c = a + b also be one, gives at most X<sup>2λ/3+ε</sup> exceptional triples. At λ
            = 1 that is X<sup>2/3</sup>, the bound Jared Duker Lichtman presents with an elementary proof in “The abc conjecture is true almost always”
            (arXiv 2505.13991, May 2025).
          </p>
          <p>
            <strong>The power savings.</strong> Tim Browning, Jared Duker Lichtman and Joni Teräväinen (arXiv 2410.12234, October 2024) were the first to beat
            the classical exponent, with X<sup>33/50</sup> for rad(abc) &lt; c<sup>1−ε</sup>. They write the problem as counting integer points on
            high-dimensional varieties and bound those with the geometry of numbers and Fourier analysis, through Thue equations and the determinant method.
            Christian Bernert (arXiv 2506.13364, 16 June 2025) improved and simplified this to X<sup>(23λ+3)/40+ε</sup>, which is X<sup>0.65+ε</sup> at λ =
            1; three days later Runbo Li (arXiv 2507.02885) posted X<sup>56/85+ε</sup> ≈ X<sup>0.6588</sup> by optimising the original method: an improvement on 33/50 though not on Bernert’s 0.65, and, Li notes, as far as that method reaches without further optimisation. The merged
            paper of all four (arXiv 2410.12234 v2, May 2026) proves X<sup>0.6+ε</sup> for every fixed λ &lt; 1, without the determinant method.
          </p>
          <p>
            <strong>What the data says.</strong> The live counts grow far more slowly than any of these bounds, as the conjecture predicts. Up to 10¹⁸ there are
            14,482,065 hits, about X<sup>0.4</sup>, and their growth is slowing (see{' '}
            <Link href="/abc-conjecture/hunting-for-triples" className={LINK}>
              Hunting for Triples
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Exponent Ladder"
          theme="violet"
          description={
            <p>
              Each theorem gives an exponent θ(λ) with N<sub>λ</sub>(X) ≪ X<sup>θ+ε</sup>. Slide λ, step through the dates, and watch the best bound come
              down. The dots are the growth exponents of the live data.
            </p>
          }
        />
        <ExponentLadder />
        <DeepDive title="Above λ = 1, and what would count as a proof" accentColor="violet">
          <p>
            For λ &gt; 1 the condition rad(abc) &lt; c<sup>λ</sup> lets the radical exceed c, and the count does grow for ever. Barry Mazur asked whether it
            grows like X<sup>λ−1</sup>; Daniel Kane (Journal of Number Theory, 2015) proved this for λ ≥ 2, and a matching lower bound of about X<sup>λ−1</sup> holds for every λ &gt; 1. The
            line λ = 1 is the boundary, where the hits live: infinitely many of them, as{' '}
            <Link href="/abc-conjecture/infinitely-many-hits" className={LINK}>
              Infinitely Many Hits
            </Link>{' '}
            shows, but fewer than X<sup>0.65+ε</sup> up to X.
          </p>
          <p>
            A bound of the form X<sup>θ</sup> with θ &gt; 0, however small, would still not prove the conjecture, which needs the count to stay bounded. The
            exponents measure how rare the exceptions are, not whether they end. Going from θ to 0 would need ideas of a different kind.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Random Triple Is Never a Hit"
          theme="violet"
          description={
            <p>
              Draw coprime triples at random with c up to 100,000 and plot where their radicals fall, as powers of c. Then compare with the exact number of hits
              among all of them.
            </p>
          }
        />
        <AlmostAlways />
        <DeepDive title="Why rad(abc) is usually about c^2.5" accentColor="violet">
          <p>
            For a typical triple a, b and c are each of size near c and mostly squarefree, so rad(abc) is close to abc, which is up to c³. A random number n
            has rad(n)/n about 0.7 on average (see{' '}
            <Link href="/abc-conjecture/the-radical" className={LINK}>
              The Radical
            </Link>
            ), so the radical loses little. The exponent e = log rad(abc) / log c clusters between 2 and 3, and the hits, with e &lt; 1, sit at the far left
            edge. The share of triples that are hits falls towards zero as X grows, which is the simplest sense in which abc is “almost always” true.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>N<sub>λ</sub>(X) counts triples with c ≤ X and rad(abc) &lt; c<sup>λ</sup>; the conjecture says it is bounded for every λ &lt; 1.</li>
          <li>A classical count gives X<sup>2λ/3+ε</sup>; in 2024 Browning, Lichtman and Teräväinen beat it with X<sup>33/50</sup>.</li>
          <li>Bernert and Li improved this in June 2025, and the merged 2026 paper proves X<sup>0.6+ε</sup> for every fixed λ &lt; 1.</li>
          <li>The real counts grow much more slowly than any proved bound, and a random triple has rad(abc) near c<sup>2.5</sup>.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/quality-and-hits" className={LINK}>
            Quality and Hits
          </Link>{' '}
          for the hits themselves,{' '}
          <Link href="/abc-conjecture/what-is-proved" className={LINK}>
            What Is Proved
          </Link>{' '}
          for bounds on single triples, and{' '}
          <Link href="/abc-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the whole picture.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
