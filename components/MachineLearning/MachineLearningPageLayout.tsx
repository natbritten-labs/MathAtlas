'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { MachineLearningIcon } from '@/components/shared/ModuleIcons';
import {
  getMachineLearningPageInfo,
  getPreviousMachineLearningPage,
  getNextMachineLearningPage,
} from '@/lib/machine-learning-config';

const MACHINE_LEARNING_CONFIG: ModuleConfig = {
  name: 'Machine Learning',
  route: '/machine-learning',
  accentColor: 'emerald',
  icon: <MachineLearningIcon />,
};

interface MachineLearningPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function MachineLearningPageLayout({
  slug,
  children,
}: MachineLearningPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={MACHINE_LEARNING_CONFIG}
      getPageInfo={getMachineLearningPageInfo}
      getPreviousPage={getPreviousMachineLearningPage}
      getNextPage={getNextMachineLearningPage}
    >
      {children}
    </ModulePageLayout>
  );
}
