import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LassoIt } from '@/components/Poincare/Question/LassoIt';
import { HolesFromInside } from '@/components/Poincare/Question/HolesFromInside';
import { TwoBalls } from '@/components/Poincare/Question/TwoBalls';

export const metadata: Metadata = {
  title: 'The Question | Poincaré Conjecture | MathAtlas',
  description:
    'Draw a loop on a sphere or a torus and pull it tight: it shrinks to a point or snags round the hole. Stretch a rubber band round holes you cannot see from outside, then glue two balls into the 3-sphere and fly across the seam, to meet the question Poincaré asked in 1904.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheQuestionPage() {
  return (
    <PoincarePageLayout slug="the-question">
      <PageHeader title="The Question" theme="rose">
        <p>
          Lasso a ball and the rope slides off; lasso a doughnut through its hole and the rope catches. In 1904 Henri Poincaré asked whether that simple test, whether
          every loop can be pulled tight to a point, is enough to recognise the simplest three-dimensional space of all, the 3-sphere. It took almost a century to answer.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Lasso it"
          theme="rose"
          description={
            <p>
              Pick a loop, or switch on drawing and drag one onto the surface, then press Play to pull it tight. On the sphere every loop shrinks to a point; on the torus,
              try a loop round the hole or through it and watch it snag.
            </p>
          }
        />
        <LassoIt />
        <DeepDive title="Simply connected, and the statement" accentColor="rose">
          <p>
            <strong>Loops and shrinking.</strong> A loop in a space X is a continuous map from a circle into X. It <em>can be shrunk to a point</em> (is{' '}
            <em>null-homotopic</em>) if there is a continuous family of loops, all in X, starting with it and ending with a constant loop. A space is{' '}
            <strong>simply connected</strong> if it is connected and every loop in it can be shrunk this way. In the language of{' '}
            <Link href="/poincare-conjecture/the-fundamental-group" className={LINK}>
              the fundamental group
            </Link>
            , X is simply connected exactly when π₁(X) is trivial.
          </p>
          <p>
            <strong>Why the torus loop really snags.</strong> The flow in the demo is a picture, not a proof: a loop that stops under one particular flow might still shrink
            some other way. The proof uses the winding numbers. Cut the torus open into the square shown beside the length chart; following the loop across the glued sides
            and adding up the crossings gives a pair of whole numbers (p, q). Under any continuous deformation these numbers can only change continuously, and whole numbers
            that change continuously do not change at all. A constant loop has (0, 0), so a loop with (p, q) ≠ (0, 0) can never be shrunk. The length bound is just as
            concrete: on a torus with radii R and r the surface metric is ds² = (R + r cos v)² du² + r² dv² ≥ (R − r)² du² + r² dv², the metric of a flat torus, where the
            shortest (p, q) loop is a straight line of length 2π√(p²(R − r)² + q²r²). For a loop round the hole, (1, 0), that is 2π(R − r), the length of the inner equator,
            and the demo’s snagged loop settles exactly there.
          </p>
          <p>
            <strong>The question.</strong> A <em>3-manifold</em> is a space that looks like ordinary three-dimensional space near each of its points. The Poincaré
            conjecture says: <em>every closed, connected, simply connected 3-manifold is homeomorphic to the 3-sphere S³</em>. Closed means compact (it can be covered by
            finitely many small pieces; it does not run off to infinity) and without boundary. Each word earns its place. Ordinary space ℝ³ is connected and simply
            connected, but not compact. A solid ball is compact and simply connected, but it has a boundary. The product S² × S¹ (each point of a circle carries a whole
            sphere) is closed and connected, but the loop that runs once round the circle direction cannot be shrunk, so it is not simply connected. Remove any one of
            the conditions and the conclusion fails; keep all three and, as Perelman proved, only S³ is left.
          </p>
          <p>
            See also{' '}
            <Link href="/geometric-flows/curve-shortening-flow" className={LINK}>
              Curve-Shortening Flow
            </Link>{' '}
            for the smooth flow this demo imitates, and{' '}
            <Link href="/topology/fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>{' '}
            in the Topology module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Holes you cannot see from inside"
          theme="rose"
          description={
            <p>
              Drag the handles to stretch a rubber band, tap the sheet to punch holes or fill them in, then press Play to shrink the band. It catches on every hole it
              goes round, and the badge on each hole counts how many times.
            </p>
          }
        />
        <HolesFromInside />
        <DeepDive title="Testing a space from the inside" accentColor="rose">
          <p>
            <strong>An inside test.</strong> Nothing in the rubber-band test needs a view from outside. A creature living in the sheet, unable to see the holes, could still
            find them: it stretches a band, shrinks it, and notices when the band refuses to shrink. That is what makes simple connectivity useful for Poincaré’s
            question. We live inside three-dimensional space and cannot step outside it to look at its shape, but loops are something we can, in principle, test from
            within.
          </p>
          <p>
            <strong>Winding numbers, and what they miss.</strong> The winding number of a loop round a point c is the total angle it turns through, seen from c, divided by
            2π. It does not change as the loop is deformed without passing through c, which is why the band, kept out of every hole, keeps its badges as it shrinks. In
            the annulus a loop can be shrunk exactly when it winds zero times round the hole: the fundamental group is ℤ, one whole number for each loop. With two or more
            holes, winding numbers no longer tell the whole story. A band that goes round hole a, then hole b, then back round a the other way, then back round b the
            other way, winds zero times round each, yet it cannot be shrunk. The fundamental group of a plane with two holes is the free group on two letters, where ab
            and ba are different; see also{' '}
            <Link href="/poincare-conjecture/the-fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>
            .
          </p>
          <p>
            <strong>Surfaces settle it.</strong> For closed surfaces the loop test is decisive. The sphere is simply connected, and it is the only closed surface that is:
            every other one, the torus, the surfaces with more handles, the Klein bottle and the other non-orientable ones, has a loop that snags. This follows from the
            classification of closed surfaces in{' '}
            <Link href="/poincare-conjecture/surfaces-classified" className={LINK}>
              Surfaces, Classified
            </Link>
            , which lists them all. Poincaré’s question is whether the same is true one dimension up.
          </p>
          <p>
            <strong>Other dimensions.</strong> Above three dimensions the plain loop test is not enough (the product S² × S² is closed and simply connected but is not the
            4-sphere), and the right question asks for a space with the same homotopy type as a sphere. In that form it was answered first in high dimensions, by Stephen
            Smale for dimension five and above in 1961, and then by Michael Freedman for dimension four in 1982. Three dimensions turned out to be the hardest; see{' '}
            <Link href="/poincare-conjecture/higher-dimensions-first" className={LINK}>
              Higher Dimensions First
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two balls make a 3-sphere"
          theme="rose"
          description={
            <p>
              Press Glue and inflate to turn two flat discs into a sphere, then press Play and follow the walker across the seam. In step 2, fly a ship through two solid
              balls glued the same way, and pull its route tight.
            </p>
          }
        />
        <TwoBalls />
        <DeepDive title="The 3-sphere, and where the question came from" accentColor="rose">
          <p>
            <strong>The 3-sphere.</strong> The ordinary sphere S² is the set of points at distance 1 from the origin in ℝ³. The 3-sphere is the same thing one dimension
            up: S³ = {'{'}(w, x, y, z) : w² + x² + y² + z² = 1{'}'}, a three-dimensional space sitting in ℝ⁴. Its upper half, where w ≥ 0, is a solid ball in disguise:
            forgetting w sends it one-to-one onto the ball x² + y² + z² ≤ 1. The lower half is another ball, and the two halves meet where w = 0, which is a copy of S².
            So S³ is two solid balls with their boundary spheres glued point to point, exactly as S² is two discs glued along their rims. The demo uses a slightly
            different picture of each ball, with distance from the centre equal to distance in S³ from the pole, so that the ship flies at a steady speed.
          </p>
          <p>
            <strong>Closed and simply connected.</strong> S³ is closed: it is bounded and contains its limit points, so it is compact, and every point, including those on
            the glued seam, has a neighbourhood that looks like ordinary space, so there is no boundary. It is simply connected: a loop can be wiggled slightly so that it
            misses one point of S³ (a curve is too thin to fill a three-dimensional space), and S³ with a point removed is a copy of ℝ³ (by stereographic projection, the
            subject of{' '}
            <Link href="/poincare-conjecture/the-three-sphere" className={LINK}>
              The 3-Sphere
            </Link>
            ), where any loop shrinks along straight lines to a point. The conjecture says that S³ is the only closed 3-manifold with these properties.
          </p>
          <p>
            <strong>History.</strong> Henri Poincaré founded the topology of manifolds in his 1895 memoir <em>Analysis Situs</em> and a series of supplements to it. In a
            paper of 1900 he claimed that a 3-manifold with the same homology as the 3-sphere must be the 3-sphere. Then he found a counterexample, now called the
            Poincaré homology sphere, which has the homology of S³ but a fundamental group with 120 elements (see{' '}
            <Link href="/poincare-conjecture/poincares-homology-sphere" className={LINK}>
              Poincaré’s Homology Sphere
            </Link>
            ). At the end of the fifth supplement, the <em>Cinquième complément à l’Analysis Situs</em> of 1904, he asked the sharper question, with the fundamental group
            in place of homology, and left it open.
          </p>
          <p>
            <strong>The answer.</strong> The question resisted the twentieth century, and in 2000 the Clay Mathematics Institute made it one of its seven Millennium Prize
            Problems, announced in Paris. In papers posted in 2002 and 2003, Grigori Perelman proved it, by completing Richard Hamilton’s programme of deforming a shape by
            Ricci flow until its geometry becomes clear; the lessons from{' '}
            <Link href="/poincare-conjecture/ricci-flow" className={LINK}>
              Ricci Flow
            </Link>{' '}
            onward tell that story. Perelman declined both the Fields Medal and the Millennium Prize. See also{' '}
            <Link href="/geometric-flows/poincare-conjecture" className={LINK}>
              The Poincaré Conjecture
            </Link>{' '}
            in the Geometric Flows module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>On a sphere every loop can be pulled tight to a point; on a torus a loop round or through the hole snags.</li>
          <li>A space where every loop shrinks is simply connected, and this can be tested from inside the space.</li>
          <li>The 3-sphere S³ is two solid balls glued along their boundary spheres: closed, with no edge, and simply connected.</li>
          <li>Poincaré asked in 1904 whether every closed, simply connected 3-manifold is S³; Perelman proved it in 2002–2003.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
