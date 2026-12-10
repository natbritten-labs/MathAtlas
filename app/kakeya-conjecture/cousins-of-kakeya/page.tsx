import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { NikodymSets } from '@/components/KakeyaConjecture/Cousins/NikodymSets';
import { FurstenbergSets } from '@/components/KakeyaConjecture/Cousins/FurstenbergSets';
import { CirclesCannotHide } from '@/components/KakeyaConjecture/Cousins/CirclesCannotHide';

export const metadata: Metadata = {
  title: 'Cousins of Kakeya | The Kakeya Conjecture | MathAtlas',
  description:
    'Check and search for Nikodym sets over finite fields, explore the 2023 Ren–Wang bound for Furstenberg sets with an exact grid example, and measure why annuli of every radius cannot be compressed the way tubes can.',
};

const LINK = 'text-module hover:underline';

export default function CousinsOfKakeyaPage() {
  return (
    <KakeyaConjecturePageLayout slug="cousins-of-kakeya">
      <PageHeader title="Cousins of Kakeya" theme="fuchsia">
        <p>
          The Kakeya problem asks for a line segment in every direction. Change what is required and you get a family of related problems. Ask for a line through
          every point instead, and you have Nikodym sets. Ask for many lines that each meet the set in a fractal piece, and you have Furstenberg sets, whose planar
          version Kevin Ren and Hong Wang settled in 2023. Ask for circles of every radius instead of segments of every direction, and the compression that makes
          Besicovitch sets possible disappears.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Nikodym Sets"
          theme="fuchsia"
          description={
            <p>
              In the plane over the field 𝔽<sub>q</sub>, a set N is a Nikodym set if through every point x there is a line L with L \ {'{x}'} inside N. Edit the set
              point by point, or search for a small one, and compare with the smallest Kakeya sets.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <NikodymSets />
        </ClientOnly>
        <DeepDive title="Nikodym’s set in the plane" accentColor="fuchsia">
          <p>
            Nikodym found the real version in 1927: a set of measure zero in the plane such that through every point there is a line meeting the set in the whole
            line except that point. It is as paradoxical as a Besicovitch set. The{' '}
            <strong>Nikodym conjecture</strong> says such sets in ℝⁿ still have dimension n, and it follows from the Kakeya conjecture.
          </p>
          <p>
            Over a finite field, compare the numbers in the demo. A Kakeya set needs one line in each of q + 1 directions, and a set of about q²/2 points suffices.
            A Nikodym set needs a suitable line through every one of q² points, and the sets the search finds keep most of the plane. For the Kakeya side, and
            the polynomial method that bounds it, see{' '}
            <Link href="/kakeya-conjecture/kakeya-over-finite-fields" className={LINK}>
              Kakeya over Finite Fields
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Furstenberg Sets"
          theme="fuchsia"
          description={
            <p>
              An (s, t)-Furstenberg set has a t-dimensional family of lines, each meeting the set in an s-dimensional piece. How small can it be? Click the map or move
              the sliders, and build the grid example, whose size at one scale is counted exactly.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <FurstenbergSets />
        </ClientOnly>
        <DeepDive title="The Ren–Wang theorem" accentColor="fuchsia">
          <p>
            Let 0 &lt; s ≤ 1 and 0 ≤ t ≤ 2. A set E in the plane is an (s, t)-Furstenberg set if there is a t-dimensional family of lines each of which meets E in a
            set of dimension at least s. In August 2023 Kevin Ren and Hong Wang posted a proof (arXiv:2308.08819) that every such set has Hausdorff dimension at
            least
          </p>
          <p className="text-center">min(s + t, (3s + t)/2, s + 1),</p>
          <p>
            which resolved the planar Furstenberg set conjecture. The minimum is s + t when t ≤ s, (3s + t)/2 when s ≤ t ≤ 2 − s, and s + 1 when t ≥ 2 − s; the
            dashed lines on the map are these boundaries. With few lines the pieces can be disjoint, which is why s + t cannot be beaten, and at (1/2, 3/2) the grid
            example in the demo meets the middle expression.
          </p>
          <p>
            Kakeya sets in the plane are the corner s = 1, t = 1: a segment in every direction is a one-dimensional family of lines, each meeting the set in a
            one-dimensional piece. All three expressions equal 2 there, which is Davies&rsquo;s theorem; see{' '}
            <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
              The Plane Is Full
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Circles Cannot Hide"
          theme="fuchsia"
          description={
            <p>
              Replace segments in every direction by circles of every radius from 1 to 2, thickened to annuli of width δ. Choose how to place the centres, including a
              search that tries to pile the annuli up, and compare with tubes packed into a Perron tree as δ shrinks.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <CirclesCannotHide />
        </ClientOnly>
        <DeepDive title="Curvature and other geometries" accentColor="fuchsia">
          <p>
            A set containing a circle of every radius in an interval must have positive area, in contrast with Besicovitch sets. The reason is curvature. Two
            segments in nearby directions stay close along their whole length, which is what lets a Perron tree slide them over one another. Two circles of
            different radii can only cross or touch, so the annuli around them share little area, however the centres are chosen. The demo&rsquo;s union keeps a
            steady fraction of the total area while the tubes&rsquo; fraction falls.
          </p>
          <p>
            Flat objects of higher dimension behave like circles too. Marstrand showed in 1979 that no set of measure zero in ℝ³ contains a translate of every
            2-plane; Falconer (1980) extended this to k-planes in ℝⁿ whenever 2k &gt; n, and Bourgain (1997) to the cases 2<sup>k−1</sup> + k &gt; n. The remaining cases of
            these &ldquo;(n, k)-Besicovitch sets&rdquo; with k ≥ 2 are not covered by these results.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            A Nikodym set has, through every point, a line lying in the set apart from that point. In the small fields here they are much larger than Kakeya sets; in the
            real plane there is one of measure zero (Nikodym, 1927), and the Kakeya conjecture implies they have full dimension.
          </li>
          <li>
            Furstenberg sets ask for many lines each meeting the set in a fractal piece. Ren and Wang (2023) proved the sharp planar bound min(s + t, (3s + t)/2, s +
            1), which gives Davies&rsquo;s theorem at s = t = 1.
          </li>
          <li>Annuli of every radius cannot be compressed the way tubes can: curvature stops the sliding that builds a Perron tree.</li>
        </ul>
        <p className="mt-3">
          See also:{' '}
          <Link href="/kakeya-conjecture/measuring-the-unmeasurable" className={LINK}>
            Measuring the Unmeasurable
          </Link>
          ,{' '}
          <Link href="/kakeya-conjecture/kakeya-over-finite-fields" className={LINK}>
            Kakeya over Finite Fields
          </Link>
          , <ModuleLink href="/fractals">Fractals</ModuleLink> and <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink>.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
