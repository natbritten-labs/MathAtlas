'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FermatIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FERMAT_PAGES } from '@/lib/fermats-last-theorem-config';

const CONFIG: ModuleConfig = {
  name: 'Fermat’s Last Theorem',
  route: '/fermats-last-theorem',
  accentColor: 'emerald',
  icon: <FermatIcon />,
};

const navigation = lessonNavigation(FERMAT_PAGES);

export function FermatPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
