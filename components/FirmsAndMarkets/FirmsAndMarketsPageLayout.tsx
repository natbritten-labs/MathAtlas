'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FirmsAndMarketsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FIRMS_AND_MARKETS_PAGES } from '@/lib/firms-and-markets-config';

const CONFIG: ModuleConfig = {
  name: 'Firms and Markets',
  route: '/firms-and-markets',
  accentColor: 'emerald',
  icon: <FirmsAndMarketsIcon />,
};

const navigation = lessonNavigation(FIRMS_AND_MARKETS_PAGES);

export function FirmsAndMarketsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
