'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { TopologyIcon } from '@/components/shared/ModuleIcons';
import {
  getTopologyPageInfo,
  getPreviousTopologyPage,
  getNextTopologyPage,
} from '@/lib/topology-config';

const TOPOLOGY_CONFIG: ModuleConfig = {
  name: 'Topology',
  route: '/topology',
  accentColor: 'purple',
  icon: <TopologyIcon />,
};

interface TopologyPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Topology & Knot Theory learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function TopologyPageLayout({ slug, children }: TopologyPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={TOPOLOGY_CONFIG}
      getPageInfo={getTopologyPageInfo}
      getPreviousPage={getPreviousTopologyPage}
      getNextPage={getNextTopologyPage}
    >
      {children}
    </ModulePageLayout>
  );
}
