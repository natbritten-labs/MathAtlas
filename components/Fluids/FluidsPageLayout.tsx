'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FluidDynamicsIcon } from '@/components/shared/ModuleIcons';
import {
  getFluidPageInfo,
  getPreviousFluidPage,
  getNextFluidPage,
} from '@/lib/fluids-config';

const FLUIDS_CONFIG: ModuleConfig = {
  name: 'Fluid Dynamics',
  route: '/fluids',
  accentColor: 'blue',
  icon: <FluidDynamicsIcon />,
};

interface FluidsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function FluidsPageLayout({
  slug,
  children,
}: FluidsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={FLUIDS_CONFIG}
      getPageInfo={getFluidPageInfo}
      getPreviousPage={getPreviousFluidPage}
      getNextPage={getNextFluidPage}
    >
      {children}
    </ModulePageLayout>
  );
}
