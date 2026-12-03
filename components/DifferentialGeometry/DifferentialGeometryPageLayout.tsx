'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { DifferentialGeometryIcon } from '@/components/shared/ModuleIcons';
import {
  getDifferentialGeometryPageInfo,
  getPreviousDifferentialGeometryPage,
  getNextDifferentialGeometryPage,
} from '@/lib/differential-geometry-config';

const DIFFERENTIAL_GEOMETRY_CONFIG: ModuleConfig = {
  name: 'Differential Geometry',
  route: '/differential-geometry',
  accentColor: 'teal',
  icon: <DifferentialGeometryIcon />,
};

interface DifferentialGeometryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Differential Geometry learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function DifferentialGeometryPageLayout({
  slug,
  children,
}: DifferentialGeometryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={DIFFERENTIAL_GEOMETRY_CONFIG}
      getPageInfo={getDifferentialGeometryPageInfo}
      getPreviousPage={getPreviousDifferentialGeometryPage}
      getNextPage={getNextDifferentialGeometryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
