import { lazy, type ComponentType } from 'react';
import type { EmbedId } from '@/lib/share/embeds';

// Load only the selected visualization. Never derive import paths from external input.
export const models = {
  'winding-number-and-zeros': lazy(async () => ({
    default: (await import('@/components/Riemann/Counting/WindingNumber')).WindingNumber,
  })),
  'sampling-distributions': lazy(async () => ({
    default: (await import('@/components/Statistics/Sampling/SamplingDistribution')).SamplingDistribution,
  })),
  'polynomial-winding': lazy(async () => ({
    default: (await import('@/components/Topology/WindingNumbers/PolynomialWinding')).PolynomialWinding,
  })),
  'binomial-and-poisson-distributions': lazy(async () => ({
    default: (await import('@/components/Probability/Distributions/BinomialPoissonDemo')).BinomialPoissonDemo,
  })),
  'count-the-windings': lazy(async () => ({
    default: (await import('@/components/Poincare/FundamentalGroup/CountTheWindings')).CountTheWindings,
  })),
  'heat-equation-simulation': lazy(async () => ({
    default: (await import('@/components/Fourier/Heat/GridVsFourier')).GridVsFourier,
  })),
  'complex-exponentials': lazy(async () => ({
    default: (await import('@/components/Fourier/ComplexExponentials/WindingMachine')).WindingMachine,
  })),
  'renormalization-group': lazy(async () => ({
    default: (await import('@/components/QFT/RG/ZoomingOut')).ZoomingOut,
  })),
  'running-couplings': lazy(async () => ({
    default: (await import('@/components/QFT/RG/RunningCouplings')).RunningCouplings,
  })),
  'fourier-projection': lazy(async () => ({
    default: (await import('@/components/LinearAlgebra/Beyond/FourierProjection')).FourierProjection,
  })),
  'pendulum-phase-portrait': lazy(async () => ({
    default: (await import('@/components/WavesAndOptics/Oscillations/PendulumPortraitDemo')).PendulumPortraitDemo,
  })),
  'coupled-pendulums': lazy(async () => ({
    default: (await import('@/components/WavesAndOptics/Coupled/TwoPendulumsDemo')).TwoPendulumsDemo,
  })),
  'pythagorean-identities': lazy(async () => ({
    default: (await import('@/components/Geometry/Identities/PythagorasInDisguise')).PythagorasInDisguise,
  })),
  'polar-integration': lazy(async () => ({
    default: (await import('@/components/Calculus/Vector/MultipleIntegrals/PolarIntegration')).PolarIntegration,
  })),
  'directional-derivative': lazy(async () => ({
    default: (await import('@/components/Calculus/Vector/Partials/DirectionalDerivative')).DirectionalDerivative,
  })),
  'riemann-sums': lazy(async () => ({
    default: (await import('@/components/Calculus/Integral/Fundamental/RiemannSums')).RiemannSums,
  })),
  'integration-by-parts': lazy(async () => ({
    default: (await import('@/components/Calculus/Integral/Techniques/IntegrationByParts')).IntegrationByParts,
  })),
  'hasse-diagrams': lazy(async () => ({
    default: (await import('@/components/SetTheory/Orders/DrawTheHasse')).DrawTheHasse,
  })),
  'collatz-fractal': lazy(async () => ({
    default: (await import('@/components/CollatzConjecture/BeyondTheIntegers/CollatzFractal')).CollatzFractal,
  })),
} satisfies Record<EmbedId, ComponentType>;
