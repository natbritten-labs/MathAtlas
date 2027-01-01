import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { NavierStokesRoom } from '@/components/NavierStokes/Room/NavierStokesRoom';
import { NavierStokesIcon } from '@/components/shared/ModuleIcons';
import { NAVIER_STOKES_PAGES } from '@/lib/navier-stokes-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('navier-stokes'),
  description:
    'Track energy in a flowing fluid and compare viscosity with nonlinear steepening. Explore why smoothness is hard to establish in three dimensions.',
  keywords: [
    'Navier–Stokes equations',
    'Navier–Stokes existence and smoothness',
    'Millennium Prize Problems',
    'Clay Mathematics Institute',
    'Fefferman',
    'incompressible flow',
    'vorticity',
    'vortex stretching',
    'Reynolds number',
    'Kármán vortex street',
    'Strouhal number',
    'energy inequality',
    'enstrophy',
    'scaling',
    'supercritical',
    'Ladyzhenskaya',
    'Leray',
    'weak solutions',
    'Leray–Hopf',
    'Caffarelli–Kohn–Nirenberg',
    'partial regularity',
    'Beale–Kato–Majda',
    'Kolmogorov 1941',
    'energy cascade',
    'shell model',
    'Burgers equation',
    'Cole–Hopf',
    'Euler equations',
    'finite-time blow-up',
    'Luo–Hou',
    'Tao averaged Navier–Stokes',
    'convex integration',
    'Buckmaster–Vicol',
    'non-uniqueness',
    'unstable singularities',
  ],
  ...moduleShareMetadata('navier-stokes'),
};

export default function NavierStokesOverview() {
  return (
    <ModuleOverviewLayout
      name="The Navier–Stokes Problem"
      route="/navier-stokes"
      accentColor="violet"
      icon={<NavierStokesIcon size={64} />}
      pages={NAVIER_STOKES_PAGES}
      room={<NavierStokesRoom />}
    >
      <p className="text-lg text-foreground/80">
        The Navier–Stokes equations describe how water, air and every other everyday fluid moves. Start a fluid moving smoothly in three dimensions: does it stay smooth
        for ever, or can it develop a point of infinite spin in finite time? Jean Leray asked in 1934, and it became one of the Clay Institute’s Millennium Prize problems in
        2000. Two dimensions was settled long ago; in three, vortices can be stretched, and energy, the one quantity always under control, is too weak to stop them. Here
        the fluid is real: across <strong>{demoCount(getModule('navier-stokes'))} interactive demonstrations</strong> a solver of the equations runs in your browser and you
        stir it, switch its terms on and off, shed vortices behind a cylinder, check the energy and scaling laws to many digits, build Leray’s weak solutions, measure
        Kolmogorov’s −5/3 law, watch Burgers waves turn into shocks and one-dimensional Euler models blow up, empty energy into infinitely many scales in finite time, and
        read a dated status board of the blow-up claims made in 2026.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for the physics of real flows,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for existence, uniqueness and blow-up of ODEs,{' '}
        <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for the wider family these equations belong to,{' '}
        <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for divergence, curl and the Laplacian,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for the spectral methods behind the solver,{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for weak limits and Hausdorff
        dimension, and the other Millennium problems,{' '}
        <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink>, <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>,{' '}
        <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink>, <ModuleLink href="/hodge-conjecture">Hodge Conjecture</ModuleLink> and{' '}
        <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink>.
      </p>
    </ModuleOverviewLayout>
  );
}
