'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GeometryIcon } from '@/components/shared/ModuleIcons';
import {
  getGeometryPageInfo,
  getPreviousGeometryPage,
  getNextGeometryPage,
} from '@/lib/geometry-config';

const GEOMETRY_CONFIG: ModuleConfig = {
  name: 'Geometry and Trigonometry',
  route: '/geometry',
  accentColor: 'blue',
  icon: <GeometryIcon />,
};

interface GeometryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function GeometryPageLayout({ slug, children }: GeometryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={GEOMETRY_CONFIG}
      getPageInfo={getGeometryPageInfo}
      getPreviousPage={getPreviousGeometryPage}
      getNextPage={getNextGeometryPage}
    >
      {/* Readouts here carry several digits and a unit: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal">{children}</div>
    </ModulePageLayout>
  );
}
