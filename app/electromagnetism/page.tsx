import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ELECTROMAGNETISM_PAGES,
  getTotalElectromagnetismDemos,
} from '@/lib/electromagnetism-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ElectromagnetismIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Electromagnetism | MathAtlas',
  description:
    "Interactive exploration of Electromagnetism - electric and magnetic fields, Gauss's law, Faraday's law, Maxwell's equations, and electromagnetic waves.",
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
  openGraph: {
    title: 'Electromagnetism - Interactive Learning',
    description: "Explore electromagnetism through interactive demonstrations: field lines, Maxwell's equations, and wave propagation.",
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Electromagnetism - Interactive Learning',
    description: "Master electromagnetism: field visualizations, Faraday's induction, and polarization.",
  },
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
        Explore the beautiful interplay of electric and magnetic fields through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. From Coulomb&apos;s
        law to Maxwell&apos;s equations and electromagnetic wave propagation.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/fourier" className="text-module hover:underline">
          Fourier Analysis
        </Link>
        {' '}for plane-wave solutions and spectral methods,{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for Maxwell&apos;s equations on curved spacetime, and{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for the unification of electric and magnetic fields under Lorentz transformations.
      </p>
    </ModuleOverviewLayout>
  );
}
