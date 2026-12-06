'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { EconomicGrowthIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { ECONOMIC_GROWTH_PAGES } from '@/lib/economic-growth-config';

const CONFIG: ModuleConfig = {
  name: 'Economic Growth',
  route: '/economic-growth',
  accentColor: 'emerald',
  icon: <EconomicGrowthIcon />,
};

const navigation = lessonNavigation(ECONOMIC_GROWTH_PAGES);

export function EconomicGrowthPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
