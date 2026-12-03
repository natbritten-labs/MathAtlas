import Link from 'next/link';
import type { Metadata } from 'next';
import {
  FOURIER_PAGES,
  getTotalFourierDemos,
} from '@/lib/fourier-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FourierIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Fourier Analysis & Epicycles | MathAtlas',
  description:
    'Interactive exploration of Fourier Analysis - epicycle animations, FFT visualizations, audio spectrograms, and 2D image transforms. Learn through stunning demonstrations.',
  keywords: [
    'Fourier analysis',
    'Fourier series',
    'epicycles',
    'FFT',
    'fast Fourier transform',
    'spectrogram',
    'signal processing',
    'mathematics education',
  ],
  openGraph: {
    title: 'Fourier Analysis & Epicycles - Interactive Learning',
    description:
      'Explore Fourier Analysis through interactive demonstrations featuring epicycle drawings, audio visualization, and 2D transforms.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fourier Analysis & Epicycles - Interactive Learning',
    description:
      'Master Fourier Analysis through stunning visualizations: epicycles, spectrograms, and image transforms.',
  },
};

export default function FourierOverview() {
  const totalDemos = getTotalFourierDemos();

  return (
    <ModuleOverviewLayout
      name="Fourier Analysis & Epicycles"
      route="/fourier"
      accentColor="purple"
      icon={<FourierIcon size={64} />}
      pages={FOURIER_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover how any function can be expressed as a sum of sine waves through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Draw shapes with
        rotating circles, visualize audio frequencies, and see Fourier transforms
        in action.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/complex-analysis" className="text-orange-600 dark:text-orange-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for residues and contour integration of Fourier integrals,{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for convergence of Fourier series, and{' '}
        <Link href="/diff-equations" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for solving heat and wave equations by spectral decomposition.
      </p>
    </ModuleOverviewLayout>
  );
}
