import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { VECTOR_CALCULUS_PAGES, getTotalVectorCalculusDemos } from '@/lib/vector-calculus-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { VectorCalculusIcon } from '@/components/shared/ModuleIcons';
import { VectorCalculusRoom } from '@/components/Calculus/Vector/Room/VectorCalculusRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('vector-calculus'),
  description:
    'Trace a path through a vector field, follow a gradient and measure flux through a surface. Explore how Stokes’ theorem connects integrals.',
  keywords: [
    'calculus',
    'multivariable calculus',
    'vector calculus',
    'dot product',
    'cross product',
    'curvature',
    'polar coordinates',
    'cycloid',
    'partial derivatives',
    'gradient',
    'directional derivative',
    'Lagrange multipliers',
    'double integrals',
    'Jacobian',
    'spherical coordinates',
    'line integrals',
    'Green’s theorem',
    'Stokes’ theorem',
    'divergence theorem',
  ],
  ...moduleShareMetadata('vector-calculus'),
};

export default function VectorCalculusOverview() {
  const totalDemos = getTotalVectorCalculusDemos();

  return (
    <ModuleOverviewLayout
      name="Vector Calculus"
      route="/vector-calculus"
      accentColor="purple"
      icon={<VectorCalculusIcon size={64} />}
      pages={VECTOR_CALCULUS_PAGES}
      room={<VectorCalculusRoom />}
    >
      <p className="text-lg text-foreground/80">
        Calculus in more than one dimension: functions become landscapes, slopes become gradients, and
        areas become volumes &mdash; <strong>{totalDemos} interactive demonstrations</strong>, most of them in
        3D. Swing vectors around to feel the dot and cross products, and ride a curve with its moving frame.
        Roll wheels to trace cycloids and epicycloids, and sweep a ray round to draw polar roses and the
        areas they enclose.
        Slice surfaces to find their slopes, zoom in until they become planes, and climb to a peak along the
        gradient. Stack prisms under a surface, warp grids to see the Jacobian, and watch high-dimensional
        balls empty out. Release particles into vector fields, drop paddle wheels into a flow, and trace a
        shape with a planimeter, a machine that measures area by walking round the edge. Then meet the
        great theorems of Green, Stokes and Gauss, which all say the same thing: what happens inside is
        recorded on the boundary.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/differential-calculus" className="text-blue-600 dark:text-blue-400 hover:underline">
          Differential Calculus
        </Link>
        {' '}and{' '}
        <Link href="/integral-calculus" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Integral Calculus
        </Link>
        {' '}for calculus in one variable,{' '}
        <Link href="/linear-algebra" className="text-blue-600 dark:text-blue-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for the matrices behind the Jacobian,{' '}
        <Link href="/electromagnetism" className="text-amber-600 dark:text-amber-400 hover:underline">
          Electromagnetism
        </Link>
        {' '}for vector calculus at work, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the curvature of curves and surfaces.
      </p>
    </ModuleOverviewLayout>
  );
}
