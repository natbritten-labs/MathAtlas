import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CoefficientIntegral } from '@/components/Fourier/FourierSeries/CoefficientIntegral';
import { PartialSums } from '@/components/Fourier/FourierSeries/PartialSums';
import { SmoothnessDecay } from '@/components/Fourier/FourierSeries/SmoothnessDecay';

export const metadata: Metadata = {
  title: 'Fourier Series | Fourier | MathAtlas',
  description:
    'Draw a periodic wave and watch its Fourier coefficients integrated live, rebuild it harmonic by harmonic beside its spectrum, and see how a jump, a corner or a smooth curve sets how fast the coefficients shrink.',
};

const LINK = 'text-module hover:underline';

export default function FourierSeriesPage() {
  return (
    <FourierPageLayout slug="fourier-series">
      <PageHeader title="Fourier Series" theme="purple">
        <p>
          In 1807 Joseph Fourier told the Institut de France that any function on an interval, even one with corners and jumps, could be written as a sum of
          sines and cosines. The examiners, Lagrange among them, did not believe it. Fourier was more right than wrong, and the series that bear his name became
          one of the central tools of mathematics and physics. A repeating wave of period 2π is rebuilt from waves at whole-number frequencies,
        </p>
        <Formula>
          f(x) ~ a<sub>0</sub>/2 + Σ<sub>n ≥ 1</sub> (a<sub>n</sub> cos nx + b<sub>n</sub> sin nx),
        </Formula>
        <p>and every coefficient is found by an integral. Draw a wave in any of the demos below and it is analysed exactly as you drew it.</p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Each Coefficient Is an Integral"
          theme="purple"
          description={
            <p>
              Multiply the wave by cos nx or sin nx and measure the area under the product, sky blue counting up and rose counting down. Where the wave and the
              basis wave rise and fall together the area piles up; where they are unrelated it cancels. Sweep the integral and compare the result with the
              formula, or draw your own wave on the top panel.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <CoefficientIntegral />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="orthogonality"
          statement={
            <>
              For whole numbers m, n ≥ 1, ∫<sub>−π</sub>
              <sup>π</sup> cos mx cos nx dx and ∫<sub>−π</sub>
              <sup>π</sup> sin mx sin nx dx are 0 when m ≠ n and π when m = n, and ∫<sub>−π</sub>
              <sup>π</sup> sin mx cos nx dx = 0 always. So if f is a finite sum of sines and cosines, a<sub>n</sub> = (1/π)∫ f(x) cos nx dx and b
              <sub>n</sub> = (1/π)∫ f(x) sin nx dx.
            </>
          }
        >
          <p>
            By the product formulas, cos mx cos nx = ½[cos(m − n)x + cos(m + n)x]. Over a whole period the integral of cos kx is 0 unless k = 0, when it is
            2π. With m ≠ n both terms integrate to 0; with m = n the first is cos 0 = 1 and gives π. The sine cases are the same with a minus sign, and sin mx
            cos nx is an odd function, whose integral over [−π, π] is 0.
          </p>
          <p>
            Now multiply f = a<sub>0</sub>/2 + Σ(a<sub>k</sub> cos kx + b<sub>k</sub> sin kx) by cos nx and integrate term by term. Every term vanishes except
            a<sub>n</sub> cos² nx, which gives πa<sub>n</sub>. Dividing by π gives the formula; the same with sin nx gives b<sub>n</sub>.
          </p>
        </TheoremProof>
        <p className="text-sm text-muted-foreground">
          This is the same idea as finding a vector’s coordinates in a perpendicular basis by dot products, with an integral as the dot product. See{' '}
          <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink> and <ModuleLink href="/linear-algebra/beyond-arrows">Beyond Arrows</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Rebuilding a Wave, Harmonic by Harmonic"
          theme="purple"
          description={
            <p>
              Add the harmonics one at a time. The amber partial sum closes in on the violet wave, the newest harmonic is drawn in sky blue, and the bars below
              show how big each one is: the wave’s spectrum. The counter on the right tracks how much of the wave’s energy the sum has captured.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <PartialSums />
        </ClientOnly>
        <DeepDive title="Fourier’s claim and the vibrating-string debate" accentColor="purple">
          <p>
            Sums of sines were not new in 1807. In the 1740s and 1750s Jean le Rond d’Alembert, Leonhard Euler and Daniel Bernoulli argued over the vibrating
            string: Bernoulli held that every motion was a sum of the string’s harmonics, while Euler and d’Alembert doubted that a sum of smooth sines could
            produce a plucked string’s corner. (See <Link href="/fourier/waves" className={LINK}>Waves</Link>.) Euler himself used the integral formula for
            the coefficients in a paper of 1777, published in 1798, for a function already known to be such a sum.
          </p>
          <p>
            Fourier’s step was to claim the reverse: start from <em>any</em> function, compute the integrals, and the series will represent it. He needed this
            for the flow of heat in a solid, where the starting temperature can be anything. His memoir, read to the Institut on 21 December 1807, was judged by
            Lagrange, Laplace, Monge and Lacroix and not published; a revised version won the Institut’s prize in 1812, with reservations about its rigour. The
            theory finally appeared in his book <em>Théorie analytique de la chaleur</em> in 1822. See{' '}
            <Link href="/fourier/heat-equation" className={LINK}>The Heat Equation</Link>.
          </p>
          <p>
            Fourier’s confidence outran his proofs. Making the claim precise forced mathematicians to say what a function is, what an integral is and what
            convergence means; that work runs from Dirichlet in 1829 through Riemann’s integral and Cantor’s set theory to Lebesgue. The demo below and{' '}
            <Link href="/fourier/convergence-and-gibbs" className={LINK}>Convergence and the Gibbs Phenomenon</Link> show where the series behaves and where it
            does not.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Smoothness Sets the Decay"
          theme="purple"
          description={
            <p>
              A wave with a jump needs a long tail of harmonics; a smooth wave needs only a few. On logarithmic axes a coefficient size of 1/n<sup>p</sup> is a
              straight line of slope −p, so the demo can measure p. A jump gives 1, a corner 2, a jump in curvature 3, and a smooth wave falls faster than any
              line. Draw your own and see which it is.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <SmoothnessDecay />
        </ClientOnly>
        <DeepDive title="Why each derivative buys a power of n" accentColor="purple">
          <p>
            Integrate b<sub>n</sub> = (1/π)∫ f(x) sin nx dx by parts. If f is continuous and periodic, the boundary terms cancel and b<sub>n</sub> = (1/(nπ))∫
            f′(x) cos nx dx: the coefficients of f are those of f′ divided by n. Each time the derivative is continuous, another integration by parts gains
            another factor of 1/n. The first derivative that jumps stops the process: the jump itself contributes a term of size (jump)/(πn), so a wave whose
            k-th derivative is the first to jump has coefficients of order 1/n<sup>k+1</sup>.
          </p>
          <p>
            A function with derivatives of every order, which are all bounded, has coefficients smaller than every power 1/n<sup>p</sup>. If it extends to an
            analytic function in a strip round the real axis, as the smooth bump here does, they fall geometrically, like ρ<sup>n</sup> for some ρ &lt; 1. The
            bump is the Poisson kernel (1 − r²)/(1 − 2r cos x + r²) halved, whose coefficients are exactly r<sup>n</sup> with r = 0.6.
          </p>
          <p>
            The converse also holds, roughly: fast-decaying coefficients mean a smooth function. This is why JPEG can throw away the high frequencies of
            smooth image blocks (see <Link href="/fourier/2d-fourier" className={LINK}>Fourier in Two Dimensions</Link>), and why the numerical methods called
            spectral methods are so accurate for smooth problems.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A periodic wave is a sum of harmonics a₀/2 + Σ(aₙ cos nx + bₙ sin nx), and each coefficient is an integral of the wave against cos nx or sin nx.</li>
          <li>The integrals pick out one harmonic each because sines and cosines of different frequencies are orthogonal.</li>
          <li>Odd waves have only sines, even waves only cosines, and the partial sums converge in mean square for any wave with finite energy.</li>
          <li>Smoothness and decay go together: a jump gives coefficients of order 1/n, a corner 1/n², and a smooth wave decays faster than any power.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link href="/fourier/convergence-and-gibbs" className={LINK}>Convergence and the Gibbs Phenomenon</Link> for what happens at a jump,{' '}
          <Link href="/fourier/complex-exponentials" className={LINK}>Complex Exponentials</Link> for the same series written with e<sup>inx</sup>,{' '}
          <Link href="/fourier/epicycles" className={LINK}>Epicycles</Link> for series that draw pictures, <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink>,
          and <ModuleLink href="/real-analysis/function-sequences">Sequences of Functions</ModuleLink> for convergence of functions.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
