import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PalJoinDemo } from '@/components/KakeyaConjecture/NoArea/PalJoinDemo';
import { TreeTurn } from '@/components/KakeyaConjecture/NoArea/TreeTurn';
import { AreaVsReach } from '@/components/KakeyaConjecture/NoArea/AreaVsReach';

export const metadata: Metadata = {
  title: 'Turning in No Area | The Kakeya Conjecture | MathAtlas',
  description:
    'Pál joins move a needle between parallel lines in as little area as you like, so it can be turned around inside two Perron trees. The area swept is computed exactly; the catch is how far the needle must travel.',
};

const LINK = 'text-module hover:underline';

export default function TurningInNoAreaPage() {
  return (
    <KakeyaConjecturePageLayout slug="turning-in-no-area">
      <PageHeader title="Turning in No Area" theme="fuchsia">
        <p>
          A Perron tree holds a unit segment in every direction in very little area. Kakeya asked for more: a region in which the needle can be <em>turned</em>,
          moving continuously from one direction to the next. Inside a single sliver of the tree the needle can turn, pivoting at the top corner. The trouble is
          getting from one sliver to the next. The two slivers hold the needle in the same direction but in different places, on two parallel lines.
        </p>
        <p>
          The way across is a <strong>Pál join</strong>. It moves a needle from one line to a parallel line while sweeping as little area as you
          like, provided the needle is allowed to travel far. With it, Besicovitch showed in 1928 that a needle can be turned around in arbitrarily small area.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Pál Join"
          theme="fuchsia"
          description={
            <p>
              The needle starts on the lower line and must end up on the upper one, pointing the same way. Play the join and watch the close-ups: two thin blue sectors
              are all the area it sweeps. Lengthen the excursion and both sectors get thinner.
            </p>
          }
        />
        <ClientOnly minHeight={820}>
          <PalJoinDemo />
        </ClientOnly>
        <DeepDive title="Why the area is exactly the turning angle" accentColor="fuchsia">
          <p>
            Sliding the needle along its own line sweeps no area: every point it passes over is a point of that line, and a line has no area. So only the two turns
            cost anything. The first turns the needle by θ about its tail at P, sweeping a sector of radius 1 and angle θ, area θ/2. Then the needle slides along the
            new line m until its head reaches the upper line at Q, a distance L from P. The second turn, by θ the other way about the head at Q, sweeps another sector
            of area θ/2. The first sector lies on one side of m and the second on the other, so they never overlap, and the total is exactly θ.
          </p>
          <p>
            The geometry fixes θ: the line m climbs a height d over a length L, so sin θ = d/L. Doubling L roughly halves θ. As L grows without bound, the area tends
            to 0 while the distance travelled grows without bound. The needle never needs more area; it needs more room.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Turning Inside the Trees"
          theme="fuchsia"
          description={
            <p>
              Two Perron trees, a quarter turn apart, hold a unit segment in every direction. Turn the needle in each sliver about its top corner, then Pál-join it to
              the next sliver, all the way through 180°. The whole motion’s swept area is computed exactly.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <TreeTurn />
        </ClientOnly>
        <DeepDive title="Adding up the cost" accentColor="fuchsia">
          <p>
            The needle sweeps three kinds of thing. The turns inside the slivers sweep sectors of radius 1 that lie inside the slivers, so together they cost at most
            the area of the trees. The slides sweep nothing. The joins cost Σ arcsin(dᵢ/L), where dᵢ is the gap between consecutive parallel lines. So the area swept
            is at most
          </p>
          <p className="text-center font-mono">area of the trees + Σ arcsin(dᵢ/L).</p>
          <p>
            Given ε, make the trees deep enough that their area is below ε/2, and then make L large enough that the joins cost less than ε/2. The needle turns all the
            way round in area less than ε. Each depth has a fixed number of joins, so for each depth there is a large enough L. This is Besicovitch’s 1928 answer to
            Kakeya: there is no smallest area. The exact swept area in the demo is usually well below the bound, because the sectors inside the slivers overlap.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Area Against Room"
          theme="fuchsia"
          description={
            <p>
              Each curve is one depth of tree: the area of the motion against the excursion length. Pick a target area and the demo finds the cheapest depth and the
              excursion it needs. Smaller areas push the motion further out.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <AreaVsReach />
        </ClientOnly>
        <DeepDive title="How much room is really needed" accentColor="fuchsia">
          <p>
            The construction above trades area for distance, which raises the question of whether the trade is forced. It is not: the room can be kept bounded. In
            1942 H. J. Van Alphen gave Kakeya needle sets of arbitrarily small area lying inside a circle of radius 2 + ε.
          </p>
          <p>
            Another question is whether the region can be simply connected, with no holes. In 1965 Bloom and Schoenberg, independently, gave simply connected needle
            sets with area approaching π(5 − 2√2)/24 ≈ 0.2843, and Schoenberg conjectured that this was the least possible for simply connected sets. F.
            Cunningham Jr. showed in 1971, in the American Mathematical Monthly, that it is not: for every ε {'>'} 0 there is a simply connected needle set of area
            less than ε inside a disc of radius 1. So the needle can be turned in as little area as you like, with no holes, inside a disc of radius 1.
          </p>
          <p>
            None of this rescues Kakeya’s intuition that turning a needle should take a definite amount of space. What survives is subtler. These sets have tiny area,
            but they cannot be small in dimension; measuring that is the subject of{' '}
            <Link href="/kakeya-conjecture/measuring-the-unmeasurable" className={LINK}>
              Measuring the Unmeasurable
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Sliding a needle along its own line sweeps no area; only turning costs area.</li>
          <li>A Pál join moves a needle to a parallel line a distance d away sweeping area exactly θ, where sin θ = d/L and L is how far it travels.</li>
          <li>Turning inside the slivers of two Perron trees, with Pál joins between them, turns the needle around in area at most the trees’ area plus Σ arcsin(dᵢ/L).</li>
          <li>So a needle can be turned in arbitrarily small area (Besicovitch, 1928), even inside a disc of radius 1 and with no holes (Cunningham, 1971).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/turning-a-needle" className={LINK}>
            Turning a Needle
          </Link>{' '}
          for the cost of each kind of move,{' '}
          <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
            Besicovitch Sets
          </Link>{' '}
          for the trees themselves,{' '}
          <Link href="/kakeya-conjecture/measuring-the-unmeasurable" className={LINK}>
            Measuring the Unmeasurable
          </Link>{' '}
          for what is left to measure, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits and compactness.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
