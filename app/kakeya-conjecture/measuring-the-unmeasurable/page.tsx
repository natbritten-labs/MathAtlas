import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { BoxGrid } from '@/components/KakeyaConjecture/Dimension/BoxGrid';
import { LogLogFit } from '@/components/KakeyaConjecture/Dimension/LogLogFit';
import { InverseSequence } from '@/components/KakeyaConjecture/Dimension/InverseSequence';
import { CoverArea } from '@/components/KakeyaConjecture/Dimension/CoverArea';

export const metadata: Metadata = {
  title: 'Measuring the Unmeasurable | The Kakeya Conjecture | MathAtlas',
  description:
    'Zero area is not the end of the story. Box-counting and Hausdorff dimension computed live on Cantor dust, the Sierpinski triangle, the Koch curve, random points and Perron trees, with exact counts and log–log fits.',
};

const LINK = 'text-module hover:underline';

export default function MeasuringTheUnmeasurablePage() {
  return (
    <KakeyaConjecturePageLayout slug="measuring-the-unmeasurable">
      <PageHeader title="Measuring the Unmeasurable" theme="fuchsia">
        <p>
          A Besicovitch set can have area zero. So can a single point, a segment, a circle, and the Cantor dust. Area cannot tell these apart, yet they are plainly
          different in size. A segment is one-dimensional, a point zero-dimensional, and a fractal sits in between. A Besicovitch set contains a whole segment in
          every direction: is it just a thin, one-dimensional tangle, or is it, in some sense, as big as the plane?
        </p>
        <p>
          <strong>Dimension</strong> answers that. The idea is to cover a set with small boxes and watch how the number of boxes grows as they shrink. This page
          does that exactly, on sets you choose.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Counting Boxes"
          theme="fuchsia"
          description={
            <p>
              Lay a grid of boxes of side δ over a set and count the boxes it touches, N(δ). Halve δ: a segment needs about twice as many boxes, a filled square four
              times as many. The ratio’s logarithm to base 2 is the local dimension.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <BoxGrid />
        </ClientOnly>
        <DeepDive title="Box-counting dimension" accentColor="fuchsia">
          <p>
            If N(δ) grows like δ<sup>−s</sup> as δ shrinks, the set has <em>box-counting dimension</em> s, also called Minkowski dimension:
          </p>
          <p className="text-center font-mono">s = lim log N(δ) / log(1/δ), as δ → 0.</p>
          <p>
            The limit need not exist, and then one speaks of upper and lower box dimensions, taking the lim sup or lim inf. For self-similar fractals the value can be
            worked out by hand. The Cantor dust is four copies of itself scaled by 1/3, so boxes of side 3<sup>−j</sup> needed number exactly 4<sup>j</sup> (the demo
            reproduces this count), and the dimension is log 4 / log 3 ≈ 1.262. The Sierpinski triangle is three copies scaled by 1/2, dimension log 3 / log 2 ≈
            1.585. The Koch curve, four copies scaled by 1/3, has the same dimension as the Cantor dust, though one is a curve and the other a cloud of points. For
            more on these sets, see <ModuleLink href="/fractals">Fractals</ModuleLink>.
          </p>
          <p>
            Box-counting dimension can also be read from area. N(δ)·δ² is the area of the boxes touched, which is within a constant factor of the area of the
            δ-neighbourhood of the set. A set of box dimension s has δ-neighbourhoods of area about δ<sup>2 − s</sup>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Many Scales at Once"
          theme="fuchsia"
          description={
            <p>
              A single halving gives a wobbly estimate. Count at forty-one scales, plot log N(δ) against log(1/δ), and fit a line over a range you choose. Its slope is
              the dimension estimate; the table fits every set over the same range.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <LogLogFit />
        </ClientOnly>
        <DeepDive title="What a finite computation can and cannot show" accentColor="fuchsia">
          <p>
            Dimension is a limit as δ → 0, and a computer stops somewhere. Every set here is drawn at a finite depth, so at scales finer than its smallest pieces the
            count measures the pieces. A Koch curve built from 4⁷ segments looks one-dimensional below about 3<sup>−7</sup>. Random points are the extreme case: a
            finite set has dimension 0, yet at coarse scales a few thousand of them fill the grid and look two-dimensional.
          </p>
          <p>
            So a fit is evidence about a range of scales, not a proof about the limit. For the fractals the theory and the fits agree well over the range where the
            sets are faithful. For Besicovitch sets no picture can show the limit at all, which is why the Kakeya conjecture is a theorem to be proved, not a number
            to be measured.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Hausdorff Dimension"
          theme="fuchsia"
          description={
            <p>
              The points 1, 1/2, 1/3, … form a countable set, but box counting gives it dimension 1/2. Hausdorff dimension allows covers by sets of different sizes,
              and sees that the set is really zero-dimensional. Both are computed live below.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <InverseSequence />
        </ClientOnly>
        <DeepDive title="Hausdorff’s definition" accentColor="fuchsia">
          <p>
            Cover a set E by countably many sets U₁, U₂, … of diameters at most δ, and add up (diam Uᵢ)<sup>s</sup>. Take the cheapest such cover, then let δ → 0.
            The limit is the s-dimensional Hausdorff measure of E. As s increases, it jumps from ∞ to 0 at a single value: the <em>Hausdorff dimension</em> of E.
            Lines have Hausdorff dimension 1 and filled regions 2, as they should. For the measure-theoretic background, see{' '}
            <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>.
          </p>
          <p>
            The freedom to use sets of different sizes is what separates the two notions. A countable set always has Hausdorff dimension 0: cover the k-th point by
            an interval of length ε·2<sup>−k</sup>, and the sum is as small as you like for every s {'>'} 0. Box counting, with all boxes the same size, cannot do
            this, and {'{'}1/n{'}'} has box dimension 1/2. In general Hausdorff dimension is at most the lower box dimension.
          </p>
          <p>
            The <strong>Kakeya conjecture</strong> says that a Kakeya set in ℝⁿ, a set containing a unit segment in every direction, has Hausdorff and box-counting
            dimension n, even though it can have measure zero. In the plane this was proved by Roy Davies in 1971 (see{' '}
            <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
              The Plane Is Full
            </Link>
            ), and in three dimensions by Hong Wang and Joshua Zahl in a paper posted to arXiv in February 2025 (see{' '}
            <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
              Three Dimensions
            </Link>
            ). From dimension 4 up it is open; claims posted in 2026 had not been verified as of December 2026 (see{' '}
            <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Zero Area, Full Dimension"
          theme="fuchsia"
          description={
            <p>
              What does a set of dimension 2 and area zero look like? Track the area of the box cover, N(δ)·δ², as δ shrinks. A segment and the Sierpinski triangle
              lose it like a power of δ. Perron trees matched to the scale lose it far more slowly.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <CoverArea />
        </ClientOnly>
        <DeepDive title="Slower than any power" accentColor="fuchsia">
          <p>
            If the δ-neighbourhoods of a set have area at least about δ<sup>ε</sup> for every ε {'>'} 0, the set has box-counting dimension 2, whether or not its own
            area is zero. A Besicovitch set of area zero has δ-neighbourhoods whose area tends to 0, so the question is only how fast. In the plane the answer is: no
            faster than about 1/log(1/δ), which is slower than every power of δ. That is the content of Córdoba’s argument in{' '}
            <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
              The Plane Is Full
            </Link>
            .
          </p>
          <p>
            The Perron trees in the demo are finite stages, matched to each scale, not a single set; they show the shape of the phenomenon rather than prove it. Their
            cover areas fall, but each halving of δ takes off only a little, while the segment’s halves every time.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Box-counting dimension is the growth rate of the number of δ-boxes needed: N(δ) ≈ δ<sup>−s</sup>.</li>
          <li>Counting is exact for sets made of convex pieces, and log–log fits recover log 4/log 3, log 3/log 2, 1 and 2 over the scales where the sets are faithful.</li>
          <li>Hausdorff dimension allows covers of mixed sizes. It is 0 for {'{'}1/n{'}'}, whose box dimension is 1/2.</li>
          <li>The Kakeya conjecture: sets with a unit segment in every direction have full dimension, even with zero area. Their δ-neighbourhoods shrink slower than any power of δ.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
            The Plane Is Full
          </Link>{' '}
          for the proof in the plane, <ModuleLink href="/fractals/fractal-geometry">Fractal Geometry</ModuleLink> for self-similar sets, and{' '}
          <ModuleLink href="/measure-theory/cantor-set">The Cantor Set and Singular Functions</ModuleLink> for a set of measure zero with uncountably many points.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
