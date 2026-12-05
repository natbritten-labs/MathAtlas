'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SupplyAndDemandIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { SUPPLY_AND_DEMAND_PAGES } from '@/lib/supply-and-demand-config';

const CONFIG: ModuleConfig = {
  name: 'Supply and Demand',
  route: '/supply-and-demand',
  accentColor: 'amber',
  icon: <SupplyAndDemandIcon />,
};

const navigation = lessonNavigation(SUPPLY_AND_DEMAND_PAGES);

export function SupplyAndDemandPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
