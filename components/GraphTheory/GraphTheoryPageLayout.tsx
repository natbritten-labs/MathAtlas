'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { GraphTheoryIcon } from '@/components/shared/ModuleIcons';
import { GRAPH_THEORY_PAGES } from '@/lib/graph-theory-config';
import { lessonNavigation } from '@/lib/lesson-navigation';

const CONFIG: ModuleConfig = {
  name: 'Graph Theory',
  route: '/graph-theory',
  accentColor: 'teal',
  icon: <GraphTheoryIcon />,
};

const navigation = lessonNavigation(GRAPH_THEORY_PAGES);

export function GraphTheoryPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
