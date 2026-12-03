'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { IntegralCalculusIcon } from '@/components/shared/ModuleIcons';
import {
  getIntegralCalculusPageInfo,
  getPreviousIntegralCalculusPage,
  getNextIntegralCalculusPage,
} from '@/lib/integral-calculus-config';

const INTEGRAL_CALCULUS_CONFIG: ModuleConfig = {
  name: 'Integral Calculus',
  route: '/integral-calculus',
  accentColor: 'indigo',
  icon: <IntegralCalculusIcon />,
};

interface IntegralCalculusPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function IntegralCalculusPageLayout({ slug, children }: IntegralCalculusPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={INTEGRAL_CALCULUS_CONFIG}
      getPageInfo={getIntegralCalculusPageInfo}
      getPreviousPage={getPreviousIntegralCalculusPage}
      getNextPage={getNextIntegralCalculusPage}
    >
      {children}
    </ModulePageLayout>
  );
}
