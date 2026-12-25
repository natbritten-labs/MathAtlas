'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GroupTheoryIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { GROUP_THEORY_PAGES } from '@/lib/group-theory-config';

const CONFIG: ModuleConfig = {
  name: 'Group Theory',
  route: '/group-theory',
  accentColor: 'teal',
  icon: <GroupTheoryIcon />,
};

const navigation = lessonNavigation(GROUP_THEORY_PAGES);

export function GroupTheoryPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
