import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { PolytopesRoom } from '@/components/ConvexityAndPolytopes/Room/PolytopesRoom';
import { ConvexityAndPolytopesIcon } from '@/components/shared/ModuleIcons';
import { CONVEXITY_AND_POLYTOPES_PAGES } from '@/lib/convexity-and-polytopes-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('convexity-and-polytopes'),
  description:
    'Turn the six regular shapes of four dimensions in your hands, build polyhedra by cutting corners, unfold them, flex one, and climb one with the simplex method.',
  keywords: [
    'convexity',
    'polytopes',
    'polyhedra',
    'convex hull',
    'Platonic solids',
    'Archimedean solids',
    'Euler characteristic',
    'polar duality',
    'Helly’s theorem',
    'Radon’s theorem',
    'ham sandwich theorem',
    'Conway polyhedron notation',
    'polyhedral nets',
    'Dürer’s problem',
    'Cauchy rigidity theorem',
    'Steffen’s polyhedron',
    'Minkowski sum',
    'Brunn–Minkowski inequality',
    'fourth dimension',
    'tesseract',
    '120-cell',
    '600-cell',
    '24-cell',
    'simplex method',
    'Klee–Minty cube',
    'interior-point method',
    'permutohedron',
    'associahedron',
    'Pick’s theorem',
    'Ehrhart polynomial',
    'cyclic polytope',
    'Hirsch conjecture',
  ],
  ...moduleShareMetadata('convexity-and-polytopes'),
};

export default function ConvexityAndPolytopesOverview() {
  return (
    <ModuleOverviewLayout name="Convexity and Polytopes" route="/convexity-and-polytopes" accentColor="rose" icon={<ConvexityAndPolytopesIcon size={64} />} pages={CONVEXITY_AND_POLYTOPES_PAGES} room={<PolytopesRoom />}>
      <p className="text-lg text-foreground/80">
        What can you say about shapes with no dents? A surprising amount. There are five regular solids and no sixth, and in
        four dimensions there are six. A closed paper shape with no dents cannot be bent, and one with a dent sometimes can.
        And the best timetable for an airline sits at a corner of a shape in thousands of dimensions, waiting for somebody to
        walk there. Every shape here is worked out from its rule while you watch, so you can pull it, cut it, unfold it and turn it over.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('convexity-and-polytopes'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/optimization">Optimization</ModuleLink> for finding the best point of a convex set,{' '}
        <ModuleLink href="/geometry">Geometry and Trigonometry</ModuleLink> for angles, areas and solids,{' '}
        <ModuleLink href="/symmetry">Symmetry</ModuleLink> and <ModuleLink href="/group-theory">Group Theory</ModuleLink> for the turns and mirrors behind the regular shapes,{' '}
        <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for balls in many dimensions,{' '}
        <ModuleLink href="/frontier-geometry">Frontier Geometry</ModuleLink> for a solid that no copy of itself can pass through,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for other roads to Euler’s formula,{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for the counting, and{' '}
        <ModuleLink href="/functional-analysis">Functional Analysis</ModuleLink> for convexity with endless dimensions.
      </p>
    </ModuleOverviewLayout>
  );
}
