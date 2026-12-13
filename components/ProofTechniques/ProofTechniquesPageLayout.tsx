'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ProofTechniquesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { PROOF_TECHNIQUES_PAGES } from '@/lib/proof-techniques-config';

const CONFIG: ModuleConfig = {
  name: 'Proof Techniques',
  route: '/proof-techniques',
  accentColor: 'teal',
  icon: <ProofTechniquesIcon />,
};

const navigation = lessonNavigation(PROOF_TECHNIQUES_PAGES);

export function ProofTechniquesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      {/* Formulas and long numbers can be wide: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:[overflow-wrap:anywhere]">{children}</div>
    </ModulePageLayout>
  );
}
