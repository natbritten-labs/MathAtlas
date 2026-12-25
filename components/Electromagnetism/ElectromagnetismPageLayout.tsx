'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ElectromagnetismIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { ELECTROMAGNETISM_PAGES } from '@/lib/electromagnetism-config';

const CONFIG: ModuleConfig = {
  name: 'Electromagnetism',
  route: '/electromagnetism',
  accentColor: 'purple',
  icon: <ElectromagnetismIcon />,
};

const navigation = lessonNavigation(ELECTROMAGNETISM_PAGES);

export function ElectromagnetismPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
