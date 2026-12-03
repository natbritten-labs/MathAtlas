'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { QFTIcon } from '@/components/shared/ModuleIcons';
import { getQftPageInfo, getPreviousQftPage, getNextQftPage } from '@/lib/quantum-field-theory-config';

const QFT_CONFIG: ModuleConfig = {
  name: 'Quantum Field Theory',
  route: '/quantum-field-theory',
  accentColor: 'violet',
  icon: <QFTIcon />,
};

interface QFTPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function QFTPageLayout({ slug, children }: QFTPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={QFT_CONFIG}
      getPageInfo={getQftPageInfo}
      getPreviousPage={getPreviousQftPage}
      getNextPage={getNextQftPage}
    >
      {children}
    </ModulePageLayout>
  );
}
