'use client';

import React from 'react';
import { ModulePageLayout, type ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MeasureTheoryIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { MEASURE_THEORY_PAGES } from '@/lib/measure-theory-config';

const CONFIG: ModuleConfig = {
  name: 'Measure Theory',
  route: '/measure-theory',
  accentColor: 'rose',
  icon: <MeasureTheoryIcon />,
};

const navigation = lessonNavigation(MEASURE_THEORY_PAGES);

export function MeasureTheoryPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
