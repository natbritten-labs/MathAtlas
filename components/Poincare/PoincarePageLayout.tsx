'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { PoincareIcon } from '@/components/shared/ModuleIcons';
import { getPoincarePageInfo, getPreviousPoincarePage, getNextPoincarePage } from '@/lib/poincare-config';

const POINCARE_CONFIG: ModuleConfig = {
  name: 'Poincaré Conjecture',
  route: '/poincare-conjecture',
  accentColor: 'rose',
  icon: <PoincareIcon />,
};

interface PoincarePageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function PoincarePageLayout({ slug, children }: PoincarePageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={POINCARE_CONFIG}
      getPageInfo={getPoincarePageInfo}
      getPreviousPage={getPreviousPoincarePage}
      getNextPage={getNextPoincarePage}
    >
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
