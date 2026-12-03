'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RiemannIcon } from '@/components/shared/ModuleIcons';
import {
  getRiemannPageInfo,
  getPreviousRiemannPage,
  getNextRiemannPage,
} from '@/lib/riemann-hypothesis-config';

const RIEMANN_CONFIG: ModuleConfig = {
  name: 'Riemann Hypothesis',
  route: '/riemann-hypothesis',
  accentColor: 'fuchsia',
  icon: <RiemannIcon />,
};

interface RiemannPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RiemannPageLayout({ slug, children }: RiemannPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={RIEMANN_CONFIG}
      getPageInfo={getRiemannPageInfo}
      getPreviousPage={getPreviousRiemannPage}
      getNextPage={getNextRiemannPage}
    >
      {children}
    </ModulePageLayout>
  );
}
