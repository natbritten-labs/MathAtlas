import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  ELECTROMAGNETISM_PAGES,
  getTotalElectromagnetismDemos,
} from '@/lib/electromagnetism-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ElectromagnetismIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('electromagnetism'),
  description:
    'Explore the electric field around charges and see how changing magnetic flux induces a voltage. Connect field diagrams to Maxwell’s equations.',
  keywords: [
    'electromagnetism',
    'Maxwell equations',
    'electric field',
    'magnetic field',
    'electromagnetic waves',
    'Gauss law',
    'Faraday law',
    'mathematics education',
  ],
  ...moduleShareMetadata('electromagnetism'),
};

export default function ElectromagnetismOverview() {
  const totalDemos = getTotalElectromagnetismDemos();

  return (
    <ModuleOverviewLayout
      name="Electromagnetism"
      route="/electromagnetism"
      accentColor="purple"
      icon={<ElectromagnetismIcon size={64} />}
      pages={ELECTROMAGNETISM_PAGES}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/fourier">
          Fourier Analysis
        </ModuleLink>
        {' '}for plane-wave solutions and spectral methods,{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for Maxwell&apos;s equations on curved spacetime,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for what light does as a wave, and{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for the unification of electric and magnetic fields under Lorentz transformations.
      </p>
    </ModuleOverviewLayout>
  );
}
