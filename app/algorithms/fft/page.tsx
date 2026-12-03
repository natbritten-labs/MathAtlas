import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { RootsOfUnityVisualizer } from '@/components/Algorithms/RootsOfUnityVisualizer';
import { PolynomialMultiplicationCompare } from '@/components/Algorithms/PolynomialMultiplicationCompare';
import { FFTButterflyStepper } from '@/components/Algorithms/FFTButterflyStepper';
import { ConvolutionVisualizer } from '@/components/Algorithms/ConvolutionVisualizer';
import { NumberTheoreticTransform } from '@/components/Algorithms/NumberTheoreticTransform';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Fast Fourier Transform | Algorithms',
  description:
    'Master the FFT algorithm: how roots of unity enable O(n log n) polynomial multiplication and signal processing.',
};

export default function FFTPage() {
  return (
    <AlgorithmsPageLayout slug="fft">
      {/* Introduction */}
      <PageHeader title="O(n log n) Polynomial Multiplication" theme="fuchsia">
        <p>
          The <strong>Fast Fourier Transform</strong> multiplies polynomials and filters signals in
          O(n log n) instead of O(n²). Its trick is to evaluate at the <strong>roots of unity</strong>,
          which lets every step split the problem in half.
        </p>
      </PageHeader>

      {/* Demo 1: Roots of Unity */}
      <section className="space-y-4">
        <SectionHeader
          title="Roots of Unity"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Choose n and a power k, and click a root to select it. Then switch between the
              cancellation, halving, and summation lemmas &mdash; the three facts FFT is built on.
            </p>
          }
        />
        <RootsOfUnityVisualizer />
        <DeepDive title="Roots of Unity" accentColor="indigo">
          <p>
            The <strong>Fast Fourier Transform</strong> is one of the most important algorithms
            ever discovered. It transforms signals between time and frequency domains in
            O(n log n) instead of O(n²), revolutionizing signal processing, image compression,
            and polynomial arithmetic.
          </p>
          <p>
            The key insight: evaluating a polynomial at the <strong>nth roots of unity</strong>{' '}
            has special structure. Because ω<sup>k+n/2</sup> = -ω<sup>k</sup>, we can split
            the problem in half at each step — the classic divide-and-conquer pattern.
          </p>
          <p>
            The nth roots of unity are complex numbers ω where ω<sup>n</sup> = 1. They sit
            evenly spaced on the unit circle and satisfy remarkable properties:
            the <strong>cancellation</strong>, <strong>halving</strong>, and{' '}
            <strong>summation</strong> lemmas that make FFT possible.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Polynomial Multiplication */}
      <section className="space-y-4">
        <SectionHeader
          title="Coefficient vs Point-Value"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Enter two polynomials and switch between the coefficient and point-value views.
              Compare how much work multiplication takes in each form.
            </p>
          }
        />
        <PolynomialMultiplicationCompare />
        <DeepDive title="Coefficient vs Point-Value" accentColor="indigo">
          <p>
            A polynomial can be represented as <strong>coefficients</strong> [a₀, a₁, ...]
            or as <strong>point-values</strong> [(x₀, y₀), (x₁, y₁), ...]. Multiplication
            is O(n²) in coefficient form but O(n) in point-value form. FFT converts
            between them in O(n log n)!
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Butterfly Diagram */}
      <section className="space-y-4">
        <SectionHeader
          title="The Butterfly Diagram"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Enter an input sequence and step through the stages. At each stage, pairs of values
              combine using twiddle factors, the powers of ω.
            </p>
          }
        />
        <FFTButterflyStepper />
        <DeepDive title="The Butterfly Diagram" accentColor="indigo">
          <p>
            The Cooley-Tukey FFT algorithm uses <strong>butterfly operations</strong> that
            combine pairs of values using twiddle factors (powers of ω). Step through
            the iterative FFT and watch how data flows through log₂(n) stages.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Convolution */}
      <section className="space-y-4">
        <SectionHeader
          title="Convolution via FFT"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Choose a signal and a kernel to see them convolved, or switch to polynomial mode and
              step through the FFT route: transform, multiply pointwise, transform back.
            </p>
          }
        />
        <ConvolutionVisualizer />
        <DeepDive title="Convolution via FFT" accentColor="indigo">
          <p>
            <strong>Convolution in time = multiplication in frequency.</strong> Instead of
            O(n²) direct convolution, we FFT both signals, multiply pointwise, then
            inverse FFT — all in O(n log n). This powers audio processing, image filters,
            and neural network layers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: NTT */}
      <section className="space-y-4">
        <SectionHeader
          title="Number Theoretic Transform"
          theme="fuchsia"
          description={
            <p className="mb-0">
              Pick a prime modulus and enter two integer polynomials. The same algorithm runs mod
              the prime, so the product comes out exact.
            </p>
          }
        />
        <NumberTheoreticTransform />
        <DeepDive title="Number Theoretic Transform" accentColor="indigo">
          <p>
            The <strong>NTT</strong> is FFT over finite fields — using roots of unity
            mod a prime instead of complex numbers. No floating-point errors! NTT powers
            big integer multiplication, cryptography (lattice-based schemes), and
            competitive programming.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Roots of unity</strong>: ω<sup>n</sup> = 1; squares of n roots = n/2 roots (halving lemma)</li>
          <li><strong>Butterfly operations</strong>: Combine pairs with twiddle factors</li>
          <li><strong>Convolution theorem</strong>: Multiply in frequency domain</li>
          <li><strong>NTT</strong>: Exact arithmetic over finite fields</li>
        </ul>
      </SummaryCard>
    </AlgorithmsPageLayout>
  );
}
