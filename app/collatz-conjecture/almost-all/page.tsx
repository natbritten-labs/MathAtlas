import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { SyracuseValuations } from '@/components/CollatzConjecture/AlmostAll/SyracuseValuations';
import { LogDensityDemo } from '@/components/CollatzConjecture/AlmostAll/LogDensityDemo';
import { AlmostBoundedCheck } from '@/components/CollatzConjecture/AlmostAll/AlmostBoundedCheck';

export const metadata: Metadata = {
  title: 'Almost All | The Collatz Conjecture | MathAtlas',
  description:
    'Terras, Allouche, Korec, Krasikov–Lagarias and Tao’s 2019 theorem that almost every Collatz orbit gets below any bound that grows to infinity. Syracuse valuations measured against the geometric law, why logarithmic density, and the theorem checked on real orbits of 300-digit numbers.',
};

const LINK = 'text-module hover:underline';

export default function AlmostAllPage() {
  return (
    <CollatzConjecturePageLayout slug="almost-all">
      <PageHeader title="Almost All" theme="blue">
        <p>
          Nobody can prove that every orbit reaches 1, but a series of theorems proves that almost every orbit gets low. Riho Terras showed in 1976 that almost every
          start eventually falls below itself. Jean-Paul Allouche and then Ivan Korec pushed this down to n<sup>0.7925</sup>, and in 2019 Terence Tao proved that almost
          every orbit falls below f(n) for any f that tends to infinity, however slowly: below log log n, or log log log log n. The demos measure the random variables at
          the heart of his proof, show why his “almost every” is weighted logarithmically, and test the theorem on orbits of numbers far beyond any computer check.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Syracuse Random Variables"
          theme="blue"
          description={
            <p>
              The Syracuse map takes an odd number N to the odd number (3N + 1)/2ᵃ, dividing out every factor of 2 at once. The exponent a = ν₂(3N + 1) decides how much the
              step shrinks the orbit. Measure the exponents along a real orbit, or across consecutive odd numbers, against the geometric law P(a = k) = 2⁻ᵏ.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SyracuseValuations />
        </ClientOnly>
        <Formula>
          Syrⁿ(N) = 3ⁿ · 2<sup>−(a₁ + a₂ + ⋯ + aₙ)</sup> · N + Fₙ(a₁, …, aₙ), &nbsp; with 0 ≤ Fₙ ≤ 3ⁿ
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This identity, from Tao’s paper, says that n Syracuse steps multiply N by 3ⁿ/2<sup>a₁+⋯+aₙ</sup> and add a comparatively small offset. If the aᵢ behave like
          independent Geom(2) variables, with mean 2, then each step multiplies by 3/4 on average in the logarithm, and the orbit drifts down. Tao makes the heuristic precise:
          when N is spread evenly enough modulo a power of 2, the first n valuations are within 2<sup>−cn</sup> of independent geometric variables in total variation. The
          same parity statistics are studied in{' '}
          <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
            Parity Vectors
          </Link>
          , and the drift of{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why Logarithmic Density"
          theme="blue"
          description={
            <p>
              “Almost all” needs a way to measure sets of whole numbers. Natural density counts the share of 1 to x; logarithmic density weights each n by 1/n. Count a set
              both ways, then push a sample of starts through real Syracuse steps and see which way of spreading them survives.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <LogDensityDemo />
        </ClientOnly>
        <Formula>
          logarithmic density of A = lim<sub>x→∞</sub> (Σ<sub>n ≤ x, n ∈ A</sub> 1/n) / (Σ<sub>n ≤ x</sub> 1/n)
        </Formula>
        <DeepDive title="Terras, Allouche, Korec and Krasikov–Lagarias" accentColor="blue">
          <p>
            Riho Terras (Acta Arithmetica 30, 1976) and, independently, C. J. Everett (Advances in Mathematics 25, 1977) proved that the starts whose orbit eventually falls
            below the start have natural density 1. Their argument is the parity-vector bijection: the first k parities of n depend only on n mod 2ᵏ and every pattern occurs
            once, so the share of starts that have not yet dropped after k steps is a binomial tail that tends to 0.
          </p>
          <p>
            Iterating this is harder than it looks. Jean-Paul Allouche (1979) showed that almost every n has an orbit value below n<sup>θ</sup> for any θ &gt; 3/2 − log 2/log
            3 ≈ 0.869, and Ivan Korec (Mathematica Slovaca 44, 1994) reached any θ &gt; log 3/log 4 ≈ 0.7925, both in natural density. Going further runs into the problem the
            second demo shows: after a few steps, a uniformly spread set of starts is no longer uniformly spread, so a statement about almost all numbers below x cannot be
            fed back in at a smaller scale.
          </p>
          <p>
            A different kind of result counts numbers that provably reach 1. Ilia Krasikov and Jeffrey Lagarias (Acta Arithmetica 109, 2003), using difference inequalities
            solved by computer, showed that for all large x at least x<sup>0.84</sup> of the numbers up to x reach 1. That is a vanishing share of all numbers, but it is a
            set of numbers known to reach 1, which the density theorems do not provide.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Almost Bounded, on Real Orbits"
          theme="blue"
          description={
            <p>
              Choose a slow-growing bound f and a size of start, up to 300 digits, far beyond the 2⁷¹ that computers have checked. The demo draws starts logarithmically
              and follows each orbit until it first falls below f(N), against the random walk’s prediction.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <AlmostBoundedCheck />
        </ClientOnly>
        <Theorem kind="Theorem" name="Tao, 2019; Forum of Mathematics, Pi 10 (2022) e12" accent="blue">
          Let f be any function on the positive integers with f(N) → ∞. Then Col<sub>min</sub>(N) &lt; f(N) for almost all N, in the sense of logarithmic density.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Here Col<sub>min</sub>(N) is the smallest value in the orbit of N. So almost every orbit falls below log log log log N, for example. The theorem says nothing about
          any particular N, and it allows a set of exceptions of logarithmic density zero, which could still be infinite. Tao notes that replacing f(N) by a constant would
          be almost as hard as the conjecture itself.
        </p>
        <DeepDive title="How Tao’s proof goes" accentColor="blue">
          <p>
            Tao posted the paper to arXiv on 8 September 2019 (arXiv:1909.03562), and it appeared in Forum of Mathematics, Pi in 2022. The key is a family of measures that
            behave well under the Syracuse map. Start with N drawn logarithmically from [y, y<sup>α</sup>] for a large y and α slightly above 1. Follow the orbit until it
            first drops below a lower threshold. Tao shows that the value at that first passage has almost the same distribution, modulo powers of 3, whatever the scale, a
            stabilisation property. That lets the argument be repeated, scale after scale, down to f(N).
          </p>
          <p>
            The stabilisation comes from Fourier analysis of the offset Fₙ modulo 3ⁿ: Tao bounds the characteristic function of a skew random walk on the cyclic group
            ℤ/3ⁿℤ at high frequencies, by studying how a two-dimensional renewal process meets a union of triangles attached to each frequency. Logarithmic density enters
            because a log-uniform sample on a wide window keeps its shape when multiplied by the random factors 3ⁿ/2<sup>a₁+⋯+aₙ</sup>, as the second demo measures, while
            a uniform sample does not.
          </p>
          <p>
            Tao also remarks that a sufficiently explicit version of the argument, combined with computer verification, might show that a set of starts of positive
            logarithmic density reaches 1. Claims in that direction from 2026 are recorded, unrefereed, in{' '}
            <Link href="/collatz-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            . For the probability behind random walks and first passages, see <ModuleLink href="/probability/random-walks">Probability: Random Walks</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Terras (1976) and Everett (1977): almost every start eventually falls below itself, in natural density.</li>
          <li>Allouche (1979) and Korec (1994): almost every orbit falls below n<sup>θ</sup>, for θ &gt; 0.869 and then for θ &gt; log 3/log 4 ≈ 0.7925.</li>
          <li>Krasikov and Lagarias (2003): at least x<sup>0.84</sup> of the numbers up to x provably reach 1.</li>
          <li>Tao (2019): for any f → ∞, almost every orbit falls below f(N), in logarithmic density. It says nothing about any single orbit.</li>
          <li>The Syracuse valuations ν₂(3N + 1) behave like independent geometric variables, which is why orbits drift down by a factor of about 3/4 per odd step.</li>
          <li>Logarithmic density survives the random rescaling an orbit applies; natural density does not.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
            Parity Vectors
          </Link>{' '}
          for Terras’s bijection,{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>{' '}
          for the random-walk heuristic,{' '}
          <Link href="/collatz-conjecture/benford-and-the-statistics-of-orbits" className={LINK}>
            Benford and the Statistics of Orbits
          </Link>{' '}
          for more statistics of real orbits, and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> and{' '}
          <ModuleLink href="/probability">Probability</ModuleLink> for density and random walks.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
