'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { NumberTheoryIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { NUMBER_THEORY_PAGES } from '@/lib/number-theory-config';

const CONFIG: ModuleConfig = {
  name: 'Number Theory',
  route: '/number-theory',
  accentColor: 'amber',
  icon: <NumberTheoryIcon />,
};

const navigation = lessonNavigation(NUMBER_THEORY_PAGES);

export function NumberTheoryPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
