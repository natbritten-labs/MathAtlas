'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ElectromagnetismIcon } from '@/components/shared/ModuleIcons';
import {
  getElectromagnetismPageInfo,
  getPreviousElectromagnetismPage,
  getNextElectromagnetismPage,
} from '@/lib/electromagnetism-config';

const ELECTROMAGNETISM_CONFIG: ModuleConfig = {
  name: 'Electromagnetism',
  route: '/electromagnetism',
  accentColor: 'purple',
  icon: <ElectromagnetismIcon />,
};

interface ElectromagnetismPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function ElectromagnetismPageLayout({
  slug,
  children,
}: ElectromagnetismPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={ELECTROMAGNETISM_CONFIG}
      getPageInfo={getElectromagnetismPageInfo}
      getPreviousPage={getPreviousElectromagnetismPage}
      getNextPage={getNextElectromagnetismPage}
    >
      {children}
    </ModulePageLayout>
  );
}
