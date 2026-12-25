'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ColoringPlaneIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { COLORING_THE_PLANE_PAGES } from '@/lib/coloring-the-plane-config';

const CONFIG: ModuleConfig = {
  name: 'Coloring the Plane',
  route: '/coloring-the-plane',
  accentColor: 'emerald',
  icon: <ColoringPlaneIcon />,
};

const navigation = lessonNavigation(COLORING_THE_PLANE_PAGES);

export function ColoringThePlanePageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
