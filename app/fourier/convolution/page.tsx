import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { SlideAndMultiply } from '@/components/Fourier/Convolution/SlideAndMultiply';
import { BlurAndEcho } from '@/components/Fourier/Convolution/BlurAndEcho';
import { FastMultiplication } from '@/components/Fourier/Convolution/FastMultiplication';

export const metadata: Metadata = {
  title: 'Convolution | Fourier | MathAtlas',
  description:
    'Watch convolution slide, multiply and add, check the convolution theorem numerically on blurs and echoes you can hear, and multiply 2,000-digit integers with the FFT, checked exactly.',
};

const LINK = 'text-module hover:underline';

export default function ConvolutionPage() {
  return (
    <FourierPageLayout slug="convolution">
      <PageHeader title="Convolution" theme="purple">
        <p>
          A camera shake blurs a photo, a cathedral adds echoes to a voice, and multiplying two numbers spreads every digit of one across every digit of the
          other. All three are <strong>convolution</strong>: one function smeared out by another. Computed directly it is slow, a sum for every output point.
          The <strong>convolution theorem</strong> says that in frequency space it is simply multiplication, and with the FFT that makes it fast enough to
          multiply numbers with millions of digits.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Slide, Multiply, Add"
          theme="purple"
          description={
            <p>
              To find (f ∗ g)(t), flip g, slide it so its origin sits at t, multiply it by f point by point, and take the area of the product. Drag t, or press
              Slide, and the lower chart traces the result.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <SlideAndMultiply />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Convolution Theorem: Blur and Echo"
          theme="purple"
          description={
            <p>
              Convolve a signal with a blur, an echo or an edge detector, computed twice: by the sliding sum, and by multiplying the two spectra and transforming
              back. The answers agree to rounding error, and the spectra explain each effect. Switch to the plucked string to hear them.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <BlurAndEcho />
        </ClientOnly>
        <Theorem kind="Theorem" name="the convolution theorem">
          If f and g have Fourier transforms F and G, then the transform of f ∗ g is F·G. For sequences of length N, the DFT of the circular convolution is
          the product of the DFTs.
        </Theorem>
        <Proof>
          <p>
            Write the transform of the convolution as a double integral and swap the order (Fubini’s theorem, valid when f and g are integrable): ∫(∫f(τ)g(t −
            τ)dτ)e<sup>−iωt</sup> dt = ∫f(τ)e<sup>−iωτ</sup>(∫g(t − τ)e<sup>−iω(t−τ)</sup> dt)dτ. The inner integral is G(ω) for every τ, by the substitution s =
            t − τ, and what is left is F(ω)G(ω). The discrete version is the same calculation with sums, and indices taken mod N.
          </p>
        </Proof>
        <DeepDive title="Why circular, and how padding fixes it" accentColor="purple">
          <p>
            The DFT treats a list of N numbers as one period of a repeating signal, so multiplying two DFTs gives <em>circular</em> convolution: whatever slides
            off the end comes back at the start. To get ordinary (linear) convolution of lengths m and n, pad both with zeros to at least m + n − 1 before
            transforming; then nothing wraps round. Every demo on this page does that, which is why the sliding sum and the FFT agree to about 10<sup>−15</sup>.
          </p>
          <p>
            The cost of the direct sum is m·n multiplications; the FFT route is three transforms of length N ≥ m + n − 1, about 3N log<sub>2</sub>N operations.
            For short kernels, like most blurs, the direct sum wins. For long ones, like a cathedral’s echo lasting seconds, the FFT wins by orders of magnitude,
            which is how convolution reverb works in audio software.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Multiplying Huge Numbers"
          theme="purple"
          description={
            <p>
              Read the digits of an integer as the coefficients of a polynomial at x = 10. Multiplying integers is multiplying polynomials, which is convolving
              their digit lists, followed by carrying. Type two numbers, up to 2,000 digits each, and the FFT does the rest; BigInt checks every digit.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <FastMultiplication />
        </ClientOnly>
        <DeepDive title="From Karatsuba to n log n" accentColor="purple">
          <p>
            Schoolbook multiplication of two n-digit numbers takes about n<sup>2</sup> digit products, and Andrey Kolmogorov conjectured that nothing
            could do better, stating it at his Moscow State University seminar in 1960. Within a week Anatoly Karatsuba, a 23-year-old student there, refuted it
            with a trick that needs about n<sup>1.585</sup>; Kolmogorov published it in 1962 under the names of Karatsuba and Yuri Ofman. Arnold Schönhage and Volker Strassen used FFTs in 1971 to reach n log n log log n, running the transform over a ring of integers
            modulo a number of the form 2<sup>k</sup> + 1 so that no rounding is needed. In 2019 David Harvey and Joris van der Hoeven reached n log n
            (“Integer multiplication in time O(n log n)”, published in Annals of Mathematics in 2021), the bound Schönhage and Strassen had conjectured to be
            optimal. Their algorithm only pays off for numbers far larger than any computer holds. Manuscripts from 2026 claim, with Lean proofs not yet refereed, to go
            below n log n; see <ModuleLink href="/fast-multiplication">Fast Multiplication</ModuleLink>.
          </p>
          <p>
            The demo uses an ordinary floating-point FFT and rounds. That is safe while the rounding error stays under one half. Known error bounds for
            floating-point FFT convolution put it at a few times 10<sup>−9</sup> for two 2,000-digit numbers of all nines, the worst case; the furthest output
            from a whole number is shown, and in practice it is around 10<sup>−11</sup>. Every product is also checked against exact BigInt arithmetic. Programs that multiply numbers with billions of digits, such as those
            computing π to record precision, use FFTs or number-theoretic transforms in the same way. See{' '}
            <ModuleLink href="/algorithms/fft">Fast Fourier Transform</ModuleLink> in Algorithms for the number-theoretic transform.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>(f ∗ g)(t) = ∫f(τ)g(t − τ)dτ: flip one function, slide it, multiply and take the area.</li>
          <li>The Fourier transform turns convolution into multiplication: f ∗ g ↔ F·G. Blurs are low-pass filters, echoes are combs, differences are high-pass.</li>
          <li>With zero-padding and the FFT, convolution costs O(N log N) instead of O(N<sup>2</sup>).</li>
          <li>Multiplying integers is convolving their digits and carrying, which is how the fastest multiplication algorithms work.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/filtering" className={LINK}>
            Filtering
          </Link>{' '}
          for designing the kernel to keep the frequencies you want,{' '}
          <Link href="/fourier/the-dft-and-fft" className={LINK}>
            The DFT and the FFT
          </Link>{' '}
          for the transform that makes it fast, and <ModuleLink href="/probability">Probability</ModuleLink>, where the density of a sum of independent random
          variables is the convolution of their densities.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
