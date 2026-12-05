'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CyclesAndChaosIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { CYCLES_AND_CHAOS_PAGES } from '@/lib/cycles-and-chaos-config';

const CONFIG: ModuleConfig = {
  name: 'Cycles and Chaos',
  route: '/cycles-and-chaos',
  accentColor: 'fuchsia',
  icon: <CyclesAndChaosIcon />,
};

const navigation = lessonNavigation(CYCLES_AND_CHAOS_PAGES);

export function CyclesAndChaosPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
