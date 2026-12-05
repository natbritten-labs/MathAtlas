'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { EmergentEconomiesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { EMERGENT_ECONOMIES_PAGES } from '@/lib/emergent-economies-config';

const CONFIG: ModuleConfig = {
  name: 'Emergent Economies',
  route: '/emergent-economies',
  accentColor: 'cyan',
  icon: <EmergentEconomiesIcon />,
};

const navigation = lessonNavigation(EMERGENT_ECONOMIES_PAGES);

export function EmergentEconomiesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
