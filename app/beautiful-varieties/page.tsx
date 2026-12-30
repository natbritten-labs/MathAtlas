import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { VarietiesRoom } from '@/components/BeautifulVarieties/Room/VarietiesRoom';
import {
  BEAUTIFUL_VARIETIES_PAGES,
  getTotalBeautifulVarietiesDemos,
} from '@/lib/beautiful-varieties-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { BeautifulVarietiesIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('beautiful-varieties'),
  description:
    'Explore algebraic curves as surfaces with handles, watch singularities form and see how a complex curve casts a shadow called an amoeba.',
  keywords: [
    'algebraic geometry',
    'beautiful mathematics',
    'togliatti quintic',
    'barth decic',
    'tropical geometry',
    'amoeba',
    '3264 conics',
    'enumerative geometry',
    'hesse configuration',
    'ade singularities',
    'toric varieties',
    'hilbert 16th problem',
    'mathematics education',
  ],
  ...moduleShareMetadata('beautiful-varieties'),
};

export default function BeautifulVarietiesOverview() {
  const totalDemos = getTotalBeautifulVarietiesDemos();

  return (
    <ModuleOverviewLayout
      name="Beautiful Varieties"
      route="/beautiful-varieties"
      accentColor="fuchsia"
      icon={<BeautifulVarietiesIcon size={64} />}
      pages={BEAUTIFUL_VARIETIES_PAGES}
      room={<VarietiesRoom />}
    >
      <p className="text-lg text-foreground/80">
        A gallery of the most beautiful objects in algebraic geometry —{' '}
        <strong>{totalDemos} interactive demonstrations</strong> showcasing
        world-record singular surfaces, tropical curves and their amoebas,
        the 3264 conics, the Hesse configuration, ADE singularities,
        elliptic curves as doughnuts, polygons that are secretly spaces, and
        the wild ovals of Hilbert&rsquo;s 16th problem. One masterpiece per
        room; no prerequisites, just wonder.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for the theory behind these objects — varieties, projective
        space, and the algebra–geometry dictionary,{' '}
        <Link href="/schemes" className="text-rose-600 dark:text-rose-400 hover:underline">
          Schemes
        </Link>
        {' '}for the modern foundations, and{' '}
        <Link href="/lie-groups" className="text-purple-600 dark:text-purple-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the Dynkin diagrams that reappear in the ADE singularities.
      </p>
    </ModuleOverviewLayout>
  );
}
