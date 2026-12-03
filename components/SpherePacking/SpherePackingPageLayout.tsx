'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SpherePackingIcon } from '@/components/shared/ModuleIcons';
import {
  getSpherePackingPageInfo,
  getPreviousSpherePackingPage,
  getNextSpherePackingPage,
} from '@/lib/sphere-packing-config';

const SPHERE_PACKING_CONFIG: ModuleConfig = {
  name: 'Sphere Packing',
  route: '/sphere-packing',
  accentColor: 'violet',
  icon: <SpherePackingIcon />,
};

interface SpherePackingPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function SpherePackingPageLayout({
  slug,
  children,
}: SpherePackingPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={SPHERE_PACKING_CONFIG}
      getPageInfo={getSpherePackingPageInfo}
      getPreviousPage={getPreviousSpherePackingPage}
      getNextPage={getNextSpherePackingPage}
    >
      {children}
    </ModulePageLayout>
  );
}
