'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { LemonsAndSignalsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { LEMONS_AND_SIGNALS_PAGES } from '@/lib/lemons-and-signals-config';

const CONFIG: ModuleConfig = {
  name: 'Lemons and Signals',
  route: '/lemons-and-signals',
  accentColor: 'orange',
  icon: <LemonsAndSignalsIcon />,
};

const navigation = lessonNavigation(LEMONS_AND_SIGNALS_PAGES);

export function LemonsAndSignalsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {children}
    </ModulePageLayout>
  );
}
