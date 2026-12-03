/**
 * Configuration for Fourier Analysis module pages
 */

interface FourierPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const FOURIER_PAGES: FourierPageInfo[] = [
  {
    slug: 'waves',
    title: 'Introduction to Waves',
    shortTitle: 'Waves',
    description: 'Sine waves, superposition, and the building blocks of Fourier analysis',
    demoCount: 3,
  },
  {
    slug: 'fourier-series',
    title: 'Fourier Series',
    shortTitle: 'Series',
    description: 'Decompose any periodic function into sines and cosines',
    demoCount: 3,
  },
  {
    slug: 'epicycles',
    title: 'Epicycles & Drawing',
    shortTitle: 'Epicycles',
    description: 'Draw any shape with rotating circles - the magic of complex Fourier series',
    demoCount: 3,
  },
  {
    slug: 'fourier-transform',
    title: 'Fourier Transform',
    shortTitle: 'Transform',
    description: 'Convert between time and frequency domains',
    demoCount: 3,
  },
  {
    slug: 'audio-visualization',
    title: 'Audio Visualization',
    shortTitle: 'Audio',
    description: 'See sound as waves and frequencies with real-time spectrograms',
    demoCount: 3,
  },
  {
    slug: 'filtering',
    title: 'Signal Filtering',
    shortTitle: 'Filtering',
    description: 'Low-pass, high-pass, and convolution - shaping signals',
    demoCount: 2,
  },
  {
    slug: '2d-fourier',
    title: '2D Fourier Transform',
    shortTitle: '2D FFT',
    description: 'Paint on an image spectrum, and rebuild a picture wave by wave',
    demoCount: 2,
  },
  {
    slug: 'heat-equation',
    title: 'Heat Equation',
    shortTitle: 'Heat',
    description: "Fourier's original application - watch heat diffuse",
    demoCount: 1,
  },
  {
    slug: 'applications',
    title: 'Applications Gallery',
    shortTitle: 'Applications',
    description: 'A working JPEG compressor, MRI scanner and Wi-Fi link',
    demoCount: 3,
  },
];

export function getFourierPageInfo(slug: string): FourierPageInfo | undefined {
  return FOURIER_PAGES.find((page) => page.slug === slug);
}

export function getPreviousFourierPage(slug: string): FourierPageInfo | undefined {
  const index = FOURIER_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return FOURIER_PAGES[index - 1];
  }
  return undefined;
}

export function getNextFourierPage(slug: string): FourierPageInfo | undefined {
  const index = FOURIER_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < FOURIER_PAGES.length - 1) {
    return FOURIER_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalFourierDemos(): number {
  return FOURIER_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}

