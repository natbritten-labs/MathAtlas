'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { QuantumIcon } from '@/components/shared/ModuleIcons';
import {
  getQuantumPageInfo,
  getPreviousQuantumPage,
  getNextQuantumPage,
} from '@/lib/quantum-config';

const QUANTUM_CONFIG: ModuleConfig = {
  name: 'Quantum Computing',
  route: '/quantum',
  accentColor: 'cyan',
  icon: <QuantumIcon />,
};

interface QuantumPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Quantum Computing learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function QuantumPageLayout({
  slug,
  children,
}: QuantumPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={QUANTUM_CONFIG}
      getPageInfo={getQuantumPageInfo}
      getPreviousPage={getPreviousQuantumPage}
      getNextPage={getNextQuantumPage}
    >
      {children}
    </ModulePageLayout>
  );
}
