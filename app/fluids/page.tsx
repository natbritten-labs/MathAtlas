import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  FLUIDS_PAGES,
  getTotalFluidDemos,
} from '@/lib/fluids-config';
import { FluidsRoom } from '@/components/Fluids/Room/FluidsRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FluidDynamicsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('fluids'),
  description:
    'Trace a particle through a velocity field and watch a vortex form. Explore boundary layers, turbulence and the Navier–Stokes equations.',
  ...moduleShareMetadata('fluids'),
};

export default function FluidsOverview() {
  const totalDemos = getTotalFluidDemos();

  return (
    <ModuleOverviewLayout
      name="Fluid Dynamics & Navier-Stokes"
      route="/fluids"
      accentColor="blue"
      icon={<FluidDynamicsIcon size={64} />}
      pages={FLUIDS_PAGES}
      room={<FluidsRoom />}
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
        {' '}for following a path step by step through a flow,{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for spectral methods used in turbulence simulation,{' '}
        <ModuleLink href="/cellular-automata/fluids-from-bits">Fluids from Bits</ModuleLink> for whirls made of ones and zeros, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for vector fields and divergence on manifolds.
      </p>
    </ModuleOverviewLayout>
  );
}
