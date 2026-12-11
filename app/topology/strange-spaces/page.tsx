import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { CantorSet } from '@/components/Topology/StrangeSpaces/CantorSet';
import { SpaceFilling } from '@/components/Topology/StrangeSpaces/SpaceFilling';
import { CoveringDimension } from '@/components/Topology/StrangeSpaces/CoveringDimension';

export const metadata: Metadata = {
  title: 'Strange Spaces | Topology | MathAtlas',
  description:
    'The Cantor set built step by step with exact ternary expansions, Peano and Hilbert curves that fill a square with every repeated point found exactly, and why dimension survives every homeomorphism: covers by bricks and points that cut.',
};

const LINK = 'text-module hover:underline';

export default function StrangeSpacesPage() {
  return (
    <TopologyPageLayout slug="strange-spaces">
      <PageHeader title="Strange Spaces" theme="purple">
        <p>
          Topology’s definitions are generous, and around 1900 that generosity produced a gallery of examples that broke people’s intuitions: a set with no
          length that is as large as the whole line, a curve that passes through every point of a square, spaces that look like a circle but have none of its
          holes. Each one forced a sharper question. If a curve can fill a square, is dimension even a topological idea? It is, and the proofs that it is are
          among the first great theorems of the subject.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Cantor Set"
          theme="purple"
          description={
            <p>
              Remove the middle third of a segment, then the middle third of each piece left, and keep going. What survives has total length 0, yet it has as
              many points as the whole segment, and every piece of it is a small copy of the whole.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <CantorSet />
        </ClientOnly>
        <DeepDive title="Length zero, uncountably many points" accentColor="purple">
          <p>
            After n steps 2<sup>n</sup> intervals of length 3<sup>−n</sup> remain, with total length (2/3)<sup>n</sup>, which tends to 0. A number survives every
            step exactly when it has a base-3 expansion with no digit 1: the first digit says which third it is in, the second which third of that, and so on.
            Replacing each 2 by 1 and reading the digits in base 2 maps the Cantor set onto all of [0, 1], so it is uncountable (see{' '}
            <ModuleLink href="/set-theory/uncountable-sets">Uncountable Sets</ModuleLink>). That map is the Cantor function, flat on every removed gap and still
            climbing from 0 to 1: continuous, with derivative 0 almost everywhere, and not constant.
          </p>
          <p>
            Topologically, the Cantor set is compact, has no isolated points, and is totally disconnected: its only connected pieces are single points. L. E. J.
            Brouwer showed in 1910 that every nonempty compact metric space with those three properties is homeomorphic to it, so the same set appears
            everywhere, from the tips of{' '}
            <Link href="/topology/the-jordan-curve-theorem" className={LINK}>
              Alexander’s horned sphere
            </Link>{' '}
            to the 2-adic integers. Henry Smith described such sets in 1874 and Vito Volterra in 1881; Georg Cantor’s example appeared in 1883. For its measure
            see <ModuleLink href="/measure-theory/cantor-set">The Cantor Set</ModuleLink> in Measure Theory, and for its dimension, log 2/log 3,{' '}
            <ModuleLink href="/fractals/fractal-geometry">Fractal Geometry</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Curves That Fill a Square"
          theme="purple"
          description={
            <p>
              Peano’s curve of 1890 and Hilbert’s of 1891 are continuous maps from a segment onto a whole square. Each is the limit of paths through finer and
              finer grids. Click a point of the square to find every time the limit curve passes through it.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <SpaceFilling />
        </ClientOnly>
        <DeepDive title="Continuous, onto, and never one-to-one" accentColor="purple">
          <p>
            In 1878 Cantor showed that a segment and a square have the same number of points, by a bijection that tears everything apart. In 1879 Eugen Netto
            proved that no bijection between them can be continuous. Giuseppe Peano then astonished everyone in 1890 with a continuous map that is onto, given by
            formulas on ternary digits; David Hilbert gave his geometric version, by repeated subdivision into four, the next year.
          </p>
          <p>
            Each approximating path visits every cell of a grid, and at any time t every later path is in the same cell as the k-th, so the paths converge
            uniformly and the limit is continuous. It cannot be one-to-one: a continuous bijection from the compact segment to the square would be a
            homeomorphism (see{' '}
            <Link href="/topology/compactness" className={LINK}>
              Compactness
            </Link>
            ), but removing an interior point disconnects a segment and not a square. The demo finds the repeats exactly: Hilbert’s curve passes through the
            centre of the square three times, at t = 1/6, 1/2 and 5/6.
          </p>
          <p>
            Which spaces are continuous images of a segment? Hans Hahn (1914) and Stefan Mazurkiewicz (1920) answered completely: exactly the compact, connected,
            locally connected metric spaces. A disc, a cube and the Sierpiński carpet all qualify.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why Dimension Is Topological"
          theme="purple"
          description={
            <p>
              Cover a square with small closed bricks and some point always lies in at least three of them; a segment can be covered with overlaps of two. And
              removing a single point cuts a segment in two but leaves a square in one piece. Both tell ℝ from ℝ², and the first works in every dimension.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <CoveringDimension />
        </ClientOnly>
        <DeepDive title="Invariance of domain, covering dimension and cautionary spaces" accentColor="purple">
          <p>
            After Cantor and Peano it was a real question whether ℝ<sup>m</sup> and ℝ<sup>n</sup> could be homeomorphic for m ≠ n. Brouwer settled it in 1911:
            they cannot. In 1912 he proved <strong>invariance of domain</strong>: a continuous one-to-one map from an open set of ℝ<sup>n</sup> into ℝ
            <sup>n</sup> has open image. Both rest on degree theory (see{' '}
            <Link href="/topology/winding-numbers" className={LINK}>
              Winding Numbers and Degree
            </Link>
            ). The point-removing trick only works in low dimensions: removing a point disconnects neither ℝ<sup>2</sup> nor ℝ<sup>3</sup>.
          </p>
          <p>
            Henri Lebesgue proposed in 1911 to define dimension by covers: a space has <strong>covering dimension</strong> n if every open cover can be refined
            so that no point lies in more than n + 1 sets, and n is the least such number. His covering theorem, first proved in full by Brouwer in 1913, says
            that if the n-dimensional cube is covered by finitely many closed sets, none touching two opposite faces, some point lies in at least n + 1 of them.
            So the cube has covering dimension n, and since covers are defined by open sets, the number cannot change under a homeomorphism. The brick wall
            in the demo is the n = 2 case: offset the rows and four bricks never meet, but three always do.
          </p>
          <p>
            <strong>Cautionary spaces.</strong> The <strong>Warsaw circle</strong> is the topologist’s sine curve (see{' '}
            <Link href="/topology/connectedness" className={LINK}>
              Connectedness
            </Link>
            ) closed up by an arc. It looks like a circle from a distance, and it does separate the plane into two pieces, but no loop in it can go all the way
            round, so its fundamental group is trivial, like a point’s; yet it is not contractible. Tools such as Čech cohomology, which look at the space
            through covers, see it as a circle. The <strong>long line</strong>, made by gluing uncountably many intervals end to end, looks like ℝ near each
            point and is connected, but it is too long to be a metric space. Both are why the definition of a manifold insists on extra conditions (see{' '}
            <Link href="/topology/manifolds" className={LINK}>
              Manifolds
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The Cantor set has total length 0 but as many points as [0, 1]; it is the numbers whose base-3 digits can avoid 1.</li>
          <li>Peano’s and Hilbert’s curves map a segment continuously onto a square; such a map can never be one-to-one, and some points are reached several times.</li>
          <li>Dimension is a topological invariant: ℝ<sup>m</sup> and ℝ<sup>n</sup> are homeomorphic only when m = n (Brouwer, 1911).</li>
          <li>Covering dimension measures it: small closed covers of a square always have a point in three sets, while a segment needs only two.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fractals">Fractals</ModuleLink> for dimensions that are not whole numbers, <ModuleLink href="/set-theory">Set Theory</ModuleLink>{' '}
          for sizes of infinite sets, <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for sets of measure zero, and{' '}
          <Link href="/topology/basics" className={LINK}>
            What Is Topology?
          </Link>{' '}
          for telling shapes apart by the points that cut them.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
