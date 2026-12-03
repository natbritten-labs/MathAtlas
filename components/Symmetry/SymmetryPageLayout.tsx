'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SymmetryIcon } from '@/components/shared/ModuleIcons';
import {
  getSymmetryPageInfo,
  getPreviousSymmetryPage,
  getNextSymmetryPage,
} from '@/lib/symmetry-config';

const SYMMETRY_CONFIG: ModuleConfig = {
  name: 'Symmetry & Tilings',
  route: '/symmetry',
  accentColor: 'cyan',
  icon: <SymmetryIcon />,
};

interface SymmetryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function SymmetryPageLayout({
  slug,
  children,
}: SymmetryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={SYMMETRY_CONFIG}
      getPageInfo={getSymmetryPageInfo}
      getPreviousPage={getPreviousSymmetryPage}
      getNextPage={getNextSymmetryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
