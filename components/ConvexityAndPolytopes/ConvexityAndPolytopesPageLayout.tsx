'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ConvexityAndPolytopesIcon } from '@/components/shared/ModuleIcons';
import {
  getConvexityAndPolytopesPageInfo,
  getPreviousConvexityAndPolytopesPage,
  getNextConvexityAndPolytopesPage,
} from '@/lib/convexity-and-polytopes-config';

const POLYTOPES_CONFIG: ModuleConfig = {
  name: 'Convexity and Polytopes',
  route: '/convexity-and-polytopes',
  accentColor: 'rose',
  icon: <ConvexityAndPolytopesIcon />,
};

interface ConvexityAndPolytopesPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ConvexityAndPolytopesPageLayout({
  slug,
  children,
}: ConvexityAndPolytopesPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={POLYTOPES_CONFIG}
      getPageInfo={getConvexityAndPolytopesPageInfo}
      getPreviousPage={getPreviousConvexityAndPolytopesPage}
      getNextPage={getNextConvexityAndPolytopesPage}
    >
      {children}
    </ModulePageLayout>
  );
}
