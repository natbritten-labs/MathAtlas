'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { PAdicNumbersIcon } from '@/components/shared/ModuleIcons';
import {
  getPAdicNumbersPageInfo,
  getPreviousPAdicNumbersPage,
  getNextPAdicNumbersPage,
} from '@/lib/p-adic-numbers-config';

const P_ADIC_NUMBERS_CONFIG: ModuleConfig = {
  name: 'p-adic Numbers',
  route: '/p-adic-numbers',
  accentColor: 'amber',
  icon: <PAdicNumbersIcon />,
};

interface PAdicNumbersPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function PAdicNumbersPageLayout({ slug, children }: PAdicNumbersPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={P_ADIC_NUMBERS_CONFIG}
      getPageInfo={getPAdicNumbersPageInfo}
      getPreviousPage={getPreviousPAdicNumbersPage}
      getNextPage={getNextPAdicNumbersPage}
    >
      {children}
    </ModulePageLayout>
  );
}
