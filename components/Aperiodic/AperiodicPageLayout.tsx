'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AperiodicIcon } from '@/components/shared/ModuleIcons';
import {
  getAperiodicPageInfo,
  getPreviousAperiodicPage,
  getNextAperiodicPage,
} from '@/lib/aperiodic-config';

const APERIODIC_CONFIG: ModuleConfig = {
  name: 'Aperiodic Tilings',
  route: '/aperiodic',
  accentColor: 'amber',
  icon: <AperiodicIcon />,
};

interface AperiodicPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function AperiodicPageLayout({ slug, children }: AperiodicPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={APERIODIC_CONFIG}
      getPageInfo={getAperiodicPageInfo}
      getPreviousPage={getPreviousAperiodicPage}
      getNextPage={getNextAperiodicPage}
    >
      {children}
    </ModulePageLayout>
  );
}
