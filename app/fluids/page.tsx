'use client';

import Link from 'next/link';
import {
  FLUIDS_PAGES,
  getTotalFluidDemos,
} from '@/lib/fluids-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FluidDynamicsIcon } from '@/components/shared/ModuleIcons';

export default function FluidsOverview() {
  const totalDemos = getTotalFluidDemos();

  return (
    <ModuleOverviewLayout
      name="Fluid Dynamics & Navier-Stokes"
      route="/fluids"
      accentColor="blue"
      icon={<FluidDynamicsIcon size={64} />}
      pages={FLUIDS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Explore the physics of flowing fluids through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Inject dye
        into a GPU-accelerated fluid solver, build potential flows, and discover
        why turbulence remains one of the great unsolved problems.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/diff-equations" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for the Navier-Stokes equations as a PDE system,{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for spectral methods used in turbulence simulation, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for vector fields and divergence on manifolds.
      </p>
    </ModuleOverviewLayout>
  );
}
