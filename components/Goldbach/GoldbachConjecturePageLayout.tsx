'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GoldbachIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { GOLDBACH_CONJECTURE_PAGES } from '@/lib/goldbach-conjecture-config';

const CONFIG: ModuleConfig = {
  name: 'Goldbach’s Conjecture',
  route: '/goldbach-conjecture',
  accentColor: 'orange',
  icon: <GoldbachIcon />,
};

const navigation = lessonNavigation(GOLDBACH_CONJECTURE_PAGES);

export function GoldbachConjecturePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
