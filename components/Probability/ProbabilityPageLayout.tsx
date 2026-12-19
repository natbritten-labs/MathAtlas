'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ProbabilityIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { PROBABILITY_PAGES } from '@/lib/probability-config';

const CONFIG: ModuleConfig = {
  name: 'Probability',
  route: '/probability',
  accentColor: 'amber',
  icon: <ProbabilityIcon />,
};

const navigation = lessonNavigation(PROBABILITY_PAGES);

export function ProbabilityPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
