'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { SimpleGroupsIcon } from '@/components/shared/ModuleIcons';
import {
  getSimpleGroupsPageInfo,
  getPreviousSimpleGroupsPage,
  getNextSimpleGroupsPage,
} from '@/lib/simple-groups-config';

const MODULE_CONFIG: ModuleConfig = {
  name: 'Simple Groups',
  route: '/simple-groups',
  accentColor: 'amber',
  icon: <SimpleGroupsIcon />,
};

interface SimpleGroupsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function SimpleGroupsPageLayout({ slug, children }: SimpleGroupsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MODULE_CONFIG}
      getPageInfo={getSimpleGroupsPageInfo}
      getPreviousPage={getPreviousSimpleGroupsPage}
      getNextPage={getNextSimpleGroupsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
