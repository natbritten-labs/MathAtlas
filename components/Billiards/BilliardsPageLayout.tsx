'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { BilliardsIcon } from '@/components/shared/ModuleIcons';
import {
  getBilliardsPageInfo,
  getPreviousBilliardsPage,
  getNextBilliardsPage,
} from '@/lib/billiards-config';

const BILLIARDS_CONFIG: ModuleConfig = {
  name: 'Mathematical Billiards',
  route: '/billiards',
  accentColor: 'emerald',
  icon: <BilliardsIcon />,
};

interface BilliardsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function BilliardsPageLayout({ slug, children }: BilliardsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={BILLIARDS_CONFIG}
      getPageInfo={getBilliardsPageInfo}
      getPreviousPage={getPreviousBilliardsPage}
      getNextPage={getNextBilliardsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
