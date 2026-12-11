import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { BrouwerDemo } from '@/components/Topology/FixedPoints/BrouwerDemo';
import { SpernerDemo } from '@/components/Topology/FixedPoints/SpernerDemo';
import { HairyBall } from '@/components/Topology/FixedPoints/HairyBall';
import { BorsukUlamDemo } from '@/components/Topology/FixedPoints/BorsukUlamDemo';

export const metadata: Metadata = {
  title: 'Fixed Points | Topology | MathAtlas',
  description:
    'Brouwer’s fixed-point theorem on the interval and a disc you stir, Sperner’s lemma on a triangle you colour with the door-to-door walk run step by step, the hairy ball theorem with bald spots and their indices, and Borsuk–Ulam with the ham sandwich cut.',
};

const LINK = 'text-module hover:underline';

export default function FixedPointsPage() {
  return (
    <TopologyPageLayout slug="fixed-points">
      <PageHeader title="Fixed Points" theme="purple">
        <p>
          Stir a cup of coffee and let it settle: some point of the surface ends up exactly where it started. Crumple a map of a country and drop it on the
          country: some point of the map lies on the place it shows. These are instances of theorems that say a continuous map <em>must</em> do something,
          without saying where. Their proofs are topological, through winding numbers, degree or a clever counting argument, and the same ideas give the hairy
          ball theorem, opposite points with the same temperature and a fair way to cut a sandwich.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Brouwer’s Fixed-Point Theorem"
          theme="purple"
          description={
            <p>
              Every continuous map from a closed interval, a closed disc or a closed ball to itself leaves some point where it was. On the interval, drag the graph;
              on the disc, stir it, and a winding-number search finds the point that does not move.
            </p>
          }
        />
        <ClientOnly minHeight={780}>
          <BrouwerDemo />
        </ClientOnly>
        <DeepDive title="Proofs by winding number and by retraction" accentColor="purple">
          <p>
            <strong>Interval.</strong> If f maps [0, 1] into itself then g(x) = f(x) − x has g(0) ≥ 0 and g(1) ≤ 0, so it vanishes somewhere by the
            intermediate value theorem (see{' '}
            <Link href="/topology/connectedness" className={LINK}>
              Connectedness
            </Link>
            ).
          </p>
          <p>
            <strong>Disc.</strong> Let v(p) = f(p) − p. On the boundary circle f(p) lies in the disc, so v(p) points inwards or is zero. If it is never zero, v
            winds once round 0 as p goes round the boundary, because it can be turned into the inward normal −p without passing through 0. If v had no zero at
            all, shrinking the circle to a point would deform this loop to a constant one, and the winding number would drop from 1 to 0, which cannot happen
            continuously. So v has a zero. The demo uses exactly this: it splits the square into quarters, keeps a quarter whose boundary still sees winding
            number 1, and repeats.
          </p>
          <p>
            Equivalently: there is no continuous retraction of the disc onto its boundary circle. If f had no fixed point, the ray from f(p) through p would
            meet the circle at a point r(p), and r would be such a retraction. The same argument works in every dimension, with degree in place of winding
            number.
          </p>
          <p>
            Henri Poincaré proved an equivalent result in 1886, and Piers Bohl proved the three-dimensional case in 1904, though his work went unnoticed.
            L. E. J. Brouwer proved the case of three dimensions in 1909, Jacques Hadamard the general case for differentiable maps in 1910, and Brouwer the
            general continuous case in a paper in <em>Mathematische Annalen</em> volume 71 (1911). Iteration does not find the fixed point in general: click a
            point in the stirred disc to see its orbit circle round without settling.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Sperner’s Lemma"
          theme="purple"
          description={
            <p>
              Cut a triangle into small triangles and colour the vertices with three colours, under one rule: corners get different colours, and a vertex on an
              edge of the big triangle uses only the colours of that edge’s two corners. Then some small triangle shows all three colours, and in fact an odd
              number do. The door-to-door walk finds one.
            </p>
          }
        />
        <ClientOnly minHeight={780}>
          <SpernerDemo />
        </ClientOnly>
        <DeepDive title="Why the walk works, and fair division" accentColor="purple">
          <p>
            Call an edge with colours rose and sky a door. On the bottom edge of the big triangle the colours run from rose to sky using only those two, so the
            number of doors there is odd. Inside, a small triangle has two doors if it is coloured rose, rose, sky or rose, sky, sky, one door if it has all
            three colours, and none otherwise. Walk in through a boundary door: every triangle you enter either has all three colours (stop) or exactly one
            other door (go through it). You can never revisit a triangle, since that would need a third door, so the walk ends, either at a fully coloured
            triangle or back out through another boundary door. Boundary doors pair off, an odd number cannot pair off completely, so some walk ends inside.
            Counting doors with multiplicity also shows that the number of fully coloured triangles is odd.
          </p>
          <p>
            Emanuel Sperner proved the lemma in 1928, in a paper giving a new proof of the invariance of dimension. In 1929 Bronisław Knaster, Kazimierz
            Kuratowski and Stefan Mazurkiewicz used it to prove Brouwer’s theorem: label each vertex of a fine triangulation by a barycentric coordinate
            that f decreases there, and a fully coloured triangle in finer and finer triangulations closes in on a fixed point. Unlike most fixed-point proofs, this one is an
            algorithm.
          </p>
          <p>
            The walk also divides things fairly. In Francis Su’s 1999 “rental harmony” three housemates share rent for three rooms of different quality. Points
            of the triangle are ways of splitting the rent; label each vertex of a triangulation by the housemate who owns it and the room they would choose at
            those prices, and a fully labelled small triangle is a split where each person prefers a different room, approximately. Envy-free cake cutting
            works the same way.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Hairy Ball Theorem"
          theme="purple"
          description={
            <p>
              Every continuous field of tangent arrows on a sphere is zero somewhere: you cannot comb a hairy ball flat. Mix the fields and watch the bald spots
              move; each has an index, and the indices always add up to 2. On a torus the same count is 0, and a field with no zeros exists.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <HairyBall />
        </ClientOnly>
        <DeepDive title="Indices and the Euler characteristic" accentColor="purple">
          <p>
            The <strong>index</strong> of an isolated zero is the winding number of the field round a small loop about it, measured in a chart. A source, a sink
            or a swirl has index 1, a saddle −1, and the field in the demo with a single zero has index 2 there: it is a constant flow on the plane carried onto
            the sphere by stereographic projection, so all its turning happens at the north pole.
          </p>
          <p>
            The Poincaré–Hopf theorem says that for any field with isolated zeros on a closed surface, the indices add up to the Euler characteristic: 2 for
            the sphere, 0 for the torus, 2 − 2g for a surface with g handles (see{' '}
            <Link href="/topology/surfaces" className={LINK}>
              The Classification of Surfaces
            </Link>
            ). On the sphere the sum is 2, so there must be a zero. Poincaré proved the case of the 2-sphere in 1885, Brouwer extended it to spheres of every
            even dimension in 1912, and Heinz Hopf proved the general index theorem in 1926. Odd-dimensional spheres can be combed: on S³ in ℝ⁴, (x, y, z, w) ↦
            (−y, x, −w, z) never vanishes, and its flow lines are the circles of the <ModuleLink href="/hopf-fibration">Hopf fibration</ModuleLink>.
          </p>
          <p>
            The demo finds the zeros by covering the surface with small squares of charts (the six faces of a cube, turned to a generic angle, for the sphere)
            and computing the winding number of the field round each square’s edge; a square with nonzero winding is then searched for its zero. It never uses
            the formulas for where the zeros are.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Borsuk–Ulam and the Ham Sandwich"
          theme="purple"
          description={
            <p>
              Any continuous function on a circle takes the same value at some pair of opposite points; on a sphere, any two continuous functions agree at some
              opposite pair at once. A consequence: one straight cut can halve two sets of points in the plane at the same time.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <BorsukUlamDemo />
        </ClientOnly>
        <DeepDive title="The theorem, its corollaries and its history" accentColor="purple">
          <p>
            <strong>Borsuk–Ulam.</strong> Every continuous map f from the n-sphere to ℝⁿ sends some pair of opposite points to the same place. For n = 1 the
            proof is the one in the demo: g(x) = f(x) − f(−x) changes sign when x is replaced by −x, so it has a zero. For n = 2 it says that at any moment
            some two opposite points of the Earth have the same temperature and the same pressure, provided both vary continuously.
          </p>
          <p>
            <strong>Ham sandwich.</strong> Given n solids in ℝⁿ, one hyperplane cuts each exactly in half. In the plane, for two finite sets of points, the
            demo turns a direction through half a turn, keeps a line that halves the violet set, and watches the amber balance; half a turn swaps the sides, so
            the balance passes through zero. Only the finitely many directions where two points line up can change anything, so the search is exact. Faster
            algorithms run in linear time (Lo and Steiger, 1990).
          </p>
          <p>
            The statement of Borsuk–Ulam first appears in work of Lazar Lyusternik and Lev Schnirelmann in 1930. Karol Borsuk published the first proof in
            1933, in <em>Fundamenta Mathematicae</em>, attributing the question to Stanisław Ulam. Hugo Steinhaus asked whether three solids can always be
            bisected by one plane; a 1938 note in <em>Mathesis Polska</em> credits Stefan Banach with the solution by reduction to Borsuk–Ulam. Arthur Stone
            and John Tukey proved the general version in 1942.
          </p>
          <p>
            <strong>Necklace splitting.</strong> Two thieves steal an open necklace with an even number of beads of each of n kinds and want to share every kind
            equally using as few cuts as possible. n cuts always suffice: Charles Goldberg and Douglas West proved it in 1985, and Noga Alon found a short proof
            through Borsuk–Ulam and extended it to any number of thieves in 1987.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Brouwer: every continuous map of a closed disc or ball to itself has a fixed point, because the boundary cannot be retracted to itself.</li>
          <li>Sperner: a properly coloured triangulation has an odd number of fully coloured triangles, and the door-to-door walk finds one.</li>
          <li>Hairy ball: a tangent field on the sphere must vanish, since the indices of its zeros add up to the Euler characteristic, 2.</li>
          <li>Borsuk–Ulam: a map from the sphere to the plane identifies some pair of opposite points, which gives the ham sandwich cut and fair necklace splitting.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/winding-numbers" className={LINK}>
            Winding Numbers and Degree
          </Link>{' '}
          for the counting behind these proofs,{' '}
          <Link href="/topology/applications" className={LINK}>
            Topology at Work
          </Link>{' '}
          for fair division and other uses, and <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for the homology proofs in every
          dimension.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
