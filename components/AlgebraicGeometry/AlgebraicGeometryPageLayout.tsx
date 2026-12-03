'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { AlgebraicGeometryIcon } from '@/components/shared/ModuleIcons';
import {
  getAlgebraicGeometryPageInfo,
  getPreviousAlgebraicGeometryPage,
  getNextAlgebraicGeometryPage,
} from '@/lib/algebraic-geometry-config';

const ALGEBRAIC_GEOMETRY_CONFIG: ModuleConfig = {
  name: 'Algebraic Geometry',
  route: '/algebraic-geometry',
  accentColor: 'violet',
  icon: <AlgebraicGeometryIcon />,
};

interface AlgebraicGeometryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function AlgebraicGeometryPageLayout({
  slug,
  children,
}: AlgebraicGeometryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={ALGEBRAIC_GEOMETRY_CONFIG}
      getPageInfo={getAlgebraicGeometryPageInfo}
      getPreviousPage={getPreviousAlgebraicGeometryPage}
      getNextPage={getNextAlgebraicGeometryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
