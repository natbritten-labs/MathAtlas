'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SchanuelIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { SCHANUEL_PAGES } from '@/lib/schanuels-conjecture-config';

const CONFIG: ModuleConfig = {
  name: 'Schanuel’s Conjecture',
  route: '/schanuels-conjecture',
  accentColor: 'violet',
  icon: <SchanuelIcon />,
};

const navigation = lessonNavigation(SCHANUEL_PAGES);

export function SchanuelsConjecturePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
