'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MachineLearningIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { MACHINE_LEARNING_PAGES } from '@/lib/machine-learning-config';

const CONFIG: ModuleConfig = {
  name: 'Machine Learning',
  route: '/machine-learning',
  accentColor: 'emerald',
  icon: <MachineLearningIcon />,
};

const navigation = lessonNavigation(MACHINE_LEARNING_PAGES);

export function MachineLearningPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
