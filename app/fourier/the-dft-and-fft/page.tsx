import React from 'react';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';

export const metadata: Metadata = {
  title: 'The DFT and the FFT | Fourier | MathAtlas',
  description: 'The DFT and the FFT.',
};

// Placeholder while the lesson is rebuilt.
export default function TheDftAndFftPage() {
  return (
    <FourierPageLayout slug="the-dft-and-fft">
      <PageHeader title="The DFT and the FFT" theme="purple">
        <p>The DFT and the FFT.</p>
      </PageHeader>
    </FourierPageLayout>
  );
}
