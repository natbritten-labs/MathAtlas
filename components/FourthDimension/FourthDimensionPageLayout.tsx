'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FourthDimensionIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FOURTH_DIMENSION_PAGES } from '@/lib/fourth-dimension-config';

const CONFIG: ModuleConfig = {
  name: 'The Fourth Dimension',
  route: '/fourth-dimension',
  accentColor: 'cyan',
  icon: <FourthDimensionIcon />,
};

const navigation = lessonNavigation(FOURTH_DIMENSION_PAGES);

export function FourthDimensionPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
