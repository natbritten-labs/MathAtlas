'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { CryptographyIcon } from '@/components/shared/ModuleIcons';
import { getCryptographyPageInfo, getPreviousCryptographyPage, getNextCryptographyPage } from '@/lib/cryptography-config';

const CRYPTOGRAPHY_CONFIG: ModuleConfig = {
  name: 'Cryptography',
  route: '/cryptography',
  accentColor: 'emerald',
  icon: <CryptographyIcon />,
};

interface CryptographyPageLayoutProps {
  slug: string;
  children: React.ReactNode;
}

export function CryptographyPageLayout({ slug, children }: CryptographyPageLayoutProps) {
  return (
    <ModulePageLayout
      slug={slug}
      moduleConfig={CRYPTOGRAPHY_CONFIG}
      getPageInfo={getCryptographyPageInfo}
      getPreviousPage={getPreviousCryptographyPage}
      getNextPage={getNextCryptographyPage}
    >
      {/* Readouts here carry long hex strings and big numbers: on a narrow screen wrap them rather than cut them off. */}
      <div className="space-y-12 [&_.truncate.font-mono]:whitespace-normal [&_.truncate.font-mono]:break-all">{children}</div>
    </ModulePageLayout>
  );
}
