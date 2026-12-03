'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { HodgeIcon } from '@/components/shared/ModuleIcons';
import { getHodgePageInfo, getPreviousHodgePage, getNextHodgePage } from '@/lib/hodge-conjecture-config';

const HODGE_CONFIG: ModuleConfig = {
  name: 'Hodge Conjecture',
  route: '/hodge-conjecture',
  accentColor: 'cyan',
  icon: <HodgeIcon />,
};

interface HodgePageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function HodgePageLayout({ slug, children }: HodgePageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={HODGE_CONFIG}
      getPageInfo={getHodgePageInfo}
      getPreviousPage={getPreviousHodgePage}
      getNextPage={getNextHodgePage}
    >
      {/* Readouts here carry several digits: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal">{children}</div>
    </ModulePageLayout>
  );
}
