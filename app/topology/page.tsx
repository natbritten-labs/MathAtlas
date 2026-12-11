import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TopologyIcon } from '@/components/shared/ModuleIcons';
import { TOPOLOGY_PAGES } from '@/lib/topology-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Topology | MathAtlas',
  description:
    'The fundamentals of topology, with every idea computed live: homeomorphisms, open sets and all the topologies on a small set, continuity, metric spaces, connectedness, compactness, gluing and the classification of surfaces, manifolds, homotopy and the fundamental group, winding numbers, the Jordan curve theorem, fixed-point theorems, strange spaces and topology at work.',
  keywords: [
    'topology',
    'point-set topology',
    'homeomorphism',
    'topological space',
    'open sets',
    'closure interior boundary',
    'Hausdorff space',
    'continuity',
    'metric space',
    'connectedness',
    'path-connected',
    'topologist’s sine curve',
    'compactness',
    'Heine–Borel theorem',
    'Bolzano–Weierstrass theorem',
    'quotient space',
    'torus',
    'Möbius band',
    'Klein bottle',
    'projective plane',
    'classification of surfaces',
    'Euler characteristic',
    'manifold',
    'configuration space',
    'homotopy',
    'fundamental group',
    'covering space',
    'winding number',
    'fundamental theorem of algebra',
    'Jordan curve theorem',
    'Brouwer fixed-point theorem',
    'Sperner’s lemma',
    'hairy ball theorem',
    'Borsuk–Ulam theorem',
    'ham sandwich theorem',
    'Cantor set',
    'space-filling curve',
    'inscribed square problem',
  ],
  ...moduleShareMetadata('topology'),
};

export default function TopologyOverview() {
  return (
    <ModuleOverviewLayout name="Topology" route="/topology" accentColor="purple" icon={<TopologyIcon size={64} />} pages={TOPOLOGY_PAGES}>
      <p className="text-lg text-foreground/80">
        Topology studies the properties of a shape that survive stretching, bending and squeezing, but not tearing or gluing. A coffee mug and a doughnut
        count as the same; a sphere and a doughnut do not. The subject began with Euler’s bridges of Königsberg in 1736 and his polyhedron formula, was named
        by Listing in 1847, and became a field of its own with Poincaré’s <em>Analysis Situs</em> in 1895 and Hausdorff’s axioms in 1914. Here every idea is
        computed live, across <strong>{demoCount(getModule('topology'))} interactive demonstrations</strong>: topologies on a few points built by clicking and
        checked against the axioms, continuity as preimages of open sets, metrics and their balls, connected components and compact covers, polygons glued into
        tori, Klein bottles and projective planes and classified by their words, charts and configuration spaces, homotopies and fundamental groups, winding
        numbers and the fundamental theorem of algebra, the Jordan curve theorem, the fixed-point theorems of Brouwer, Sperner and Borsuk–Ulam, Cantor sets and
        space-filling curves, and topology at work in robots, data and physics.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits and continuity on the real line,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for the sets, functions and equivalence relations underneath,{' '}
        <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for homology, covering spaces and higher homotopy groups,{' '}
        <ModuleLink href="/knot-theory">Knot Theory</ModuleLink> for loops in space and their invariants,{' '}
        <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for three-dimensional manifolds,{' '}
        <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for smooth manifolds and curvature,{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for winding numbers in the residue theorem,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for Cantor sets and fractal dimension,{' '}
        <ModuleLink href="/tda">Topological Data Analysis</ModuleLink> for the shape of data,{' '}
        <ModuleLink href="/hopf-fibration">Hopf Fibration</ModuleLink> for a map from the 3-sphere to the 2-sphere,{' '}
        <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for maps on the plane and other surfaces,{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for Euler’s bridges of Königsberg, and{' '}
        <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for homotopy as a foundation for mathematics.
      </p>
    </ModuleOverviewLayout>
  );
}
