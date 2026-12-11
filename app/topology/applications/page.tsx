import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { MotionPlanning } from '@/components/Topology/Applications/MotionPlanning';
import { ShapeOfData } from '@/components/Topology/Applications/ShapeOfData';
import { InscribedSquares } from '@/components/Topology/Applications/InscribedSquares';

export const metadata: Metadata = {
  title: 'Topology at Work | Topology | MathAtlas',
  description:
    'Plan a robot’s path through its configuration space, read the shape of a point cloud from its barcode, search for squares inscribed in a curve you draw, and a dated board of open problems and recent results.',
};

const LINK = 'text-module hover:underline';

/** Status of open problems and recent results, as checked on 11 December 2026. */
const BOARD: { title: string; status: string; detail: React.ReactNode }[] = [
  {
    title: 'The square peg problem',
    status: 'Open in general',
    detail: (
      <>
        Asked by Otto Toeplitz in 1911: does every Jordan curve have four points forming a square? Yes for polygons and piecewise analytic curves (Arnold
        Emch, 1916), for smooth curves, and for curves close to smooth ones (Gregory Chambers, arXiv:2203.02613, 2022). Joshua Greene and Andrew Lobb proved in
        2020 that every smooth Jordan curve inscribes a rectangle of every shape (<em>Annals of Mathematics</em>, 2021), and in April 2026 that every Jordan
        curve inscribes rectangles for a set of diagonal angles of positive measure (arXiv:2604.17116). In October 2026 Lorenzo Valerio posted a proof of an
        “area vanishing” variant posed by Terence Tao (arXiv:2610.21076), a preprint not yet refereed. The question for arbitrary continuous curves remains open.
      </>
    ),
  },
  {
    title: 'The Hilbert–Smith conjecture',
    status: 'Open, with an unverified claim',
    detail: (
      <>
        If a locally compact group acts faithfully on a connected manifold, must it be a Lie group? Known for actions by Lipschitz maps (Dušan Repovš and
        Evgenij Ščepin, 1997) and on 3-manifolds (John Pardon, <em>Journal of the American Mathematical Society</em>, 2013). On 6 October 2026 OpenAI posted a large batch of
        machine-generated manuscripts (the openai/math repository on GitHub), one of which (family 304) claims the conjecture in every finite dimension. The
        repository lists no Lean formalization for it, and a survey of the release by Ying Xie (arXiv:2610.17090) catalogues it without checking the proof. As
        of 11 December 2026 we found no independent verification; treat it as an unverified claim.
      </>
    ),
  },
  {
    title: 'The shape of the universe',
    status: 'No sign of a small topology',
    detail: (
      <>
        Is space finite, like a three-dimensional torus, and small enough to see round? Then the cosmic microwave background would show matching circles and
        correlations. The Planck collaboration’s 2015 analysis (<em>Astronomy &amp; Astrophysics</em> 594, A18, 2016) found none: for a cubic torus the
        largest sphere fitting inside the fundamental domain must have radius at least 0.97 of the distance to the last-scattering surface. Larger
        topologies are not ruled out.
      </>
    ),
  },
  {
    title: 'Topological phases of matter',
    status: 'Nobel Prize 2016',
    detail: (
      <>
        David Thouless, Duncan Haldane and Michael Kosterlitz shared the 2016 Nobel Prize in Physics “for theoretical discoveries of topological phase
        transitions and topological phases of matter”. The steps of the quantized Hall effect are whole numbers because they are topological invariants (Chern
        numbers, Thouless and coauthors, 1982), the same kind of count as a winding number, and so they cannot change under small perturbations.
      </>
    ),
  },
  {
    title: 'Fair division',
    status: 'Active, with algorithms',
    detail: (
      <>
        Sperner’s lemma gives envy-free rent splitting and cake cutting (Francis Su, 1999), and Borsuk–Ulam gives fair necklace splitting (Noga Alon, 1987). See{' '}
        <Link href="/topology/fixed-points" className={LINK}>
          Fixed Points
        </Link>
        . How many cuts and queries envy-free division needs, for many players, is still being worked out.
      </>
    ),
  },
];

export default function ApplicationsPage() {
  return (
    <TopologyPageLayout slug="applications">
      <PageHeader title="Topology at Work" theme="purple">
        <p>
          Topology studies what survives continuous deformation, which sounds far from practical, but many real questions are of that kind: whether a robot
          can get from one place to another at all, whether a cloud of measurements has a hole in it, whether a property of a material survives small
          imperfections. They are about connected pieces, loops and invariants, and topology answers them without needing exact shapes. This lesson computes two of them
          and tries a problem that is still open, and ends with a dated board of where things stand.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Planning a Robot’s Path"
          theme="purple"
          description={
            <p>
              A round robot moves among obstacles. Shrink the robot to its centre and grow every obstacle by its radius: the robot can get from start to goal
              exactly when the two lie in the same connected piece of what is left. Drag the obstacles, and grow the robot until the gap closes.
            </p>
          }
        />
        <ClientOnly minHeight={820}>
          <MotionPlanning />
        </ClientOnly>
        <DeepDive title="Configuration spaces" accentColor="purple">
          <p>
            The <strong>configuration space</strong> of a robot is the space of all its possible states. A disc sliding in the plane has a two-dimensional one;
            if it can also turn, three; a robot arm with two rotating joints has a torus (see{' '}
            <Link href="/topology/manifolds" className={LINK}>
              Manifolds
            </Link>
            ). Obstacles carve out forbidden regions, and for a disc robot the forbidden region of each obstacle is its Minkowski sum with the disc: every point
            within one radius of it. Tomás Lozano-Pérez made this the basis of motion planning in 1983. Planning then splits into a topological question (is
            the goal in the start’s component?) and a geometric one (find a good path), and the demo answers the first by flood fill before searching.
          </p>
          <p>
            Topology also limits planners. Michael Farber defined the <strong>topological complexity</strong> of a configuration space in 2003: the least
            number of pieces into which the set of (start, goal) pairs must be split so that on each piece the path can be chosen continuously. It is 1 only
            for contractible spaces; for a robot moving on a circle it is 2, so any planner on a circle must make a discontinuous choice somewhere.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Shape of Data"
          theme="purple"
          description={
            <p>
              Points sampled near a circle do not form a circle, but their shape can be recovered. Join points within ε of each other, fill in triangles, and
              count components and loops as ε grows. Features that last for a long range of ε are the shape; short-lived ones are noise.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ShapeOfData />
        </ClientOnly>
        <DeepDive title="Persistent homology in two lines" accentColor="purple">
          <p>
            At each scale ε the points span a <strong>Vietoris–Rips complex</strong>: an edge for each pair within ε, a triangle for each triple with all three
            edges. Its number of components is β₀ and its number of independent loops β₁. As ε grows the complexes grow, and each component or loop is born at
            one scale and dies at a larger one. Drawing each as a bar from birth to death gives the <strong>barcode</strong>. Components die exactly at the
            edges of a minimum spanning tree, found by union–find; loops are paired with the triangles that fill them by reducing a boundary matrix with
            entries mod 2, which is what the demo does.
          </p>
          <p>
            Herbert Edelsbrunner, David Letscher and Afra Zomorodian introduced persistence in 2000, Zomorodian and Gunnar Carlsson put it on an algebraic
            footing in 2005, and a stability theorem guarantees that a small change in the data makes only a small change in the barcode. For the full theory,
            homology in higher dimensions and applications in biology and materials, see <ModuleLink href="/tda">Topological Data Analysis</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Squares on a Curve"
          theme="purple"
          description={
            <p>
              Toeplitz asked in 1911 whether every simple closed curve has four points at the corners of a square. Draw a loop and the page searches for such
              squares. For your polygonal curve one is guaranteed; for arbitrary continuous curves the question is still open.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <InscribedSquares />
        </ClientOnly>
        <DeepDive title="Why the smooth case is easier than the general one" accentColor="purple">
          <p>
            For a smooth or polygonal curve one can count squares with signs, much as degree counts preimages: deform the curve to an ellipse, where the
            inscribed squares are easy to list, and check that the count mod 2 cannot change along the way. It is odd for the ellipse, so it is odd, and in
            particular nonzero, for the original curve. For a general continuous curve the approximating smooth curves have squares, but those squares might
            shrink to a point in the limit, and nobody has ruled that out.
          </p>
          <p>
            Greene and Lobb’s rectangle theorem of 2020 used symplectic geometry. Pairs of points on the curve form a torus sitting in four-dimensional space
            in a special (Lagrangian) way, and a rectangle of a given shape shows up as a place where this torus meets a rotated copy of itself. If there were
            no such place, the torus could be folded in half and smoothed into a Lagrangian Klein bottle in four-dimensional space, which a theorem of Vsevolod Shevchishin
            and Stefan Nemirovski says cannot exist. Valerio’s 2026 preprint on the area-vanishing variant also argues with Lagrangian tori, using Floer
            homology.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Where Things Stand"
          theme="purple"
          description={<p>Open problems and recent results, with sources. Checked on 11 December 2026; claims this recent can change quickly.</p>}
        />
        <div className="grid gap-3 md:grid-cols-2">
          {BOARD.map((item) => (
            <div key={item.title} className="rounded-xl border bg-card p-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold">{item.title}</h3>
                <span className="rounded-full border border-primary/40 px-2 py-0.5 text-xs text-module">{item.status}</span>
              </div>
              <p className="mt-2 text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Motion planning happens in configuration space; whether any path exists is a question about connected components.</li>
          <li>Persistent homology reads components and loops of a point cloud across all scales; long bars are shape, short bars are noise.</li>
          <li>Toeplitz’s square peg problem (1911) is solved for polygons and smooth curves and still open for general continuous curves.</li>
          <li>Recent results and claims date quickly: check the sources on the board, which were current on 11 December 2026.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/tda">Topological Data Analysis</ModuleLink> for persistence in depth,{' '}
          <Link href="/topology/manifolds" className={LINK}>
            Manifolds
          </Link>{' '}
          for configuration spaces of arms and linkages,{' '}
          <Link href="/topology/fixed-points" className={LINK}>
            Fixed Points
          </Link>{' '}
          for fair division, and <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for the shapes a universe could have.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
