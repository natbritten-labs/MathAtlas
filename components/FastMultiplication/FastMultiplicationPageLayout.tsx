'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FastMultiplicationIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FAST_MULTIPLICATION_PAGES } from '@/lib/fast-multiplication-config';

const CONFIG: ModuleConfig = {
  name: 'Fast Multiplication',
  route: '/fast-multiplication',
  accentColor: 'rose',
  icon: <FastMultiplicationIcon />,
};

const navigation = lessonNavigation(FAST_MULTIPLICATION_PAGES);

export function FastMultiplicationPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
