'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { TopologyIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { TOPOLOGY_PAGES } from '@/lib/topology-config';

const CONFIG: ModuleConfig = {
  name: 'Topology',
  route: '/topology',
  accentColor: 'purple',
  icon: <TopologyIcon />,
};

const navigation = lessonNavigation(TOPOLOGY_PAGES);

export function TopologyPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Words and set lists can be long: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:[overflow-wrap:anywhere]">{children}</div>
    </ModulePageLayout>
  );
}
