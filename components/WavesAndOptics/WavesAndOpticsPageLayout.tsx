'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { WavesAndOpticsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { WAVES_AND_OPTICS_PAGES } from '@/lib/waves-and-optics-config';

const CONFIG: ModuleConfig = {
  name: 'Waves and Optics',
  route: '/waves-and-optics',
  accentColor: 'fuchsia',
  icon: <WavesAndOpticsIcon />,
};

const navigation = lessonNavigation(WAVES_AND_OPTICS_PAGES);

export function WavesAndOpticsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
