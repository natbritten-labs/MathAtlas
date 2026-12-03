'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { RepresentationTheoryIcon } from '@/components/shared/ModuleIcons';
import {
  getRepresentationTheoryPageInfo,
  getPreviousRepresentationTheoryPage,
  getNextRepresentationTheoryPage,
} from '@/lib/representation-theory-config';

const REPRESENTATION_THEORY_CONFIG: ModuleConfig = {
  name: 'Representation Theory',
  route: '/representation-theory',
  accentColor: 'rose',
  icon: <RepresentationTheoryIcon />,
};

interface RepresentationTheoryPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function RepresentationTheoryPageLayout({
  slug,
  children,
}: RepresentationTheoryPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={REPRESENTATION_THEORY_CONFIG}
      getPageInfo={getRepresentationTheoryPageInfo}
      getPreviousPage={getPreviousRepresentationTheoryPage}
      getNextPage={getNextRepresentationTheoryPage}
    >
      {children}
    </ModulePageLayout>
  );
}
