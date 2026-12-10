import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { BushVolume } from '@/components/KakeyaConjecture/Hairbrush/BushVolume';
import { HairbrushDemo } from '@/components/KakeyaConjecture/Hairbrush/HairbrushDemo';
import { SumsDifferences } from '@/components/KakeyaConjecture/Hairbrush/SumsDifferences';
import { DimensionRecords } from '@/components/KakeyaConjecture/Hairbrush/DimensionRecords';

export const metadata: Metadata = {
  title: 'Hairbrushes and Arithmetic | The Kakeya Conjecture | MathAtlas',
  description:
    'Measure the volume of bushes and Wolff’s hairbrush in ℝ³, count sums and differences along a graph as Bourgain did, and follow the record dimension bound in three dimensions from 1983 to 2025.',
};

const LINK = 'text-module hover:underline';

export default function HairbrushesAndArithmeticPage() {
  return (
    <KakeyaConjecturePageLayout slug="hairbrushes-and-arithmetic">
      <PageHeader title="Hairbrushes and Arithmetic" theme="fuchsia">
        <p>
          In the plane, Córdoba&rsquo;s argument settles the Kakeya problem by counting pairs of tubes. In three dimensions pairs are not enough, and for decades
          progress came from finding the right configuration to look at. Through a single point there is a <strong>bush</strong>, which gives dimension 2.
          Along a single tube there is a <strong>hairbrush</strong>, which gave Thomas Wolff dimension 5/2 in 1995. And between three parallel slices there is
          arithmetic: Jean Bourgain&rsquo;s sums and differences, which win in high dimensions.
        </p>
        <p>
          Each idea below is measured on a real configuration, and the last demo puts the resulting bounds on one chart. The bound that finally reached 3, by Hong
          Wang and Joshua Zahl in 2025, is the subject of{' '}
          <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
            Three Dimensions
          </Link>
          .
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Bush"
          theme="fuchsia"
          description={
            <p>
              N tubes through one point, in spread-out directions. They all meet at the centre, but how much volume do they lose to each other? Drag the 3D view,
              and slide N up to the point where the bush fills a ball.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BushVolume />
        </ClientOnly>
        <DeepDive title="The bush argument: dimension (n + 1)/2" accentColor="fuchsia">
          <p>
            Take about δ<sup>1−n</sup> tubes in δ-separated directions in ℝⁿ, each of volume |T| ≈ δ<sup>n−1</sup>, so their total volume is about 1. Let E be
            their union. The average point of E lies in μ ≈ 1/|E| tubes, so some point lies in at least that many. Those μ tubes form a bush, and a bush does not
            compress: two of its tubes at angle θ share only a piece of length about δ/θ near the centre, so the bush has volume about μ|T|. It sits inside E,
            so |E| ≳ μ|T| ≈ δ<sup>n−1</sup>/|E|, which gives |E| ≳ δ<sup>(n−1)/2</sup>.
          </p>
          <p>
            A union of volume δ<sup>n−d</sup> is what a set of Minkowski dimension d produces at scale δ, so d ≥ n − (n − 1)/2 = (n + 1)/2. In ℝ³ that is 2, the
            bound Stephen Drury reached in 1983. It uses nothing about how the tubes are arranged except that one point is crowded.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Wolff’s Hairbrush"
          theme="fuchsia"
          description={
            <p>
              A stem tube, in fuchsia, and tubes that cross it, sorted into planes through the stem. Each plane is a two-dimensional problem. The question is how
              much the planes overlap one another.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <HairbrushDemo />
        </ClientOnly>
        <DeepDive title="Why the hairbrush gives 5/2" accentColor="fuchsia">
          <p>
            Work in ℝ³ with about δ<sup>−2</sup> tubes in δ-separated directions, each of volume about δ², and let E be their union. As before, the average
            multiplicity is μ ≈ 1/|E|. A tube is a row of about 1/δ balls of radius δ, and each ball meets about μ tubes, so a typical tube meets about μ/δ others.
            Make it the stem; the tubes that cross it are the bristles.
          </p>
          <p>
            Sort the bristles by the plane through the stem that contains them. Because their directions are δ-separated, a single plane (thickened to a slab of
            width δ) holds at most about 1/δ of them, and within a slab they form a planar Kakeya family, which by Córdoba&rsquo;s theorem loses only a logarithm
            of its volume. Two different slabs meet only near the stem, and every bristle crosses the stem at an angle, so it spends most of its length away from
            the other slabs. So the volumes of the planes add up, as the demo measures: the brush has volume about (number of bristles) × δ² ≈ (μ/δ)·δ² = μδ.
          </p>
          <p>
            The brush lies inside E, so |E| ≳ μδ ≈ δ/|E|, and |E| ≳ δ<sup>1/2</sup>: dimension at least 3 − 1/2 = 5/2. In ℝⁿ the same idea gives (n + 2)/2.
            Wolff proved it in 1995 for the Hausdorff dimension and for the maximal function. The argument uses only how tubes, planes and slabs intersect, and
            Zahl&rsquo;s survey (December 2025) notes that 5/2 is the limit of what such facts alone can give in ℝ³: the Heisenberg group example of Katz, Łaba and
            Tao (2000) is a family of complex lines in ℂ³ that behaves like a Kakeya set in all these respects and has dimension only 5/2.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Sums and Differences"
          theme="fuchsia"
          description={
            <p>
              Slice a family of lines at three heights. A line from (a, 0) to (b, 1) crosses height 1/2 at (a + b)/2 and has direction b − a. Choose sets and pairs,
              or click the grid, and count sums against differences.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <SumsDifferences />
        </ClientOnly>
        <DeepDive title="From slices to a dimension bound" accentColor="fuchsia">
          <p>
            Cut a Kakeya set in ℝⁿ by the parallel hyperplanes x<sub>n</sub> = 0, 1/2 and 1. If the set has dimension d, each slice is covered by about N = δ
            <sup>−(d−1)</sup> balls of radius δ. Each line of the set crossing all three gives a pair (a, b) of points in the outer slices whose midpoint (a + b)/2 is
            in the middle slice, and whose difference b − a is its direction. Lines in δ-separated directions give about δ<sup>−(n−1)</sup> different differences.
          </p>
          <p>
            So the slices A, B and A +<sub>G</sub> B have at most N elements each, while A −<sub>G</sub> B has about δ<sup>−(n−1)</sup>. A sums and differences
            theorem of the form |A −<sub>G</sub> B| ≲ N<sup>2−c</sup>, which Bourgain proved in 1999, then forces δ<sup>−(n−1)</sup> ≲ δ<sup>−(2−c)(d−1)</sup>, that
            is d ≥ 1 + (n − 1)/(2 − c). Bourgain&rsquo;s formula 13n/25 + 12/25 has exactly this form with 2 − c = 25/13. Katz and Tao sharpened the arithmetic,
            partly by using more slices, and obtained (4n + 3)/7 for the Minkowski dimension in 1999. These bounds grow like a fixed fraction of n above n/2, which is
            why they overtake the hairbrush in high dimensions.
          </p>
          <p>
            The same three slices returned in ℝ³: Katz, Łaba and Tao (2000) used a sums and differences theorem to push the Minkowski dimension beyond 5/2, by a
            small absolute constant.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Record in Three Dimensions"
          theme="fuchsia"
          description={
            <p>
              Every bound on this page, and the later ones, on one chart. Slide the dimension to see which formula is best where: the geometry of the hairbrush in low
              dimensions, the arithmetic of slices in high ones.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <DimensionRecords />
        </ClientOnly>
        <DeepDive title="After the hairbrush" accentColor="fuchsia">
          <p>
            In ℝ³ the 5/2 barrier fell in two steps by tiny absolute constants: for the upper Minkowski dimension by Katz, Łaba and Tao in 2000, who introduced the
            properties called stickiness, planiness and graininess, and for the Hausdorff dimension by Katz and Zahl in 2019, who had to get past a second near
            miss, the SL₂ example. Wang and Zahl proved the sticky case in 2022 (published in the Journal of the AMS in 2026) and every case in February 2025
            (arXiv:2502.17655): Kakeya sets in ℝ³ have Hausdorff and Minkowski dimension 3. In ℝ⁴, Katz and Zahl&rsquo;s planebrush (2019) gives at least 3.059;
            for the frontier in higher dimensions, see{' '}
            <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="list-disc space-y-1 pl-5">
          <li>A crowded point means a bush, and a bush does not compress. That alone gives dimension (n + 1)/2 (Drury, 1983).</li>
          <li>
            A crowded tube means a hairbrush. Its planes through the stem barely overlap, and each plane is a solved planar problem, which gives (n + 2)/2 (Wolff,
            1995): 5/2 in ℝ³.
          </li>
          <li>
            Three parallel slices turn lines into sums and differences: the middle slice is A +<sub>G</sub> B and the directions are A −<sub>G</sub> B. Bourgain
            (1999) and Katz and Tao (1999) turned sums and differences theorems into bounds that win in high dimensions.
          </li>
          <li>In ℝ³ the record moved from 5/2 only by tiny constants until Wang and Zahl proved dimension 3 in 2025.</li>
        </ul>
        <p className="mt-3">
          See also:{' '}
          <Link href="/kakeya-conjecture/tubes-and-the-maximal-function" className={LINK}>
            Tubes and the Maximal Function
          </Link>
          ,{' '}
          <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
            The Plane Is Full
          </Link>
          , and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
