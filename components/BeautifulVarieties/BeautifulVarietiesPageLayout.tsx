'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { BeautifulVarietiesIcon } from '@/components/shared/ModuleIcons';
import {
  getBeautifulVarietiesPageInfo,
  getPreviousBeautifulVarietiesPage,
  getNextBeautifulVarietiesPage,
} from '@/lib/beautiful-varieties-config';

const BEAUTIFUL_VARIETIES_CONFIG: ModuleConfig = {
  name: 'Beautiful Varieties',
  route: '/beautiful-varieties',
  accentColor: 'fuchsia',
  icon: <BeautifulVarietiesIcon />,
};

interface BeautifulVarietiesPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function BeautifulVarietiesPageLayout({
  slug,
  children,
}: BeautifulVarietiesPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={BEAUTIFUL_VARIETIES_CONFIG}
      getPageInfo={getBeautifulVarietiesPageInfo}
      getPreviousPage={getPreviousBeautifulVarietiesPage}
      getNextPage={getNextBeautifulVarietiesPage}
    >
      {children}
    </ModulePageLayout>
  );
}
