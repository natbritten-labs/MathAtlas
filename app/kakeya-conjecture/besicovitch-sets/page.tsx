import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PerronBuilder } from '@/components/KakeyaConjecture/Besicovitch/PerronBuilder';
import { AreaByDepth } from '@/components/KakeyaConjecture/Besicovitch/AreaByDepth';
import { FullCover } from '@/components/KakeyaConjecture/Besicovitch/FullCover';

export const metadata: Metadata = {
  title: 'Besicovitch Sets | The Kakeya Conjecture | MathAtlas',
  description:
    'A unit segment in every direction, in as little area as you like: build the Perron tree live, cut a triangle into 2ᵏ slivers, slide them together and watch the exact area fall while every direction survives.',
};

const LINK = 'text-module hover:underline';

export default function BesicovitchSetsPage() {
  return (
    <KakeyaConjecturePageLayout slug="besicovitch-sets">
      <PageHeader title="Besicovitch Sets" theme="fuchsia">
        <p>
          Take a triangle of height 1. From its top corner, a segment of length 1 runs down into the triangle in every direction across its fan of angles. Now cut
          the triangle into thin slivers from the top corner to the base, and slide the slivers sideways so that they overlap. Sliding never turns anything, so every
          direction still has its unit segment. But overlapping pieces cover less ground.
        </p>
        <p>
          Done cleverly and repeatedly, this makes the area as small as you like. Abram Besicovitch found the first such construction while working on a question
          about Riemann integration, and published it in 1919 in Perm, during the Russian civil war, where it went little noticed. In 1928 he adapted it to Kakeya’s
          problem. A set in the plane that contains a unit segment in every direction is now called a <strong>Kakeya set</strong> or <strong>Besicovitch set</strong>,
          and there are such sets of area zero.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Perron Tree"
          theme="fuchsia"
          description={
            <p>
              Choose a depth k and the triangle is cut into 2ᵏ slivers. Press the button to slide them into place. The area is the exact area of the union, computed
              from the triangles, and the check on the right confirms that every one of 720 directions in the fan still has a unit segment inside a single sliver.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <PerronBuilder />
        </ClientOnly>
        <DeepDive title="How the slivers are arranged" accentColor="fuchsia">
          <p>
            Oskar Perron simplified Besicovitch’s construction in 1928, and I. J. Schoenberg simplified it further in 1962; the arrangement here is Schoenberg’s. It
            works in k rounds. Start with neighbouring pairs of slivers. Each pair together forms a small triangle; slide the right one left so that the two overlap
            in a copy of that small triangle scaled by a factor α, between 1/2 and 1. What sticks out of the overlap are two small triangles, the{' '}
            <em>sprouts</em>. In the next round treat each pair as a single piece, pair them up and overlap them in the same way, and so on.
          </p>
          <p>
            After k rounds the overlapping core, the <em>heart</em>, is a copy of the original triangle scaled by αᵏ, so its area is α²ᵏ times the original. The sprouts
            add up to at most 2(1 − α) times the original area. That gives the bound shown, α²ᵏ + 2(1 − α). Fix α near 1 to make the sprouts small, then take k large
            enough that α²ᵏ is small too: the total area can be pushed below any ε you name. The exact area in the demo is always well under the bound, because the
            sprouts themselves overlap.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Area Against Depth"
          theme="fuchsia"
          description={
            <p>
              Exact areas for every depth up to 9, computed one after another. With α fixed the area levels off. Let the demo choose the best α for each depth and it
              keeps falling.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <AreaByDepth />
        </ClientOnly>
        <DeepDive title="How slowly, and why area zero needs one more step" accentColor="fuchsia">
          <p>
            The fall is slow. Optimising the bound α²ᵏ + 2(1 − α) gives α with α²ᵏ⁻¹ = 1/k, and the bound then shrinks roughly like (log k)/k. A tree whose
            2ᵏ slivers have width about δ has k about log₂(1/δ), so by this bound its area falls roughly like log log(1/δ) / log(1/δ): far slower than any power of
            δ. That slowness is no accident of this
            construction: in the plane, any union of δ-tubes pointing in all directions has area at least about 1/log(1/δ), as{' '}
            <Link href="/kakeya-conjecture/the-plane-is-full" className={LINK}>
              The Plane Is Full
            </Link>{' '}
            shows.
          </p>
          <p>
            A Perron tree always has positive area. To get a set of area exactly zero, one needs a limiting process: nest ever finer constructions inside each other
            so that the areas tend to zero while, in the limit, a whole unit segment survives in every direction. Besicovitch did this. The details need some care,
            because a limit of sets can lose segments, but the result is a theorem: there are compact sets in the plane of Lebesgue measure zero that contain a unit
            segment in every direction. For measure zero itself, see{' '}
            <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Direction in the Plane"
          theme="fuchsia"
          description={
            <p>
              One tree covers only a quarter turn of directions. A second tree turned through 90° covers the rest, since a segment pointing one way also points the
              opposite way. Drag on the dial to pick a direction, and slide the second tree over the first to save area.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <FullCover />
        </ClientOnly>
        <DeepDive title="Measure zero is not the end" accentColor="fuchsia">
          <p>
            Besicovitch sets settle Kakeya’s question for sets that only need to contain the needle in every direction: their area can be as small as you like, or
            zero. Turning the needle continuously is a slightly different demand, and it too can be met in arbitrarily small area, by a trick that moves the cost
            from area into distance. That is the subject of{' '}
            <Link href="/kakeya-conjecture/turning-in-no-area" className={LINK}>
              Turning in No Area
            </Link>
            .
          </p>
          <p>
            Area zero makes these sets sound negligible, yet they contain a whole segment in every direction. The Kakeya conjecture is the statement that they are
            nevertheless large in a finer sense: as large as possible in dimension. Measuring that is the job of{' '}
            <Link href="/kakeya-conjecture/measuring-the-unmeasurable" className={LINK}>
              Measuring the Unmeasurable
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Cutting a triangle into slivers and sliding them, without turning, keeps a unit segment in every direction of its fan while the area shrinks.</li>
          <li>After k rounds with overlap factor α, the Perron tree has area at most α²ᵏ + 2(1 − α) times the triangle, which can be made as small as you like.</li>
          <li>The exact area falls only slowly with depth, and levels off unless α creeps towards 1 as the depth grows.</li>
          <li>Two trees turned a quarter turn apart hold a unit segment in every direction of the plane; a limiting process gives such sets of area zero (Besicovitch).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/the-smallest-convex-region" className={LINK}>
            The Smallest Convex Region
          </Link>{' '}
          for the convex case, where the answer is 1/√3,{' '}
          <Link href="/kakeya-conjecture/turning-in-no-area" className={LINK}>
            Turning in No Area
          </Link>{' '}
          for moving a needle inside a tree, and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for sets of measure zero.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
