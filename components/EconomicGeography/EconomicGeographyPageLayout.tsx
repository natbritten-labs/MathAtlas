'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { EconomicGeographyIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { ECONOMIC_GEOGRAPHY_PAGES } from '@/lib/economic-geography-config';

const CONFIG: ModuleConfig = {
  name: 'Economic Geography',
  route: '/economic-geography',
  accentColor: 'teal',
  icon: <EconomicGeographyIcon />,
};

const navigation = lessonNavigation(ECONOMIC_GEOGRAPHY_PAGES);

export function EconomicGeographyPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
