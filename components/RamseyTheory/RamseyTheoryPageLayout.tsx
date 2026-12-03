'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RamseyTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getRamseyTheoryPageInfo,
  getPreviousRamseyTheoryPage,
  getNextRamseyTheoryPage,
} from '@/lib/ramsey-theory-config';

const RAMSEY_THEORY_CONFIG: ModuleConfig = {
  name: 'Ramsey Theory',
  route: '/ramsey-theory',
  accentColor: 'rose',
  icon: <RamseyTheoryIcon />,
};

interface RamseyTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RamseyTheoryPageLayout({
  slug,
  children,
}: RamseyTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={RAMSEY_THEORY_CONFIG}
      getPageInfo={getRamseyTheoryPageInfo}
      getPreviousPage={getPreviousRamseyTheoryPage}
      getNextPage={getNextRamseyTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
