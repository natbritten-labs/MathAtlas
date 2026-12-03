'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { HomotopyTypeTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getHomotopyTypeTheoryPageInfo,
  getPreviousHomotopyTypeTheoryPage,
  getNextHomotopyTypeTheoryPage,
} from '@/lib/homotopy-type-theory-config';

const HOMOTOPY_TYPE_THEORY_CONFIG: ModuleConfig = {
  name: 'Homotopy Type Theory',
  route: '/homotopy-type-theory',
  accentColor: 'violet',
  icon: <HomotopyTypeTheoryIcon />,
};

interface HomotopyTypeTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function HomotopyTypeTheoryPageLayout({
  slug,
  children,
}: HomotopyTypeTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={HOMOTOPY_TYPE_THEORY_CONFIG}
      getPageInfo={getHomotopyTypeTheoryPageInfo}
      getPreviousPage={getPreviousHomotopyTypeTheoryPage}
      getNextPage={getNextHomotopyTypeTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
