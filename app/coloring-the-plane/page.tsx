import type { Metadata } from 'next';
import { ColoringPlaneRoom } from '@/components/ColoringPlane/Room/ColoringPlaneRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ColoringPlaneIcon } from '@/components/shared/ModuleIcons';
import { COLORING_THE_PLANE_PAGES } from '@/lib/coloring-the-plane-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('coloring-the-plane'),
  description:
    'The Hadwiger–Nelson problem, hands on: paint the plane so that points one unit apart never match, prove both easy bounds, and re-run de Grey’s proof.',
  keywords: [
    'Hadwiger–Nelson problem',
    'chromatic number of the plane',
    'coloring the plane',
    'unit distance graph',
    'Moser spindle',
    'Golomb graph',
    'Aubrey de Grey',
    'Edward Nelson',
    'John Isbell',
    'Hugo Hadwiger',
    'de Bruijn–Erdős theorem',
    'Polymath16',
    'Marijn Heule',
    'Jaan Parts',
    '5-chromatic unit distance graph',
    'SAT solver',
    'measurable chromatic number',
    'Falconer',
    'Croft tortoise',
    'axiom of choice',
    'Shelah and Soifer',
    'The Mathematical Coloring Book',
    'polychromatic number of the plane',
    'odd distances',
    'Lean proof',
  ],
  ...moduleShareMetadata('coloring-the-plane'),
};

export default function ColoringThePlaneOverview() {
  return (
    <ModuleOverviewLayout
      name="Coloring the Plane"
      route="/coloring-the-plane"
      accentColor="emerald"
      icon={<ColoringPlaneIcon size={64} />}
      pages={COLORING_THE_PLANE_PAGES}
      room={<ColoringPlaneRoom />}
    >
      <p className="text-lg text-foreground/80">
        Paint every point of the plane so that no two points exactly one unit apart have the same color. How many colors do you need? This is the Hadwiger–Nelson problem, and the answer is called the chromatic number of the plane. An 18-year-old asked it in 1950. Seven colors are enough, four are not, and a Lean proof of October 2026, re-checked independently and not yet refereed, says that five are not either. Across <strong>{demoCount(getModule('coloring-the-plane'))} interactive demonstrations</strong> you can prove both easy bounds with your own hands, run the computer steps of the 2018 breakthrough in your browser, and see exactly what is known today.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for a different problem about maps,{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for coloring graphs,{' '}
        <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for patterns no coloring avoids,{' '}
        <ModuleLink href="/frontier-geometry">Frontier Geometry</ModuleLink> for counting unit distances,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for SAT solvers,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for the axiom of choice,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for sets with and without an area, and{' '}
        <ModuleLink href="/aperiodic">Aperiodic Tilings</ModuleLink> for patterns that never repeat.
      </p>
    </ModuleOverviewLayout>
  );
}
