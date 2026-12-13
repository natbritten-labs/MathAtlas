import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Fourier Series | Fourier | MathAtlas',
  description: 'Fourier Series.',
};

// Placeholder while the lesson is rebuilt.
export default function FourierSeriesPage() {
  return (
    <FourierPageLayout slug="fourier-series">
      <PageHeader title="Fourier Series" theme="purple">
        <p>Fourier Series.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
