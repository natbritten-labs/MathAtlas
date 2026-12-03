'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GaloisTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getGaloisTheoryPageInfo,
  getPreviousGaloisTheoryPage,
  getNextGaloisTheoryPage,
} from '@/lib/galois-theory-config';

const GALOIS_THEORY_CONFIG: ModuleConfig = {
  name: 'Galois Theory',
  route: '/galois-theory',
  accentColor: 'purple',
  icon: <GaloisTheoryIcon />,
};

interface GaloisTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function GaloisTheoryPageLayout({
  slug,
  children,
}: GaloisTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={GALOIS_THEORY_CONFIG}
      getPageInfo={getGaloisTheoryPageInfo}
      getPreviousPage={getPreviousGaloisTheoryPage}
      getNextPage={getNextGaloisTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
