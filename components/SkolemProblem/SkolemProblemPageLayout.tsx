'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SkolemIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { SKOLEM_PAGES } from '@/lib/skolem-problem-config';

const CONFIG: ModuleConfig = {
  name: 'The Skolem Problem',
  route: '/skolem-problem',
  accentColor: 'amber',
  icon: <SkolemIcon />,
};

const navigation = lessonNavigation(SKOLEM_PAGES);

export function SkolemProblemPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Readouts here carry long numbers: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:[overflow-wrap:anywhere]">{children}</div>
    </ModulePageLayout>
  );
}
