'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FourierIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { FOURIER_PAGES } from '@/lib/fourier-config';

const CONFIG: ModuleConfig = {
  name: 'Fourier',
  route: '/fourier',
  accentColor: 'purple',
  icon: <FourierIcon />,
};

const navigation = lessonNavigation(FOURIER_PAGES);

export function FourierPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
