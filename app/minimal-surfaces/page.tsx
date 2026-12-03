import Link from 'next/link';
import type { Metadata } from 'next';
import {
  MINIMAL_SURFACES_PAGES,
  getTotalMinimalSurfacesDemos,
} from '@/lib/minimal-surfaces-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MinimalSurfacesIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'Interactive exploration of Minimal Surfaces and Soap Films — soap film physics, Plateau\'s problem, soap bubbles, triply periodic surfaces, the Weierstrass representation, and variational calculus.',
  keywords: [
    'minimal surfaces',
    'soap films',
    'soap bubbles',
    'plateau problem',
    'gyroid',
    'triply periodic',
    'weierstrass representation',
    'calculus of variations',
    'costa surface',
    'catenoid',
    'mathematics education',
  ],
  openGraph: {
    title: 'Minimal Surfaces & Soap Films - Interactive Learning',
    description:
      'Discover why soap films find the shapes they do. Solve Plateau\'s problem, explore triply periodic surfaces, and build surfaces from complex analysis.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Minimal Surfaces & Soap Films - Interactive Learning',
    description:
      'From soap bubbles to the Gyroid — nature\'s area-minimizing shapes through interactive demonstrations.',
  },
};

export default function MinimalSurfacesOverview() {
  const totalDemos = getTotalMinimalSurfacesDemos();

  return (
    <ModuleOverviewLayout
      name="Minimal Surfaces & Soap Films"
      route="/minimal-surfaces"
      accentColor="cyan"
      icon={<MinimalSurfacesIcon size={64} />}
      pages={MINIMAL_SURFACES_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover why soap films find the shapes they do through{' '}
        <strong>{totalDemos} interactive demonstrations</strong> covering
        soap film physics, Plateau&apos;s problem, bubble mechanics, triply
        periodic surfaces, and the Weierstrass representation.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the mean-curvature-zero condition that defines minimality,{' '}
        <Link href="/optimization" className="text-amber-600 dark:text-amber-400 hover:underline">
          Optimization
        </Link>
        {' '}for the variational principle that surfaces minimize, and{' '}
        <Link href="/geometric-flows" className="text-orange-600 dark:text-orange-400 hover:underline">
          Geometric Flows
        </Link>
        {' '}for mean curvature flow as a path toward minima.
      </p>
    </ModuleOverviewLayout>
  );
}
