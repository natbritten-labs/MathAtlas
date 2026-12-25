'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ProofAssistantsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { PROOF_ASSISTANTS_PAGES } from '@/lib/proof-assistants-config';

const CONFIG: ModuleConfig = {
  name: 'Proof Assistants',
  route: '/proof-assistants',
  accentColor: 'violet',
  icon: <ProofAssistantsIcon />,
};

const navigation = lessonNavigation(PROOF_ASSISTANTS_PAGES);

export function ProofAssistantsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
