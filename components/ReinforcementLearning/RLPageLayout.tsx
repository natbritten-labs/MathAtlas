'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ReinforcementLearningIcon } from '@/components/shared/ModuleIcons';
import { getRLPageInfo, getPreviousRLPage, getNextRLPage } from '@/lib/reinforcement-learning-config';

const RL_CONFIG: ModuleConfig = {
  name: 'Reinforcement Learning',
  route: '/reinforcement-learning',
  accentColor: 'orange',
  icon: <ReinforcementLearningIcon />,
};

interface RLPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RLPageLayout({ slug, children }: RLPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={RL_CONFIG}
      getPageInfo={getRLPageInfo}
      getPreviousPage={getPreviousRLPage}
      getNextPage={getNextRLPage}
    >
      {children}
    </ModulePageLayout>
  );
}
