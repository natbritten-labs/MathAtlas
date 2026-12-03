import Link from 'next/link';
import type { Metadata } from 'next';
import {
  RELATIVITY_PAGES,
  getTotalRelativityDemos,
} from '@/lib/relativity-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RelativityIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'General Relativity & Spacetime | MathAtlas',
  description:
    'Interactive exploration of General Relativity and Spacetime — gravitational lensing, curved spacetime, black holes, gravitational waves, and cosmology.',
  keywords: [
    'general relativity',
    'spacetime',
    'black holes',
    'gravitational lensing',
    'gravitational waves',
    'Einstein equations',
    'cosmology',
    'geodesics',
    'mathematics education',
  ],
  openGraph: {
    title: 'General Relativity & Spacetime - Interactive Learning',
    description:
      'Explore Einstein\'s general relativity through stunning GPU-accelerated visualizations and interactive simulations.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'General Relativity & Spacetime - Interactive Learning',
    description:
      'Bend light around black holes, watch spacetime curve, and ride gravitational waves — all in your browser.',
  },
};

export default function RelativityOverview() {
  const totalDemos = getTotalRelativityDemos();

  return (
    <ModuleOverviewLayout
      name="General Relativity & Spacetime"
      route="/relativity"
      accentColor="amber"
      icon={<RelativityIcon size={64} />}
      pages={RELATIVITY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        From the speed of light to the fate of the universe through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Bend light
        around black holes, watch spacetime curve under mass, and ride
        gravitational waves — all in your browser.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for curved spacetime as a pseudo-Riemannian manifold,{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the Lorentz group of spacetime symmetries, and{' '}
        <Link href="/electromagnetism" className="text-purple-600 dark:text-purple-400 hover:underline">
          Electromagnetism
        </Link>
        {' '}for the prototype field theory that motivated special relativity.
      </p>
    </ModuleOverviewLayout>
  );
}
