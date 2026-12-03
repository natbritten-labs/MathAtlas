'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { FourColorTheoremIcon } from '@/components/shared/ModuleIcons';
import {
  getFourColorTheoremPageInfo,
  getPreviousFourColorTheoremPage,
  getNextFourColorTheoremPage,
} from '@/lib/four-color-theorem-config';

const FOUR_COLOR_THEOREM_CONFIG: ModuleConfig = {
  name: 'Four Color Theorem',
  route: '/four-color-theorem',
  accentColor: 'blue',
  icon: <FourColorTheoremIcon />,
};

interface FourColorTheoremPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function FourColorTheoremPageLayout({ slug, children }: FourColorTheoremPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={FOUR_COLOR_THEOREM_CONFIG}
      getPageInfo={getFourColorTheoremPageInfo}
      getPreviousPage={getPreviousFourColorTheoremPage}
      getNextPage={getNextFourColorTheoremPage}
    >
      {children}
    </ModulePageLayout>
  );
}
