import type { Metadata } from 'next';
import { FourierRoom } from '@/components/Fourier/Room/FourierRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FourierIcon } from '@/components/shared/ModuleIcons';
import { FOURIER_PAGES } from '@/lib/fourier-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('fourier'),
  description:
    'Build a wave from sine curves, inspect the frequencies in a sound and filter a signal. Explore Fourier series, transforms and the FFT.',
  keywords: [
    'Fourier analysis',
    'Fourier series',
    'Fourier transform',
    'sine wave',
    'superposition',
    'beats',
    'standing wave',
    'complex exponential',
    'Euler’s formula',
    'Gibbs phenomenon',
    'Fejér kernel',
    'Parseval’s identity',
    'Basel problem',
    'epicycles',
    'discrete Fourier transform',
    'fast Fourier transform',
    'Cooley–Tukey',
    'Nyquist–Shannon sampling theorem',
    'aliasing',
    'sinc interpolation',
    'uncertainty principle',
    'spectrogram',
    'convolution theorem',
    'filter',
    'formants',
    'pitch detection',
    '2D Fourier transform',
    'JPEG',
    'discrete cosine transform',
    'heat equation',
    'wave equation',
    'Bessel functions',
    'Chladni patterns',
    'hearing the shape of a drum',
    'MRI k-space',
    'OFDM',
    'tide prediction',
  ],
  ...moduleShareMetadata('fourier'),
};

export default function FourierOverview() {
  return (
    <ModuleOverviewLayout name="Fourier" route="/fourier" accentColor="purple" icon={<FourierIcon size={64} />} pages={FOURIER_PAGES} room={<FourierRoom />}>
      <p className="text-lg text-foreground/80">
        In 1807 Joseph Fourier told the Institut de France in Paris that any function on an interval, even one with corners and jumps, could be written as a sum of sines
        and cosines. The claim was resisted, took a century to make precise, and became one of the most used ideas in science: sound, images, radio, medical
        scanners and the heat flowing through a rod all come apart into waves. Here every idea is computed live, across{' '}
        <strong>{demoCount(getModule('fourier'))} interactive demonstrations</strong>: waves added and heard, complex exponentials spinning, Fourier
        coefficients integrated from waves you draw, the Gibbs overshoot and the means that remove it, drawings rebuilt from circles, the fast Fourier
        transform run step by step and timed on your machine, aliasing and sampling, transform pairs checked against their closed forms, the uncertainty
        principle, convolution and filters, spectrograms of your own voice, images taken apart into plane waves, Fourier’s heat equation, the modes of strings
        and drums, and Fourier analysis at work in MRI, Wi-Fi and tide prediction.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/geometry">Geometry</ModuleLink> for sine waves and the unit circle,{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for complex exponentials and contour integrals,{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits and uniform convergence,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for Lebesgue integration and L² spaces,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for orthogonal bases and change of basis,{' '}
        <ModuleLink href="/functional-analysis">Functional Analysis</ModuleLink> for functions as points and operators as machines,{' '}
        <ModuleLink href="/integral-calculus">Integral Calculus</ModuleLink> for the integrals behind every coefficient,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for impulse responses and the Laplace transform,{' '}
        <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for heat, waves and drums of any shape,{' '}
        <ModuleLink href="/algorithms">Algorithms</ModuleLink> for the FFT as divide and conquer,{' '}
        <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for oscillators and normal modes,{' '}
        <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for position and momentum as a Fourier pair,{' '}
        <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for light as waves,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for strings, sound and diffraction,{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for heat and diffusion,{' '}
        <ModuleLink href="/statistics">Statistics</ModuleLink> for characteristic functions and the central limit theorem,{' '}
        <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink> for primes rebuilt from waves, and{' '}
        <ModuleLink href="/kakeya-conjecture">Kakeya Conjecture</ModuleLink> for Fourier analysis at the research frontier.
      </p>
    </ModuleOverviewLayout>
  );
}
