'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { HyperbolicGeometryIcon } from '@/components/shared/ModuleIcons';
import {
  getHyperbolicGeometryPageInfo,
  getPreviousHyperbolicGeometryPage,
  getNextHyperbolicGeometryPage,
} from '@/lib/hyperbolic-geometry-config';

const HYPERBOLIC_GEOMETRY_CONFIG: ModuleConfig = {
  name: 'Hyperbolic Geometry',
  route: '/hyperbolic-geometry',
  accentColor: 'indigo',
  icon: <HyperbolicGeometryIcon />,
};

interface HyperbolicGeometryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function HyperbolicGeometryPageLayout({
  slug,
  children,
}: HyperbolicGeometryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={HYPERBOLIC_GEOMETRY_CONFIG}
      getPageInfo={getHyperbolicGeometryPageInfo}
      getPreviousPage={getPreviousHyperbolicGeometryPage}
      getNextPage={getNextHyperbolicGeometryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
