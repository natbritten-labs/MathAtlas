'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CombinatoricsIcon } from '@/components/shared/ModuleIcons';
import { COMBINATORICS_PAGES } from '@/lib/combinatorics-config';
import { lessonNavigation } from '@/lib/lesson-navigation';

const CONFIG: ModuleConfig = {
  name: 'Combinatorics & Counting',
  route: '/combinatorics',
  accentColor: 'orange',
  icon: <CombinatoricsIcon />,
};

const navigation = lessonNavigation(COMBINATORICS_PAGES);

export function CombinatoricsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
