'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { QuantumMechanicsIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { QUANTUM_MECHANICS_PAGES } from '@/lib/quantum-mechanics-config';

const CONFIG: ModuleConfig = {
  name: 'Quantum Mechanics',
  route: '/quantum-mechanics',
  accentColor: 'emerald',
  icon: <QuantumMechanicsIcon />,
};

const navigation = lessonNavigation(QUANTUM_MECHANICS_PAGES);

export function QuantumMechanicsPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">{children}</div>
    </ModulePageLayout>
  );
}
