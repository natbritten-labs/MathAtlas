import Link from 'next/link';
import type { Metadata } from 'next';
import {
  FRACTALS_PAGES,
  getTotalFractalsDemos,
} from '@/lib/fractals-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FractalsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Fractals & Chaos Theory | MathAtlas',
  description:
    'Interactive exploration of Fractals and Chaos Theory - GPU-accelerated Mandelbrot zoom, Julia sets, Lorenz attractor, cellular automata, and bifurcation diagrams.',
  keywords: [
    'fractals',
    'chaos theory',
    'Mandelbrot set',
    'Julia set',
    'Lorenz attractor',
    'bifurcation',
    'cellular automata',
    'Game of Life',
    'mathematics education',
  ],
  openGraph: {
    title: 'Fractals & Chaos Theory - Interactive Learning',
    description:
      'Explore Fractals and Chaos Theory through stunning GPU-accelerated visualizations and interactive demos.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fractals & Chaos Theory - Interactive Learning',
    description:
      'Zoom infinitely into the Mandelbrot set, explore strange attractors, and discover emergent complexity.',
  },
};

export default function FractalsOverview() {
  const totalDemos = getTotalFractalsDemos();

  return (
    <ModuleOverviewLayout
      name="Fractals & Chaos Theory"
      route="/fractals"
      accentColor="teal"
      icon={<FractalsIcon size={64} />}
      pages={FRACTALS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover infinite complexity arising from simple equations through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Zoom into the
        Mandelbrot set, watch strange attractors evolve, and explore emergent
        behavior in cellular automata.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/diff-equations" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for the chaotic dynamics underlying strange attractors,{' '}
        <Link href="/measure-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Measure Theory
        </Link>
        {' '}for Hausdorff dimension and self-similarity, and{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the difference between topological and fractal dimension.
      </p>
    </ModuleOverviewLayout>
  );
}
