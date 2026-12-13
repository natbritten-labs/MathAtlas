import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Sampling and Aliasing | Fourier | MathAtlas',
  description: 'Sampling and Aliasing.',
};

// Placeholder while the lesson is rebuilt.
export default function SamplingAndAliasingPage() {
  return (
    <FourierPageLayout slug="sampling-and-aliasing">
      <PageHeader title="Sampling and Aliasing" theme="purple">
        <p>Sampling and Aliasing.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
