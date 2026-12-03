'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { DifferentialCalculusIcon } from '@/components/shared/ModuleIcons';
import {
  getDifferentialCalculusPageInfo,
  getPreviousDifferentialCalculusPage,
  getNextDifferentialCalculusPage,
} from '@/lib/differential-calculus-config';

const DIFFERENTIAL_CALCULUS_CONFIG: ModuleConfig = {
  name: 'Differential Calculus',
  route: '/differential-calculus',
  accentColor: 'blue',
  icon: <DifferentialCalculusIcon />,
};

interface DifferentialCalculusPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function DifferentialCalculusPageLayout({ slug, children }: DifferentialCalculusPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={DIFFERENTIAL_CALCULUS_CONFIG}
      getPageInfo={getDifferentialCalculusPageInfo}
      getPreviousPage={getPreviousDifferentialCalculusPage}
      getNextPage={getNextDifferentialCalculusPage}
    >
      {children}
    </ModulePageLayout>
  );
}
