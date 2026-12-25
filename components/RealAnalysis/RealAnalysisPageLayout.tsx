'use client';

import React from 'react';
import { ModulePageLayout, type ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RealAnalysisIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { REAL_ANALYSIS_PAGES } from '@/lib/real-analysis-config';

const CONFIG: ModuleConfig = {
  name: 'Real Analysis',
  route: '/real-analysis',
  accentColor: 'emerald',
  icon: <RealAnalysisIcon />,
};

const navigation = lessonNavigation(REAL_ANALYSIS_PAGES);

export function RealAnalysisPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
