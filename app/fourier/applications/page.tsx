import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Fourier at Work | Fourier | MathAtlas',
  description: 'Fourier at Work.',
};

// Placeholder while the lesson is rebuilt.
export default function ApplicationsPage() {
  return (
    <FourierPageLayout slug="applications">
      <PageHeader title="Fourier at Work" theme="purple">
        <p>Fourier at Work.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
