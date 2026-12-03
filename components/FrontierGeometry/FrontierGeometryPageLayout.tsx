'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FrontierGeometryIcon } from '@/components/shared/ModuleIcons';
import {
  getFrontierGeometryPageInfo,
  getPreviousFrontierGeometryPage,
  getNextFrontierGeometryPage,
} from '@/lib/frontier-geometry-config';

const FRONTIER_GEOMETRY_CONFIG: ModuleConfig = {
  name: 'Frontier Geometry',
  route: '/frontier-geometry',
  accentColor: 'orange',
  icon: <FrontierGeometryIcon />,
};

interface FrontierGeometryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function FrontierGeometryPageLayout({ slug, children }: FrontierGeometryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={FRONTIER_GEOMETRY_CONFIG}
      getPageInfo={getFrontierGeometryPageInfo}
      getPreviousPage={getPreviousFrontierGeometryPage}
      getNextPage={getNextFrontierGeometryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
