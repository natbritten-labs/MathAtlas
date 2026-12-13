import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'The Fourier Transform | Fourier | MathAtlas',
  description: 'The Fourier Transform.',
};

// Placeholder while the lesson is rebuilt.
export default function FourierTransformPage() {
  return (
    <FourierPageLayout slug="fourier-transform">
      <PageHeader title="The Fourier Transform" theme="purple">
        <p>The Fourier Transform.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
