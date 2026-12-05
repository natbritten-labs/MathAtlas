'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { BubblesAndPanicsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { BUBBLES_AND_PANICS_PAGES } from '@/lib/bubbles-and-panics-config';

const CONFIG: ModuleConfig = {
  name: 'Bubbles and Panics',
  route: '/bubbles-and-panics',
  accentColor: 'rose',
  icon: <BubblesAndPanicsIcon />,
};

const navigation = lessonNavigation(BUBBLES_AND_PANICS_PAGES);

export function BubblesAndPanicsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
