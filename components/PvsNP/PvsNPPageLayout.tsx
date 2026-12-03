'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { PvsNPIcon } from '@/components/shared/ModuleIcons';
import { getPnpPageInfo, getPreviousPnpPage, getNextPnpPage } from '@/lib/p-versus-np-config';

const PNP_CONFIG: ModuleConfig = {
  name: 'P versus NP',
  route: '/p-versus-np',
  accentColor: 'indigo',
  icon: <PvsNPIcon />,
};

interface PvsNPPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function PvsNPPageLayout({ slug, children }: PvsNPPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={PNP_CONFIG}
      getPageInfo={getPnpPageInfo}
      getPreviousPage={getPreviousPnpPage}
      getNextPage={getNextPnpPage}
    >
      {children}
    </ModulePageLayout>
  );
}
