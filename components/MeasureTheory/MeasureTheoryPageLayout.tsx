'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MeasureTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getMeasureTheoryPageInfo,
  getPreviousMeasureTheoryPage,
  getNextMeasureTheoryPage,
} from '@/lib/measure-theory-config';

const MODULE_CONFIG: ModuleConfig = {
  name: 'Measure Theory',
  route: '/measure-theory',
  accentColor: 'rose',
  icon: <MeasureTheoryIcon />,
};

interface MeasureTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function MeasureTheoryPageLayout({ slug, children }: MeasureTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MODULE_CONFIG}
      getPageInfo={getMeasureTheoryPageInfo}
      getPreviousPage={getPreviousMeasureTheoryPage}
      getNextPage={getNextMeasureTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
