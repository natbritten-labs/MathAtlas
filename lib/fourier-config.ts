/**
 * Fourier Module Configuration
 *
 * Fourier analysis: every signal as a sum of waves. Every idea is computed live by the library in
 * lib/fourier/: sine waves and superposition, complex exponentials, Fourier coefficients integrated
 * from waves the reader draws, the Gibbs phenomenon and Fejér means, epicycles, the DFT and the
 * FFT, sampling and aliasing, transform pairs, the uncertainty principle, convolution, filters,
 * spectrograms, images in frequency space, Fourier's heat equation, vibrating strings and drums,
 * and Fourier analysis at work.
 */
import type { LessonInfo } from './lesson-navigation';

export const FOURIER_PAGES: LessonInfo[] = [
  {
    slug: 'waves',
    title: 'Waves',
    shortTitle: 'Waves',
    description:
      'Amplitude, frequency and phase on sliders, superposition and beats, standing waves as two travelling waves, and the tones of real instruments built from their harmonics and played aloud',
    demoCount: 3,
  },
  {
    slug: 'complex-exponentials',
    title: 'Complex Exponentials',
    shortTitle: 'Exponentials',
    description:
      'eⁱᶿ as a rotating arrow, Euler’s formula built term by term from its series, a sine as two counter-rotating phasors, and why Fourier analysis lives in the complex plane',
    demoCount: 3,
  },
  {
    slug: 'fourier-series',
    title: 'Fourier Series',
    shortTitle: 'Series',
    description:
      'Draw a periodic wave and watch its coefficients integrated live, rebuild it term by term beside its spectrum, and see how smoothness sets how fast the coefficients decay',
    demoCount: 3,
  },
  {
    slug: 'convergence-and-gibbs',
    title: 'Convergence and the Gibbs Phenomenon',
    shortTitle: 'Gibbs',
    description:
      'The 9% overshoot that never shrinks, computed to its exact limit, Dirichlet and Fejér kernels, Cesàro means that remove the ringing, and Parseval’s identity giving π²/6',
    demoCount: 3,
  },
  {
    slug: 'epicycles',
    title: 'Epicycles',
    shortTitle: 'Epicycles',
    description:
      'Draw any closed curve and rebuild it with rotating circles from its discrete Fourier transform, sorted by size, with the error measured as circles are added',
    demoCount: 3,
  },
  {
    slug: 'the-dft-and-fft',
    title: 'The DFT and the FFT',
    shortTitle: 'DFT and FFT',
    description:
      'The discrete Fourier transform as a matrix of roots of unity, the Cooley–Tukey butterfly run step by step, and a timing race between the naive transform and the FFT on your own machine',
    demoCount: 3,
  },
  {
    slug: 'sampling-and-aliasing',
    title: 'Sampling and Aliasing',
    shortTitle: 'Sampling',
    description:
      'Sample a wave below the Nyquist rate and watch it fold to a false frequency, the wagon-wheel effect, and perfect reconstruction by sinc interpolation',
    demoCount: 3,
  },
  {
    slug: 'fourier-transform',
    title: 'The Fourier Transform',
    shortTitle: 'Transform',
    description:
      'From series to transform as the period grows, transform pairs computed numerically against their closed forms, and the shift, modulation and scaling rules',
    demoCount: 3,
  },
  {
    slug: 'uncertainty-principle',
    title: 'The Uncertainty Principle',
    shortTitle: 'Uncertainty',
    description:
      'Squeeze a pulse and its spectrum spreads, Gaussians at the minimum width product, and windows and spectrograms trading time against frequency',
    demoCount: 3,
  },
  {
    slug: 'convolution',
    title: 'Convolution',
    shortTitle: 'Convolution',
    description:
      'Slide, multiply and add, shown live, the convolution theorem checked numerically, blurs and echoes, and big integers multiplied with the FFT',
    demoCount: 3,
  },
  {
    slug: 'filtering',
    title: 'Filtering',
    shortTitle: 'Filtering',
    description:
      'Low-, high- and band-pass filters on synthesised signals, the ringing of an ideal filter against smooth windows, denoising and an equaliser you can hear',
    demoCount: 3,
  },
  {
    slug: 'audio-visualization',
    title: 'Seeing Sound',
    shortTitle: 'Sound',
    description:
      'A live spectrogram from your microphone or from synthesised sounds, chords as sums of peaks, vowel formants and pitch detection',
    demoCount: 3,
  },
  {
    slug: '2d-fourier',
    title: 'Fourier in Two Dimensions',
    shortTitle: '2D Fourier',
    description:
      'Images as sums of plane waves, magnitude and phase swapped between two images, masks drawn in frequency space, and JPEG’s 8 × 8 cosine transform with the bytes it saves',
    demoCount: 3,
  },
  {
    slug: 'heat-equation',
    title: 'The Heat Equation',
    shortTitle: 'Heat',
    description:
      'Fourier’s own problem: draw a temperature on a rod and watch each mode decay at its own rate, checked against a finite-difference solver, on a rod and on a ring',
    demoCount: 3,
  },
  {
    slug: 'vibrating-strings-and-drums',
    title: 'Vibrating Strings and Drums',
    shortTitle: 'Strings and Drums',
    description:
      'The wave equation, a plucked string’s modes and their sound, a circular drum’s Bessel modes, Chladni patterns on a square plate, and whether you can hear the shape of a drum',
    demoCount: 3,
  },
  {
    slug: 'applications',
    title: 'Fourier at Work',
    shortTitle: 'Applications',
    description:
      'MRI from undersampled k-space, CT, crystallography, Wi-Fi’s subcarriers, audio fingerprinting and tides predicted from their harmonic constituents',
    demoCount: 3,
  },
];
