'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { PartialDifferentialEquationsIcon } from '@/components/shared/ModuleIcons';
import {
  getPartialDifferentialEquationsPageInfo,
  getPreviousPartialDifferentialEquationsPage,
  getNextPartialDifferentialEquationsPage,
} from '@/lib/partial-differential-equations-config';

const PDE_CONFIG: ModuleConfig = {
  name: 'Partial Differential Equations',
  route: '/partial-differential-equations',
  accentColor: 'indigo',
  icon: <PartialDifferentialEquationsIcon />,
};

interface PartialDifferentialEquationsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function PartialDifferentialEquationsPageLayout({
  slug,
  children,
}: PartialDifferentialEquationsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={PDE_CONFIG}
      getPageInfo={getPartialDifferentialEquationsPageInfo}
      getPreviousPage={getPreviousPartialDifferentialEquationsPage}
      getNextPage={getNextPartialDifferentialEquationsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
