'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FunctionsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FUNCTIONS_PAGES } from '@/lib/functions-config';

const CONFIG: ModuleConfig = {
  name: 'Functions and Their Graphs',
  route: '/functions',
  accentColor: 'orange',
  icon: <FunctionsIcon />,
};

const navigation = lessonNavigation(FUNCTIONS_PAGES);

export function FunctionsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
