'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { BsdIcon } from '@/components/shared/ModuleIcons';
import { getBsdPageInfo, getPreviousBsdPage, getNextBsdPage } from '@/lib/birch-swinnerton-dyer-config';

const BSD_CONFIG: ModuleConfig = {
  name: 'Birch and Swinnerton-Dyer',
  route: '/birch-swinnerton-dyer',
  accentColor: 'amber',
  icon: <BsdIcon />,
};

interface BsdPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function BsdPageLayout({ slug, children }: BsdPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={BSD_CONFIG}
      getPageInfo={getBsdPageInfo}
      getPreviousPage={getPreviousBsdPage}
      getNextPage={getNextBsdPage}
    >
      {/* Readouts here carry long fractions: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal">{children}</div>
    </ModulePageLayout>
  );
}
