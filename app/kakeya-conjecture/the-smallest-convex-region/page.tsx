import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ChordEditor } from '@/components/KakeyaConjecture/Convex/ChordEditor';
import { ShapeRanking } from '@/components/KakeyaConjecture/Convex/ShapeRanking';
import { NonConvex } from '@/components/KakeyaConjecture/Convex/NonConvex';

export const metadata: Metadata = {
  title: 'The Smallest Convex Region | The Kakeya Conjecture | MathAtlas',
  description:
    'Pál’s theorem of 1921: among convex regions with a unit chord in every direction, the equilateral triangle of height 1 has the least area, 1/√3. Edit a shape, measure its chords and try to beat the triangle.',
};

const LINK = 'text-module hover:underline';

export default function TheSmallestConvexRegionPage() {
  return (
    <KakeyaConjecturePageLayout slug="the-smallest-convex-region">
      <PageHeader title="The Smallest Convex Region" theme="fuchsia">
        <p>
          Kakeya’s question has a tame version. Ask that the region be <strong>convex</strong>: whenever it contains two points, it contains the straight segment
          between them, so it has no dents, holes or arms. Then the question has a clean answer, found by Gyula Pál in 1921. The smallest convex region in which a
          needle of length 1 can be turned around is the equilateral triangle of height 1, with area 1/√3 ≈ 0.577.
        </p>
        <p>
          For convex regions there is a simpler way to say what the region must do: it must contain a segment of length 1 pointing in every direction. This page
          measures exactly that, for any shape you draw.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Chord in Every Direction"
          theme="fuchsia"
          description={
            <p>
              Drag the corners of the blue shape. The plot on the right shows, for each direction, the longest chord the shape has in that direction: green where it
              reaches length 1, rose where it falls short. Scale to fit enlarges or shrinks the shape until the shortest of those chords is exactly 1, and then its area
              can be compared with the triangle’s.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ChordEditor />
        </ClientOnly>
        <DeepDive title="Why, for convex regions, a chord in every direction is enough" accentColor="fuchsia">
          <p>
            Any region in which the needle can be turned around obviously contains a unit segment in every direction: just look at the needle as it passes through
            each direction. For a general region the converse fails, and that failure is the subject of{' '}
            <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
              Besicovitch Sets
            </Link>{' '}
            and{' '}
            <Link href="/kakeya-conjecture/turning-in-no-area" className={LINK}>
              Turning in No Area
            </Link>
            . For a convex region K it holds.
          </p>
          <p>
            Here is the idea. Suppose K contains unit segments s₁ and s₂ in two nearby directions θ₁ and θ₂. Move each end of the needle in a straight line from its
            place on s₁ to its place on s₂. By convexity every intermediate segment lies in K, and its direction turns steadily from θ₁ to θ₂. Its length dips a
            little below 1 on the way, but never below cos((θ₂ − θ₁)/2). So a needle slightly shorter than 1 can be carried through any finite chain of nearby
            directions, all the way round. A compactness argument then removes the word “slightly”: the needle of length exactly 1 can be turned too.
          </p>
          <p>
            For a convex polygon, the longest chord in a given direction always lies on a line through a corner, which is why the demo can compute it exactly. And the
            shortest of the longest chords, taken over all directions, equals the least <em>width</em> of the region, the narrowest gap between two parallel lines
            that sandwich it. The stats confirm this on every shape you draw. So Pál’s theorem can be stated as a fact about width: a convex region whose width is at
            least 1 in every direction has area at least 1/√3.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Ranking the Shapes"
          theme="fuchsia"
          description={
            <p>
              The obvious candidates, each scaled to least width 1 and measured, are ranked by area below. Then a random search tries to beat them all, moving one
              corner of a polygon at a time and keeping any move that lowers the scaled area.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ShapeRanking />
        </ClientOnly>
        <DeepDive title="A sketch of Pál’s theorem" accentColor="fuchsia">
          <p>
            Kakeya posed the needle problem in 1917, and the same year Fujiwara and Kakeya considered the convex case. Pál settled it in a paper in
            Mathematische Annalen in 1921. One way to see why the answer is a triangle uses two facts about adding shapes. The Minkowski sum of two convex regions A
            and B is the set of all sums a + b, and for a fraction t the blend (1 − t)A + tB is convex too. Width adds under this blend, so if A and B both have width
            at least 1 in every direction, so does every blend. Area, on the other hand, bends the other way: by the Brunn–Minkowski inequality the square root of
            the area of the blend is at least the blend of the square roots.
          </p>
          <p>
            So the square root of area is a concave function on the family of convex regions of width at least 1, and a concave function takes its least value at
            the extreme members of the family, those that are not a blend of two different shapes. In the plane the convex regions that cannot be split as a
            Minkowski sum in a non-trivial way are the triangles (and segments, which have width 0). That leaves a calculation about triangles. A triangle with
            least altitude 1 has area half its longest side, and its longest side is opposite its largest angle, which is at least 60°. With the altitude on that
            side fixed at 1, the side is shortest when the two other angles are equal and the largest angle is exactly 60°: the equilateral triangle, with side
            2/√3 and area 1/√3.
          </p>
          <p>
            This is a sketch: the step from “concave” to “least at an extreme member” needs care in an infinite-dimensional family. The search in the demo is not a
            proof either, but it is a fair test. Starting from random polygons, it should never finish below 1/√3, and it keeps landing on near-equilateral triangles.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why Convexity Matters"
          theme="fuchsia"
          description={
            <p>
              Drop convexity and the triangle is beaten at once. Kakeya’s deltoid and a pair of Perron trees each hold a unit segment in every direction with less area
              than the triangle. Their convex hulls, which are convex sets with the same property, cannot.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <NonConvex />
        </ClientOnly>
        <DeepDive title="What convexity was doing" accentColor="fuchsia">
          <p>
            In a convex region the unit segments in different directions are forced to share space: the region contains the whole convex hull of any two of them.
            That is what makes the area add up to at least 1/√3. A non-convex region can keep its segments in thin arms that overlap only where they must. The
            deltoid, with area π/8 ≈ 0.393, does this with three curved arms, and Kakeya suspected it was the best possible. It is not. The Perron trees
            in the demo are the first step of a construction that drives the area towards zero, which is where{' '}
            <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
              Besicovitch Sets
            </Link>{' '}
            picks up the story.
          </p>
          <p>
            One thing survives the loss of convexity. The convex hull of any set with a unit segment in every direction is convex and has the same property, so by
            Pál’s theorem the hull always has area at least 1/√3. Small Kakeya sets are spread out: they are mostly empty space inside a hull that is not small at all.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A convex region can turn a unit needle around exactly when it contains a unit segment in every direction.</li>
          <li>For a convex polygon the shortest of its longest chords equals its least width, and both can be computed exactly.</li>
          <li>Pál (1921): among convex regions of width at least 1 in every direction, the equilateral triangle of height 1 has the least area, 1/√3.</li>
          <li>Without convexity the triangle is beaten: the deltoid needs π/8, and Perron trees need less still. The convex hull of any such set still needs 1/√3.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/turning-a-needle" className={LINK}>
            Turning a Needle
          </Link>{' '}
          for the triangle in motion,{' '}
          <Link href="/kakeya-conjecture/besicovitch-sets" className={LINK}>
            Besicovitch Sets
          </Link>{' '}
          for what happens without convexity, and{' '}
          <ModuleLink href="/geometry">Geometry and Trigonometry</ModuleLink> for triangles, areas and widths.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
