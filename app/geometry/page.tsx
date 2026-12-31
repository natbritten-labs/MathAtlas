import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { GEOMETRY_PAGES, getTotalGeometryDemos } from '@/lib/geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GeometryRoom } from '@/components/Geometry/Room/GeometryRoom';
import { GeometryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('geometry'),
  description:
    'Drag the vertices of a triangle and see which relationships stay fixed. Explore Euclidean constructions, circles, trigonometry and conic sections.',
  keywords: [
    'geometry',
    'trigonometry',
    'Euclid',
    'straightedge and compass',
    'geometric constructions',
    'triangle centres',
    'Euler line',
    'congruent triangles',
    'similar triangles',
    'Pythagorean theorem',
    'Pythagorean triples',
    'inscribed angle theorem',
    'Archimedes π',
    'area of a polygon',
    'Cavalieri’s principle',
    'unit circle',
    'radians',
    'sine and cosine',
    'trigonometric identities',
    'law of sines',
    'law of cosines',
    'triangulation',
    'Eratosthenes',
    'vectors',
    'dot product',
    'conic sections',
    'ellipse',
    'parabola',
    'hyperbola',
    'isometries',
    'parallel postulate',
    'non-Euclidean geometry',
  ],
  ...moduleShareMetadata('geometry'),
};

export default function GeometryOverview() {
  const totalDemos = getTotalGeometryDemos();

  return (
    <ModuleOverviewLayout
      name="Geometry and Trigonometry"
      route="/geometry"
      accentColor="blue"
      icon={<GeometryIcon size={64} />}
      pages={GEOMETRY_PAGES}
      room={<GeometryRoom />}
    >
      <p className="text-lg text-foreground/80">
        Geometry is the oldest science of shape and size, and trigonometry is the art of turning its
        angles into numbers. Together they underlie surveying, astronomy, navigation and almost every
        other module on this site. This module covers them through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, each a figure you drag: every theorem
        is shown holding while the figure moves, and every number is measured off the picture beside
        the formula that predicts it. Construct with Euclid’s two tools, and find the three problems
        they cannot solve. Slide the pieces of five proofs of Pythagoras’ theorem. Trap π between
        polygons, unroll a circle into a sine wave, and measure the size of the Earth from a shadow.
        Slice a cone into its four curves, compose mirrors into every rigid motion, and draw
        triangles on a globe to see what Euclid’s fifth postulate decides.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink>
        {' '}for solids, from the cube to the fourth dimension,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink>
        {' '}for how a proof is built,{' '}
        <ModuleLink href="/functions">Functions and Their Graphs</ModuleLink>
        {' '}for parabolas and sine waves as graphs you can move,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for vectors and transformations in any number of dimensions,{' '}
        <Link href="/complex-analysis" className="text-orange-600 dark:text-orange-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for rotations as multiplication,{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier
        </Link>
        {' '}for building any wave from sines,{' '}
        <Link href="/symmetry" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Symmetry
        </Link>
        {' '}for kaleidoscopes and wallpaper patterns, and{' '}
        <Link href="/hyperbolic-geometry" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Hyperbolic Geometry
        </Link>
        {' '}for the plane where the parallel postulate fails.
      </p>
    </ModuleOverviewLayout>
  );
}
