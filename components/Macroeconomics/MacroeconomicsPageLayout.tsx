'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MacroeconomicsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { MACROECONOMICS_PAGES } from '@/lib/macroeconomics-config';

const CONFIG: ModuleConfig = {
  name: 'Macroeconomics',
  route: '/macroeconomics',
  accentColor: 'blue',
  icon: <MacroeconomicsIcon />,
};

const navigation = lessonNavigation(MACROECONOMICS_PAGES);

export function MacroeconomicsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
