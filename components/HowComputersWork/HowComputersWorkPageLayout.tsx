'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { HowComputersWorkIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { HOW_COMPUTERS_WORK_PAGES } from '@/lib/how-computers-work-config';

const CONFIG: ModuleConfig = {
  name: 'How Computers Work',
  route: '/how-computers-work',
  accentColor: 'purple',
  icon: <HowComputersWorkIcon />,
};

const navigation = lessonNavigation(HOW_COMPUTERS_WORK_PAGES);

export function HowComputersWorkPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
