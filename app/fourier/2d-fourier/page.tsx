import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'Fourier in Two Dimensions | Fourier | MathAtlas',
  description: 'Fourier in Two Dimensions.',
};

// Placeholder while the lesson is rebuilt.
export default function TwodFourierPage() {
  return (
    <FourierPageLayout slug="2d-fourier">
      <PageHeader title="Fourier in Two Dimensions" theme="purple">
        <p>Fourier in Two Dimensions.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
