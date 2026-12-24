'use client';

import React from 'react';
import { ModulePageLayout, ModuleConfig } from '@/components/shared/ModulePageLayout';
import { ErrorCorrectingCodesIcon } from '@/components/shared/ModuleIcons';
import { lessonNavigation } from '@/lib/lesson-navigation';
import { ERROR_CORRECTING_CODES_PAGES } from '@/lib/error-correcting-codes-config';

const CONFIG: ModuleConfig = {
  name: 'Error-Correcting Codes',
  route: '/error-correcting-codes',
  accentColor: 'blue',
  icon: <ErrorCorrectingCodesIcon />,
};

/** Lessons that mention QR codes carry the acknowledgement DENSO WAVE asks for. */
const NAMES_QR = new Set(['messages-that-heal', 'clock-arithmetic-for-bytes', 'reed-solomon', 'inside-a-qr-code', 'discs-and-bursts']);

const navigation = lessonNavigation(ERROR_CORRECTING_CODES_PAGES);

export function CodesPageLayout({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ModulePageLayout slug={slug} moduleConfig={CONFIG} {...navigation}>
      <div className="space-y-12">
        {children}
        {NAMES_QR.has(slug) && <QrNotice />}
      </div>
    </ModulePageLayout>
  );
}

function QrNotice() {
  return <p className="text-xs text-muted-foreground">QR Code is a registered trademark of DENSO WAVE INCORPORATED in Japan and in other countries.</p>;
}
