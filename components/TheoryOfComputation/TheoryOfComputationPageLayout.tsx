'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { TheoryOfComputationIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { THEORY_OF_COMPUTATION_PAGES } from '@/lib/theory-of-computation-config';

const CONFIG: ModuleConfig = {
  name: 'Theory of Computation',
  route: '/theory-of-computation',
  accentColor: 'teal',
  icon: <TheoryOfComputationIcon />,
};

const navigation = lessonNavigation(THEORY_OF_COMPUTATION_PAGES);

export function TheoryOfComputationPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
