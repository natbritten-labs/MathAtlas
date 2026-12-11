import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { FreeNeedle } from '@/components/KakeyaConjecture/Needle/FreeNeedle';
import { RegionTurn } from '@/components/KakeyaConjecture/Needle/RegionTurn';
import { EverSmaller } from '@/components/KakeyaConjecture/Needle/EverSmaller';

export const metadata: Metadata = {
  title: 'Turning a Needle | The Kakeya Conjecture | MathAtlas',
  description:
    'Kakeya’s 1917 question: the smallest region in which a unit needle can be turned around. Drag a needle and measure the area it sweeps, then turn it in a disc, a deltoid and Pál’s triangle.',
};

const LINK = 'text-module hover:underline';

export default function TurningANeedlePage() {
  return (
    <KakeyaConjecturePageLayout slug="turning-a-needle">
      <PageHeader title="Turning a Needle" theme="fuchsia">
        <p>
          In 1917 Sōichi Kakeya asked a question that needs nothing but a needle and a table. A needle of length 1 lies flat. What is the smallest area of a region
          in which it can be turned completely around, so that it ends up pointing the other way? The needle may slide as well as turn, and the region may have
          any shape at all.
        </p>
        <p>
          The answers look tame at first: a disc, then Kakeya’s own guess, a three-cornered deltoid with half the disc’s area. Then the problem breaks open. On this
          page every motion is computed and every area measured as the needle moves.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Your Turn"
          theme="fuchsia"
          description={
            <p>
              Drag the needle. Grab the white end to swing it about the other end, or grab the middle to slide it. The blue shading is everything the needle has passed
              over. Turn it end for end while shading as little as you can.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <FreeNeedle />
        </ClientOnly>
        <DeepDive title="What each kind of move costs" accentColor="fuchsia">
          <p>
            Any motion of a rigid needle in the plane is built from slides and swings. A slide along the needle’s own line covers nothing new: the needle passes over
            points it already covered, so it sweeps zero area. A slide sideways by a distance d sweeps a parallelogram of area d·sin φ, where φ is the angle between
            the motion and the needle. A swing through an angle θ about one end sweeps a sector of radius 1 and area θ/2; the same swing about the middle sweeps two
            sectors of radius ½, area θ/4.
          </p>
          <p>
            So spinning about the middle turns the needle in a disc of area π/4 ≈ 0.785, while swinging about an end needs a half-disc of area π/2. The cheap moves
            are slides along the needle, and the whole difficulty is that they do not turn it. Every clever construction on this page, and in{' '}
            <Link href="/kakeya-conjecture/turning-in-no-area" className={LINK}>
              Turning in No Area
            </Link>
            , is a way of trading turning for sliding.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Three Classical Answers"
          theme="fuchsia"
          description={
            <p>
              Play each motion and watch the swept area fill the region. The disc is the obvious answer, the deltoid was Kakeya’s guess, and Pál’s triangle is the best
              convex region.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <RegionTurn />
        </ClientOnly>
        <DeepDive title="Kakeya’s deltoid and Pál’s triangle" accentColor="fuchsia">
          <p>
            Kakeya posed the problem in 1917, and in the same year he and Fujiwara wrote on the convex case. The deltoid is the curve traced by a point on
            a circle rolling inside a circle three times as large. Written as z(t) = r(2e<sup>it</sup> + e<sup>−2it</sup>), the chord from z(σ) to z(σ + π) is
            −4r·e<sup>iσ</sup>: it always has length 4r, it points in direction σ, and it touches the curve. With r = ¼ that chord is our needle, and as σ runs from 0
            to π it turns end for end. The deltoid’s area is 2πr² = π/8 ≈ 0.393, half the disc. Kakeya suspected it was the smallest region possible.
          </p>
          <p>
            For convex regions the answer is known exactly. Gyula Pál proved in 1921 that the smallest convex region in which a unit needle can be turned is the
            equilateral triangle of height 1, with area 1/√3 ≈ 0.577. The motion is the one on screen: a 60° swing about a corner, whose arc of radius 1 just
            reaches the opposite side, then a slide along a side of length 2/√3, three times over. See{' '}
            <Link href="/kakeya-conjecture/the-smallest-convex-region" className={LINK}>
              The Smallest Convex Region
            </Link>{' '}
            for why no convex region does better.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Ever Smaller"
          theme="fuchsia"
          description={
            <p>
              Besicovitch’s answer, computed. Each extra level splits the triangles into twice as many slivers and slides them together. The exact area keeps falling,
              with no floor, while a unit segment survives in every direction.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <EverSmaller />
        </ClientOnly>
        <DeepDive title="There is no smallest region" accentColor="fuchsia">
          <p>
            Abram Besicovitch had already built, in 1919, a set of zero area containing a unit segment in every direction, while working on a question about Riemann
            integration; it was published in Perm during the Russian civil war and little noticed. In 1928 he adapted it to Kakeya’s problem: a unit needle can be
            turned around in a region of area less than any ε &gt; 0. Oskar Perron simplified the construction the same year, and the pictures here follow
            Schoenberg’s 1962 version of Perron’s tree. Turning the needle inside such a tree also needs Pál joins, which cost as little area as you like but send
            the needle a long way out; see{' '}
            <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
              Besicovitch Sets
            </Link>{' '}
            and{' '}
            <Link href="/kakeya-conjecture/turning-in-no-area" className={LINK}>
              Turning in No Area
            </Link>
            .
          </p>
          <p>
            That kills the needle problem as a question about area. What survives is a question about size in a finer sense: a set with a unit segment in every
            direction can have zero area, but is it still two-dimensional? In the plane the answer is yes (Roy Davies, 1971). The Kakeya conjecture asks the same in
            every dimension, and it was proved in three dimensions only in 2025. For a shorter first look at the same story, see{' '}
            <ModuleLink href="/frontier-geometry/turning-a-needle">Turning a Needle in Frontier Geometry</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Kakeya asked in 1917 for the smallest region in which a unit needle can be turned around.</li>
          <li>Spinning about the middle needs a disc of area π/4; Kakeya’s deltoid needs π/8; Pál’s triangle, the best convex region, needs 1/√3.</li>
          <li>Slides along the needle’s own line cost no area, which is the loophole every small construction exploits.</li>
          <li>Besicovitch showed in 1928 that there is no smallest region: the area can be as small as you like.</li>
          <li>The question that survives is about dimension, not area: the Kakeya conjecture.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/measuring-the-unmeasurable" className={LINK}>
            Measuring the Unmeasurable
          </Link>{' '}
          for dimension, and{' '}
          <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the state of the conjecture in December 2026.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
