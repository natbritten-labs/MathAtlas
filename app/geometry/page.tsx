import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GEOMETRY_PAGES, getTotalGeometryDemos } from '@/lib/geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GeometryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Geometry and Trigonometry | MathAtlas',
  description:
    'Euclid’s plane geometry and the trigonometry built on it, as figures you drag. Straightedge-and-compass constructions, congruence and similarity, Pythagoras’ theorem, circles and π, area, the unit circle, sine waves, identities, solving triangles, measuring the Earth, coordinates and vectors, conic sections, transformations and the parallel postulate.',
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
  openGraph: {
    title: 'Geometry and Trigonometry - Euclid’s Plane, Circles and Triangles',
    description:
      'Construct with straightedge and compass, slide the pieces of Pythagoras’ theorem, unroll the unit circle into a sine wave and measure the Earth from a shadow.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geometry and Trigonometry - Euclid’s Plane, Circles and Triangles',
    description: 'From straightedge and compass to sine waves, conic sections and the parallel postulate.',
  },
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
        <Link href="/proof-techniques" className="text-teal-600 dark:text-teal-400 hover:underline">
          Proof Techniques
        </Link>
        {' '}for how a proof is built,{' '}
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
