'use client';

import React from 'react';
import { ModulePageLayout, type ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ComplexAnalysisIcon } from '@/components/shared/ModuleIcons';
import { COMPLEX_ANALYSIS_PAGES } from '@/lib/complex-analysis-config';
import { lessonNavigation } from '@/lib/lesson-navigation';

const CONFIG: ModuleConfig = {
  name: 'Complex Analysis',
  route: '/complex-analysis',
  accentColor: 'orange',
  icon: <ComplexAnalysisIcon />,
};

const navigation = lessonNavigation(COMPLEX_ANALYSIS_PAGES);

export function ComplexPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
