import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TwoTubes } from '@/components/KakeyaConjecture/PlaneIsFull/TwoTubes';
import { CordobaLive } from '@/components/KakeyaConjecture/PlaneIsFull/CordobaLive';
import { ShrinkingDelta } from '@/components/KakeyaConjecture/PlaneIsFull/ShrinkingDelta';

export const metadata: Metadata = {
  title: 'The Plane Is Full | The Kakeya Conjecture | MathAtlas',
  description:
    'Davies’s theorem and Córdoba’s L² argument: δ-tubes in different directions overlap only a little, so their union can never be small, and every Kakeya set in the plane has dimension 2. Every overlap and union is computed exactly.',
};

const LINK = 'text-module hover:underline';

export default function ThePlaneIsFullPage() {
  return (
    <KakeyaConjecturePageLayout slug="the-plane-is-full">
      <PageHeader title="The Plane Is Full" theme="fuchsia">
        <p>
          A Kakeya set in the plane can have area zero. In 1971 Roy Davies proved that it is nevertheless as large as a set in the plane can be in dimension: every
          Kakeya set in the plane has Hausdorff dimension 2. In 1977 Antonio Córdoba gave an argument that has become the model for the whole subject. It thickens
          the segments into thin rectangles, called δ-tubes, and asks how much they can overlap.
        </p>
        <p>
          The answer rests on one fact: two tubes pointing in different directions share very little. Put N tubes in N different directions and add up all their
          overlaps. A single inequality then shows that their union cannot be small.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Tubes"
          theme="fuchsia"
          description={
            <p>
              Two tubes of length 1 and width δ cross at an angle θ. Their overlap, in rose, is a small parallelogram of area δ²/sin θ, unless they are nearly
              parallel. Shrink δ and watch the overlap shrink with δ².
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <TwoTubes />
        </ClientOnly>
        <DeepDive title="From segments to tubes" accentColor="fuchsia">
          <p>
            A Kakeya set K contains a unit segment in every direction. Fix a small δ and pick N ≈ 1/δ directions spaced about δ apart. Thicken the segment of K in each
            direction to a rectangle of width δ: a δ-tube. Every tube lies inside the δ-neighbourhood of K, the set of points within δ of K. So if we can show that
            the union of any such tubes has area at least c/log(1/δ), then so does the δ-neighbourhood of K, for every δ.
          </p>
          <p>
            The tubes have total area N·δ ≈ 1. If they did not overlap, their union would have area about 1. The whole question is how much they can overlap. Two
            tubes at angle θ meet inside a parallelogram with sides δ/sin θ, so in at most about δ²/sin θ; and they meet in at most δ, the area of a tube, however small
            θ is. The demo checks both.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Córdoba’s Argument, Live"
          theme="fuchsia"
          description={
            <p>
              N tubes of width δ = 1/N, one per direction, arranged at random, all through one point, or packed along two Perron trees. Every pairwise overlap is
              computed exactly, then the Cauchy–Schwarz bound, then the union itself.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <CordobaLive />
        </ClientOnly>
        <DeepDive title="The L² argument" accentColor="fuchsia">
          <p>
            Let f be the sum of the indicator functions of the tubes, so f(x) counts how many tubes contain x. Then ∫f = Σ|Tᵢ| ≈ 1, and f is zero outside the union
            U. By the Cauchy–Schwarz inequality,
          </p>
          <p className="text-center font-mono">(∫f)² ≤ |U| · ∫f², and ∫f² = Σᵢ Σⱼ |Tᵢ ∩ Tⱼ|.</p>
          <p>
            So |U| ≥ (Σ|Tᵢ|)² / Σᵢⱼ|Tᵢ ∩ Tⱼ|. Now bound the overlaps by angle. The directions are spaced about δ apart, so for a given tube there are about two tubes
            at angle near kδ, for each k up to about 1/δ. Each overlaps it in at most δ²/sin(kδ), roughly δ/k. Summing over k gives about δ·log(1/δ) for each tube,
            and N ≈ 1/δ tubes give Σᵢⱼ|Tᵢ ∩ Tⱼ| ≲ log(1/δ). Hence
          </p>
          <p className="text-center font-mono">|U| ≳ 1 / log(1/δ),</p>
          <p>
            whatever the positions of the tubes. The logarithm comes from the harmonic sum 1 + 1/2 + 1/3 + …, and it is the only loss. This is the plane case of what
            is now called the Kakeya maximal function estimate, which Córdoba proved in “The Kakeya maximal function and the spherical summation multipliers”
            (American Journal of Mathematics, 1977). The higher-dimensional versions are the subject of{' '}
            <Link href="/kakeya-conjecture/tubes-and-the-maximal-function" className={LINK}>
              Tubes and the Maximal Function
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Shrinking δ"
          theme="fuchsia"
          description={
            <p>
              Repeat the computation for δ from 1/4 down to 1/128. On log–log axes, a set of dimension s would lose area along a line of slope 2 − s. The packed tubes
              lose area along a curve that keeps flattening.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ShrinkingDelta />
        </ClientOnly>
        <DeepDive title="Why this gives dimension 2, and what Hausdorff needs" accentColor="fuchsia">
          <p>
            For box-counting (Minkowski) dimension the argument is now complete. The δ-neighbourhood of any Kakeya set in the plane contains such a family of tubes,
            so it has area at least c/log(1/δ). If the set could be covered by about δ<sup>−s</sup> boxes of side δ with s {'<'} 2, its δ-neighbourhood would have area
            at most about δ<sup>2 − s</sup>, which is eventually smaller than c/log(1/δ). So s cannot be less than 2: every Kakeya set in the plane has box-counting
            dimension 2.
          </p>
          <p>
            Hausdorff dimension needs more care, because a Hausdorff cover may mix balls of many different sizes, and the argument above handles one size at a time.
            One standard repair sorts the balls of a cover by size, one dyadic scale at a time, and applies a tube estimate at each scale to the directions whose
            segments are mostly covered by balls of that size. Davies’s 1971 paper, “Some remarks on the Kakeya problem”, proved Hausdorff dimension 2 directly. Since
            Hausdorff dimension is never more than box dimension, Davies’s theorem implies the box-counting statement too.
          </p>
          <p>
            In higher dimensions the same strategy runs into trouble: tubes in ℝ³ can overlap far more cleverly, and the corresponding estimate is much harder.
            Wolff’s hairbrush and Bourgain’s arithmetic gave partial results, and the full statement in ℝ³ was proved by Hong Wang and Joshua Zahl in a paper posted
            in February 2025; see{' '}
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
          <li>Two δ-tubes at angle θ overlap in at most about δ²/sin θ, and never in more than δ.</li>
          <li>
            Cauchy–Schwarz turns the sum of all pairwise overlaps into a lower bound for the union: |U| ≥ (Σ|Tᵢ|)² / Σᵢⱼ|Tᵢ ∩ Tⱼ|, which is about 1/log(1/δ) for tubes
            in δ-separated directions, wherever they are placed (Córdoba, 1977).
          </li>
          <li>Since 1/log(1/δ) falls slower than any power of δ, every Kakeya set in the plane has box-counting dimension 2.</li>
          <li>Hausdorff dimension 2 needs a multiscale version of the argument; Davies proved it in 1971.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/measuring-the-unmeasurable" className={LINK}>
            Measuring the Unmeasurable
          </Link>{' '}
          for the two kinds of dimension,{' '}
          <Link href="/kakeya-conjecture/tubes-and-the-maximal-function" className={LINK}>
            Tubes and the Maximal Function
          </Link>{' '}
          for tubes in higher dimensions, and <ModuleLink href="/measure-theory/lp-spaces">Lp Spaces</ModuleLink> for the Cauchy–Schwarz and Hölder inequalities.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
