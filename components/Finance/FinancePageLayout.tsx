'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FinanceIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FINANCE_PAGES } from '@/lib/finance-config';

const CONFIG: ModuleConfig = {
  name: 'Finance',
  route: '/finance',
  accentColor: 'purple',
  icon: <FinanceIcon />,
};

const navigation = lessonNavigation(FINANCE_PAGES);

export function FinancePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
