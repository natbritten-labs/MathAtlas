import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TubeOverlap } from '@/components/KakeyaConjecture/MaximalFunction/TubeOverlap';
import { MaximalFunction } from '@/components/KakeyaConjecture/MaximalFunction/MaximalFunction';
import { OverlapBudget } from '@/components/KakeyaConjecture/MaximalFunction/OverlapBudget';

export const metadata: Metadata = {
  title: 'Tubes and the Maximal Function | The Kakeya Conjecture | MathAtlas',
  description:
    'Thicken segments into δ-tubes, count how often they overlap at every point, compute the Kakeya maximal function on sets you choose, and measure the L² overlap of random, bush and Perron-tree families exactly.',
};

const LINK = 'text-module hover:underline';

export default function TubesAndTheMaximalFunctionPage() {
  return (
    <KakeyaConjecturePageLayout slug="tubes-and-the-maximal-function">
      <PageHeader title="Tubes and the Maximal Function" theme="fuchsia">
        <p>
          A set of zero area cannot be measured by its area, but it can be measured at a scale. Fatten each unit segment of a Kakeya set into a{' '}
          <strong>δ-tube</strong>, a 1 × δ rectangle, and keep one tube for each of about 1/δ directions that are δ apart. The tubes have total area about 1. If
          their union is small, they must overlap heavily somewhere. The Kakeya conjecture, in its strongest form, says how heavily they can overlap: not much
          more than a bush of tubes through a single point does.
        </p>
        <p>
          Writing χ<sub>T</sub> for the indicator of a tube, the <strong>Kakeya maximal function conjecture</strong> in ℝⁿ says ‖Σ χ<sub>T</sub>‖
          <sub>n/(n−1)</sub> ⪅ 1, where ⪅ allows a loss of δ<sup>−ε</sup> for every ε &gt; 0. In the plane n/(n − 1) = 2, and Antonio Córdoba proved it in 1977
          with only a logarithmic loss. It implies that Kakeya sets have full dimension, and it did not follow in ℝ³ from the 2025 proof of the set
          conjecture there. A Lean proof of October 2026, re-checked but not yet refereed, gives it in every dimension.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Counting Overlaps"
          theme="fuchsia"
          description={
            <p>
              The same directions, three ways: tubes dropped at random, a bush with every tube through one point, and tubes packed into a Perron tree. The heat map
              counts the tubes over each point; the histogram shows how much of the union is covered once, twice, and more.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <TubeOverlap />
        </ClientOnly>
        <DeepDive title="From Kakeya sets to tubes" accentColor="fuchsia">
          <p>
            If a set K contains a unit segment in every direction, its δ-neighbourhood contains a δ-tube in every direction, and in particular one tube for each
            direction of a δ-separated set, about 1/δ<sup>n−1</sup> of them in ℝⁿ. Each tube has volume about δ<sup>n−1</sup>, so the tubes have total volume
            about 1. If K has Minkowski dimension d, its δ-neighbourhood has volume about δ<sup>n−d</sup>. So the set conjecture becomes a statement about tubes:
            a family of δ-tubes in δ-separated directions has union of volume ⪆ 1. In the plane the Perron tree shows this cannot be improved to ≳ 1: the union
            can have area as small as about 1/log(1/δ).
          </p>
          <p>
            The heat map shows why that alone is not the whole story. A union can be small because many tubes meet in a small region (the bush) or because the
            overlap is spread out across many points at moderate multiplicity (the Perron tree). The maximal function conjecture controls both at once.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Maximal Function"
          theme="fuchsia"
          description={
            <p>
              For a function f and a direction e, f*<sub>δ</sub>(e) is the largest average of |f| over a δ-tube pointing along e. Choose a set, take f to be its
              indicator, and compare the size of f* over all directions with the size of f.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <MaximalFunction />
        </ClientOnly>
        <DeepDive title="Why a loss is unavoidable" accentColor="fuchsia">
          <p>
            In the plane the maximal function conjecture reads ‖f*<sub>δ</sub>‖<sub>L²(directions)</sub> ⪅ ‖f‖<sub>L²</sub>. A bound with a constant independent of
            δ is impossible. Take f to be the indicator of the δ-neighbourhood of a Kakeya set of area η. In every direction some δ-tube lies inside the set, so
            f*<sub>δ</sub> = 1 everywhere and its norm is 1, while ‖f‖₂ = √η. Besicovitch sets make η as small as we like, so the constant must grow as δ → 0.
            With Perron trees η is about 1/log(1/δ), which forces a loss of at least √log(1/δ). Córdoba proved in 1977 that this is the right size: in the
            plane ‖f*<sub>δ</sub>‖₂ ≲ √log(1/δ) · ‖f‖₂.
          </p>
          <p>
            In ℝⁿ the conjecture is ‖f*<sub>δ</sub>‖<sub>Lⁿ(Sⁿ⁻¹)</sub> ⪅ ‖f‖<sub>Lⁿ(ℝⁿ)</sub>, with a loss of δ<sup>−ε</sup> allowed. It is equivalent to the
            tube form ‖Σ χ<sub>T</sub>‖<sub>n/(n−1)</sub> ⪅ 1 by duality, and either form implies that Kakeya sets have Hausdorff dimension n. The exponent cannot
            be raised: for a bush of 1/δ<sup>n−1</sup> tubes through the origin, ‖Σ χ<sub>T</sub>‖<sub>p</sub> blows up for every p &gt; n/(n − 1).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Overlap Budget"
          theme="fuchsia"
          description={
            <p>
              In the plane the conjecture is ‖Σ χ<sub>T</sub>‖₂ ⪅ 1, and the square of the left side is Σ |T ∩ T&prime;| over all pairs. Here that sum is
              computed exactly for each arrangement at every depth, against the bound that depends only on the angles between tubes.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <OverlapBudget />
        </ClientOnly>
        <DeepDive title="Córdoba’s argument in two lines" accentColor="fuchsia">
          <p>
            Expand the square: ‖Σ χ<sub>T</sub>‖₂² = Σ<sub>T,T&prime;</sub> |T ∩ T&prime;|. Two δ-tubes whose directions differ by θ meet in a region of area at
            most δ²/sin θ, and never more than δ. With directions δ apart, a given tube has about two partners at angle jδ for each j up to 1/δ, so its row of the
            sum is at most δ + Σ<sub>j</sub> 2δ²/(jδ) ≈ 2δ log(1/δ). Summing over 1/δ tubes gives ‖Σ χ<sub>T</sub>‖₂² ≲ log(1/δ). The bush meets this bound
            pair by pair, which is why its curve hugs the dashed line.
          </p>
          <p>
            The L² bound already gives the plane&rsquo;s Kakeya theorem: by Cauchy–Schwarz, 1 = ‖Σ χ<sub>T</sub>‖₁ ≤ |∪T|<sup>1/2</sup> ‖Σ χ<sub>T</sub>‖₂, so
            |∪T| ≳ 1/log(1/δ), and the dimension is 2. The argument is worked through on its own in{' '}
            <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
              The Plane Is Full
            </Link>
            . In three dimensions the corresponding estimate is the L<sup>3/2</sup> bound, and no expansion into pairs reaches it; the tools that go furthest are in{' '}
            <Link href="/kakeya-conjecture/hairbrushes-and-arithmetic" className={LINK}>
              Hairbrushes and Arithmetic
            </Link>{' '}
            and{' '}
            <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
              Three Dimensions
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>At scale δ a Kakeya set becomes about 1/δ<sup>n−1</sup> tubes of total volume about 1; the question is how small their union can be.</li>
          <li>A small union means heavy overlap. A bush concentrates it at one point; a Perron tree spreads it out.</li>
          <li>
            The maximal function f*<sub>δ</sub>(e) is the best average of f over a tube in direction e. Kakeya sets of tiny area make f* ≈ 1 everywhere while ‖f‖
            is small, so every bound must lose something as δ → 0.
          </li>
          <li>In the plane the loss is exactly a power of log(1/δ) (Córdoba, 1977), and the bush shows it cannot be removed.</li>
          <li>The maximal function conjecture ‖Σ χ<sub>T</sub>‖<sub>n/(n−1)</sub> ⪅ 1 implies the set conjecture. In ℝ³ and above it rests on a Lean proof of October 2026, re-checked independently and not yet refereed.</li>
        </ul>
        <p className="mt-3">
          See also:{' '}
          <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
            Besicovitch Sets
          </Link>
          ,{' '}
          <Link href="/kakeya-conjecture/kakeya-and-fourier-analysis" className={LINK}>
            Kakeya and Fourier Analysis
          </Link>
          , and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
