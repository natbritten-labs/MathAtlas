'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { NumberSystemsIcon } from '@/components/shared/ModuleIcons';
import {
  getNumberSystemsPageInfo,
  getPreviousNumberSystemsPage,
  getNextNumberSystemsPage,
} from '@/lib/number-systems-config';

const NUMBER_SYSTEMS_CONFIG: ModuleConfig = {
  name: 'Number Systems',
  route: '/number-systems',
  accentColor: 'cyan',
  icon: <NumberSystemsIcon />,
};

export function NumberSystemsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={NUMBER_SYSTEMS_CONFIG}
      getPageInfo={getNumberSystemsPageInfo}
      getPreviousPage={getPreviousNumberSystemsPage}
      getNextPage={getNextNumberSystemsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
