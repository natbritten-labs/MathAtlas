'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ProofTechniquesIcon } from '@/components/shared/ModuleIcons';
import {
  getProofTechniquesPageInfo,
  getPreviousProofTechniquesPage,
  getNextProofTechniquesPage,
} from '@/lib/proof-techniques-config';

const PROOF_TECHNIQUES_CONFIG: ModuleConfig = {
  name: 'Proof Techniques',
  route: '/proof-techniques',
  accentColor: 'teal',
  icon: <ProofTechniquesIcon />,
};

interface ProofTechniquesPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

/**
 * Layout wrapper for Proof Techniques learning pages
 * Provides consistent structure, navigation, and progress tracking
 */
export function ProofTechniquesPageLayout({ slug, children }: ProofTechniquesPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={PROOF_TECHNIQUES_CONFIG}
      getPageInfo={getProofTechniquesPageInfo}
      getPreviousPage={getPreviousProofTechniquesPage}
      getNextPage={getNextProofTechniquesPage}
    >
      {children}
    </ModulePageLayout>
  );
}
