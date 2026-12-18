'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { YangMillsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { YANG_MILLS_PAGES } from '@/lib/yang-mills-config';

const CONFIG: ModuleConfig = {
  name: 'Yang–Mills and the Mass Gap',
  route: '/yang-mills',
  accentColor: 'orange',
  icon: <YangMillsIcon />,
};

const navigation = lessonNavigation(YANG_MILLS_PAGES);

export function YangMillsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
