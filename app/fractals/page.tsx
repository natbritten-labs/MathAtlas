import Link from 'next/link';
import type { Metadata } from 'next';
import {
  FRACTALS_PAGES,
  getTotalFractalsDemos,
} from '@/lib/fractals-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FractalsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('fractals'),
  description:
    'Zoom into the Mandelbrot set, change the parameter of a Julia set and follow two nearby paths as they diverge in the Lorenz attractor.',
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
  ...moduleShareMetadata('fractals'),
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
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
