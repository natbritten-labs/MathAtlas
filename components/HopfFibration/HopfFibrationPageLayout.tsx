'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { HopfFibrationIcon } from '@/components/shared/ModuleIcons';
import {
  getHopfFibrationPageInfo,
  getPreviousHopfFibrationPage,
  getNextHopfFibrationPage,
} from '@/lib/hopf-fibration-config';

const MODULE_CONFIG: ModuleConfig = {
  name: 'Hopf Fibration',
  route: '/hopf-fibration',
  accentColor: 'purple',
  icon: <HopfFibrationIcon />,
};

interface HopfFibrationPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function HopfFibrationPageLayout({ slug, children }: HopfFibrationPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MODULE_CONFIG}
      getPageInfo={getHopfFibrationPageInfo}
      getPreviousPage={getPreviousHopfFibrationPage}
      getNextPage={getNextHopfFibrationPage}
    >
      {children}
    </ModulePageLayout>
  );
}
