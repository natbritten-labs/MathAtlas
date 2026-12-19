'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { NavierStokesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { NAVIER_STOKES_PAGES } from '@/lib/navier-stokes-config';

const CONFIG: ModuleConfig = {
  name: 'The Navier–Stokes Problem',
  route: '/navier-stokes',
  accentColor: 'violet',
  icon: <NavierStokesIcon />,
};

const navigation = lessonNavigation(NAVIER_STOKES_PAGES);

export function NavierStokesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
