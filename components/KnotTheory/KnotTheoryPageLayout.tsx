'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { KnotTheoryIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { KNOT_THEORY_PAGES } from '@/lib/knot-theory-config';

const CONFIG: ModuleConfig = {
  name: 'Knot Theory',
  route: '/knot-theory',
  accentColor: 'cyan',
  icon: <KnotTheoryIcon />,
};

const navigation = lessonNavigation(KNOT_THEORY_PAGES);

export function KnotTheoryPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Polynomials and codes are long: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:[overflow-wrap:anywhere]">{children}</div>
    </ModulePageLayout>
  );
}
