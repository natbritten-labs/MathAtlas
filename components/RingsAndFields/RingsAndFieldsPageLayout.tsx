'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RingsAndFieldsIcon } from '@/components/shared/ModuleIcons';
import {
  getRingsAndFieldsPageInfo,
  getPreviousRingsAndFieldsPage,
  getNextRingsAndFieldsPage,
} from '@/lib/rings-and-fields-config';

const RINGS_AND_FIELDS_CONFIG: ModuleConfig = {
  name: 'Rings & Fields',
  route: '/rings-and-fields',
  accentColor: 'emerald',
  icon: <RingsAndFieldsIcon />,
};

interface RingsAndFieldsPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RingsAndFieldsPageLayout({
  slug,
  children,
}: RingsAndFieldsPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={RINGS_AND_FIELDS_CONFIG}
      getPageInfo={getRingsAndFieldsPageInfo}
      getPreviousPage={getPreviousRingsAndFieldsPage}
      getNextPage={getNextRingsAndFieldsPage}
    >
      {children}
    </ModulePageLayout>
  );
}
