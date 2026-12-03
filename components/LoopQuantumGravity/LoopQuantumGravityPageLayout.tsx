'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { LoopQuantumGravityIcon } from '@/components/shared/ModuleIcons';
import {
  getLoopQuantumGravityPageInfo,
  getPreviousLoopQuantumGravityPage,
  getNextLoopQuantumGravityPage,
} from '@/lib/loop-quantum-gravity-config';

const LOOP_QUANTUM_GRAVITY_CONFIG: ModuleConfig = {
  name: 'Loop Quantum Gravity',
  route: '/loop-quantum-gravity',
  accentColor: 'emerald',
  icon: <LoopQuantumGravityIcon />,
};

interface LoopQuantumGravityPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function LoopQuantumGravityPageLayout({
  slug,
  children,
}: LoopQuantumGravityPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={LOOP_QUANTUM_GRAVITY_CONFIG}
      getPageInfo={getLoopQuantumGravityPageInfo}
      getPreviousPage={getPreviousLoopQuantumGravityPage}
      getNextPage={getNextLoopQuantumGravityPage}
    >
      {children}
    </ModulePageLayout>
  );
}
