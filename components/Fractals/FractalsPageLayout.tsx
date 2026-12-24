'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FractalsIcon } from '@/components/shared/ModuleIcons';
import { FRACTALS_PAGES } from '@/lib/fractals-config';
import { lessonNavigation } from '@/lib/lesson-navigation';

const CONFIG: ModuleConfig = {
  name: 'Fractals',
  route: '/fractals',
  accentColor: 'teal',
  icon: <FractalsIcon />,
};

const navigation = lessonNavigation(FRACTALS_PAGES);

export function FractalsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
