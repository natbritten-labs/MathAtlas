'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AlgorithmsIcon } from '@/components/shared/ModuleIcons';
import { algorithmsNavigation } from '@/lib/algorithms-config';

const ALGORITHMS_CONFIG: ModuleConfig = {
  name: 'Algorithms',
  route: '/algorithms',
  accentColor: 'indigo',
  icon: <AlgorithmsIcon />,
};

/** Layout wrapper for Algorithms lessons: navigation, progress and the module accent. */
export function AlgorithmsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={ALGORITHMS_CONFIG} {...algorithmsNavigation}>
      {children}
    </ModulePageLayout>
  );
}
