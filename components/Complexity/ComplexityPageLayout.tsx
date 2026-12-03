'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ComputationalComplexityIcon } from '@/components/shared/ModuleIcons';
import {
  getComplexityPageInfo,
  getPreviousComplexityPage,
  getNextComplexityPage,
} from '@/lib/computational-complexity-config';

const COMPLEXITY_CONFIG: ModuleConfig = {
  name: 'Computational Complexity',
  route: '/computational-complexity',
  accentColor: 'fuchsia',
  icon: <ComputationalComplexityIcon />,
};

interface ComplexityPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ComplexityPageLayout({ slug, children }: ComplexityPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={COMPLEXITY_CONFIG}
      getPageInfo={getComplexityPageInfo}
      getPreviousPage={getPreviousComplexityPage}
      getNextPage={getNextComplexityPage}
    >
      {children}
    </ModulePageLayout>
  );
}
