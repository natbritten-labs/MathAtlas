import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AlgebraicTopologyRoom } from '@/components/AlgebraicTopology/Room/AlgebraicTopologyRoom';
import { AlgebraicTopologyIcon } from '@/components/shared/ModuleIcons';
import { ALGEBRAIC_TOPOLOGY_PAGES } from '@/lib/algebraic-topology-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('algebraic-topology'),
  description:
    'Carve a shape and let arithmetic find its holes, wire up covering spaces, comb the hair on a surface, saw spaces apart, and hold the Hopf map in your hands.',
  keywords: [
    'algebraic topology',
    'homology',
    'cohomology',
    'simplicial complex',
    'CW complex',
    'Euler characteristic',
    'Betti numbers',
    'torsion',
    'Smith normal form',
    'fundamental group',
    'van Kampen theorem',
    'covering space',
    'universal cover',
    'Mayer–Vietoris sequence',
    'exact sequence',
    'degree of a map',
    'hairy ball theorem',
    'Poincaré–Hopf theorem',
    'Lefschetz fixed point theorem',
    'cup product',
    'Poincaré duality',
    'Morse theory',
    'Reeb graph',
    'Hopf fibration',
    'homotopy groups of spheres',
    'stable stems',
    'Borsuk–Ulam theorem',
    'necklace splitting',
    'configuration space',
  ],
  ...moduleShareMetadata('algebraic-topology'),
};

export default function AlgebraicTopologyOverview() {
  return (
    <ModuleOverviewLayout name="Algebraic Topology" route="/algebraic-topology" accentColor="rose" icon={<AlgebraicTopologyIcon size={64} />} pages={ALGEBRAIC_TOPOLOGY_PAGES} room={<AlgebraicTopologyRoom />}>
      <p className="text-lg text-foreground/80">
        How can arithmetic see a hole? Take a shape apart into dots, edges and triangles, write down which is a side of which,
        and calculate. Out come numbers and groups that no bending can change. They find every tunnel in a shape you carve
        yourself, they know that a hairy ball can’t be combed, and they prove that two opposite places on Earth have the same
        weather. Every answer here is computed while you drag, draw and cut.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('algebraic-topology'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/topology">Topology</ModuleLink> for bending, surfaces and the first groups of loops,{' '}
        <ModuleLink href="/hopf-fibration">Hopf Fibration</ModuleLink> for the most famous map between spheres,{' '}
        <ModuleLink href="/poincare-conjecture">The Poincaré Conjecture</ModuleLink> for what these tools say about three dimensions,{' '}
        <ModuleLink href="/knot-theory">Knot Theory</ModuleLink> for loops in the space round a knot,{' '}
        <ModuleLink href="/hodge-conjecture">The Hodge Conjecture</ModuleLink> for holes in shapes given by equations,{' '}
        <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for the same theory written as programs,{' '}
        <ModuleLink href="/tda">Topological Data Analysis</ModuleLink> for holes in data, and{' '}
        <ModuleLink href="/category-theory">Category Theory</ModuleLink> for the language that grew out of it.
      </p>
    </ModuleOverviewLayout>
  );
}
