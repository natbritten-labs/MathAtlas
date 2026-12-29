import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FractalsRoom } from '@/components/Fractals/Room/FractalsRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FractalsIcon } from '@/components/shared/ModuleIcons';
import { FRACTALS_PAGES } from '@/lib/fractals-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('fractals'),
  description:
    'Zoom deep into the Mandelbrot set, measure real coastlines, build your own fern and time how long a forecast lasts on the Lorenz attractor.',
  keywords: [
    'fractals',
    'fractal geometry',
    'fractal dimension',
    'chaos theory',
    'Mandelbrot set',
    'Mandelbrot deep zoom',
    'Julia set',
    'Koch snowflake',
    'Sierpinski triangle',
    'Cantor set',
    'Menger sponge',
    'dragon curve',
    'box-counting dimension',
    'Hausdorff dimension',
    'coastline paradox',
    'chaos game',
    'iterated function system',
    'Barnsley fern',
    'L-systems',
    'Hilbert curve',
    'Newton fractal',
    'logistic map',
    'bifurcation diagram',
    'Feigenbaum constant',
    'Lorenz attractor',
    'butterfly effect',
    'Lyapunov exponent',
    'strange attractors',
    'Hénon map',
    'cellular automata',
    'Game of Life',
    'Rule 90',
    'Brownian motion',
    'diffusion-limited aggregation',
    'percolation',
  ],
  ...moduleShareMetadata('fractals'),
};

export default function FractalsOverview() {
  return (
    <ModuleOverviewLayout
      name="Fractals"
      route="/fractals"
      accentColor="teal"
      icon={<FractalsIcon size={64} />}
      pages={FRACTALS_PAGES}
      room={<FractalsRoom />}
    >
      <p className="text-lg text-foreground/80">
        Magnify a circle and it turns into a straight line. Magnify a coastline, a fern or the edge of the Mandelbrot set and it stays rough. Shapes like these come from short rules used again and again, and so does chaos:
        exact arithmetic whose future nobody can foresee. Here both are computed live, in <strong>{demoCount(getModule('fractals'))} interactive demonstrations</strong>. Dive into the Mandelbrot set to a magnification of more than a
        one with eighty zeros, walk dividers round real coasts, drag the maps that make a fern, start two copies of the Lorenz butterfly a hair apart, and open a sheet cell by cell until it leaks. The claims about nature are
        checked too, because not everything that is called a fractal is one.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for the plane that Julia sets live in,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for the equations behind strange attractors,{' '}
        <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for chaos in a double pendulum,{' '}
        <ModuleLink href="/chaos">Chaos</ModuleLink> for the motion behind the strange attractors,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for what length and area mean,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for connected sets and strange spaces,{' '}
        <ModuleLink href="/kakeya-conjecture">The Kakeya Conjecture</ModuleLink> for dimension at the edge of research,{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for random walks, and{' '}
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for what the Game of Life can compute.
      </p>
    </ModuleOverviewLayout>
  );
}
