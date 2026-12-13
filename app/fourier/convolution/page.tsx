import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Convolution | Fourier | MathAtlas',
  description: 'Convolution.',
};

// Placeholder while the lesson is rebuilt.
export default function ConvolutionPage() {
  return (
    <FourierPageLayout slug="convolution">
      <PageHeader title="Convolution" theme="purple">
        <p>Convolution.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
