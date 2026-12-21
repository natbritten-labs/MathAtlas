'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { BlackHolesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { BLACK_HOLES_PAGES } from '@/lib/black-holes-config';

const CONFIG: ModuleConfig = {
  name: 'Black Holes',
  route: '/black-holes',
  accentColor: 'teal',
  icon: <BlackHolesIcon />,
};

const navigation = lessonNavigation(BLACK_HOLES_PAGES);

export function BlackHolesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
