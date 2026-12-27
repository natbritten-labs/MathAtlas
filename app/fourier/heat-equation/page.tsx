import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { CoolingRod } from '@/components/Fourier/Heat/CoolingRod';
import { GridVsFourier } from '@/components/Fourier/Heat/GridVsFourier';
import { RingAndRod } from '@/components/Fourier/Heat/RingAndRod';

export const metadata: Metadata = {
  title: 'The Heat Equation | Fourier | MathAtlas',
  description:
    'Fourier’s own problem: draw a temperature on a rod and watch each sine mode decay at its own rate e^(−n²t), check the answer against a finite-difference solver and its stability limit, and compare a ring with rods.',
};

const LINK = 'text-module hover:underline';

export default function HeatEquationPage() {
  return (
    <FourierPageLayout slug="heat-equation">
      <PageHeader title="The Heat Equation" theme="purple">
        <p>
          Fourier series were invented to answer one question: how does heat spread through a solid? Joseph Fourier’s answer, presented to the Paris Institute in
          1807 and published as <em>Théorie analytique de la chaleur</em> in 1822, was to split the starting temperature into sine waves. Each wave keeps its shape
          as the body cools and simply shrinks, and the short waves shrink much faster than the long ones. Add the shrunken waves back up and you have the
          temperature at any later time, with no need to follow it step by step.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Draw a Temperature, Watch the Modes Fade"
          theme="purple"
          description={
            <p>
              Draw a starting temperature on a rod of length π with the pointer. The violet curve is the temperature now, rebuilt from its modes; the bars show
              each mode’s size now against its size at the start. Mode n fades as e<sup>−n²t</sup>, so by t = 0.2 mode 10 is gone and mode 1 is barely touched.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CoolingRod />
        </ClientOnly>
        <DeepDive title="Separating the variables" accentColor="purple">
          <p>
            Heat flows from hot to cold at a rate proportional to the temperature gradient, and the temperature rises where more heat flows in than out. For a
            thin rod those two facts give the heat equation u<sub>t</sub> = α u<sub>xx</sub>, where α is the diffusivity of the material.
          </p>
          <p>
            Fourier looked for solutions of the form u = X(x)T(t). Substituting gives X(x)T′(t) = αX″(x)T(t), and dividing by αXT separates the two sides:
            T′/(αT) = X″/X. A function of t equal to a function of x must be a constant, −k². So X″ = −k²X, a sine or cosine, and T′ = −αk²T, an exponential
            decay. Ends held at 0 force X(0) = X(L) = 0, which allows only X = sin(nπx/L), with k = nπ/L.
          </p>
          <p>
            The equation is linear, so any sum of these solutions is a solution. The remaining question is whether every starting temperature f(x) is such a
            sum: f(x) = Σ b<sub>n</sub> sin(nπx/L). Fourier claimed it always is, with b<sub>n</sub> = (2/L)∫f(x) sin(nπx/L) dx. That claim is the subject of{' '}
            <Link href="/fourier/fourier-series" className={LINK}>
              Fourier Series
            </Link>{' '}
            and{' '}
            <Link href="/fourier/convergence-and-gibbs" className={LINK}>
              Convergence and the Gibbs Phenomenon
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Fourier Against a Grid"
          theme="purple"
          description={
            <p>
              A computer can also solve the equation by brute force: keep the temperature at a row of points and step it forward a little at a time. The amber
              dots do that; emerald is Fourier’s exact answer. They agree closely, until the time step grows past half the square of the grid spacing.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <GridVsFourier />
        </ClientOnly>
        <DeepDive title="Why the grid explodes: von Neumann’s analysis" accentColor="purple">
          <p>
            The grid itself has Fourier modes. Put u<sub>j</sub> = sin(n x<sub>j</sub>) into the update u<sub>j</sub> + r(u<sub>j+1</sub> − 2u<sub>j</sub> +
            u<sub>j−1</sub>) and use sin(a + b) + sin(a − b) = 2 sin a cos b: the result is the same mode multiplied by G = 1 − 4r sin²(nΔx/2). The grid is
            solving each mode separately, just as Fourier did, but replacing the exact decay e<sup>−n²Δt</sup> by G.
          </p>
          <p>
            For long waves G is close to the exact factor, which is why the two agree. For the shortest wave on the grid, a zigzag from node to node, sin² is
            nearly 1 and G ≈ 1 − 4r. If r is above ½ this is below −1: the zigzag flips sign and grows every step, and the tiniest rounding error in it eventually
            swamps everything. This way of testing a scheme mode by mode is called von Neumann stability analysis, after John von Neumann, who developed it in
            the 1940s.
          </p>
          <p>
            The limit r ≤ ½ means Δt ≤ Δx²/2α, so halving the grid spacing forces four times as many time steps. Implicit schemes such as Crank and
            Nicolson’s (1947) remove the limit at the cost of solving a linear system each step; spectral methods follow Fourier and step the modes directly.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Ring and Two Rods"
          theme="purple"
          description={
            <p>
              The boundary decides which waves are allowed. On a ring there are no ends, so both sines and cosines fit and no heat can escape. A rod with insulated
              ends keeps its heat too; a rod whose ends are held cold loses it. Fourier treated the ring in his book, and it is the setting where his series is the
              ordinary periodic Fourier series.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <RingAndRod />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Solution in One Line" theme="purple" />
        <TheoremProof
          name="Fourier, 1807 and 1822"
          statement={
            <>
              On a rod of length L with its ends held at 0, the temperature that starts as f(x) = Σ b<sub>n</sub> sin(nπx/L) is u(x, t) = Σ b<sub>n</sub> e<sup>−α(nπ/L)²t</sup> sin(nπx/L) at every later time t.
            </>
          }
        >
          <Formula>
            <span className="whitespace-nowrap">u(x, t) = Σ<sub>n≥1</sub> b<sub>n</sub> e<sup>−α(nπ/L)²t</sup> sin(nπx/L),</span>{' '}
            <span className="ml-2 whitespace-nowrap">
              b<sub>n</sub> = (2/L) ∫<sub>0</sub>
              <sup>L</sup> f(x) sin(nπx/L) dx.
            </span>
          </Formula>
          <p>
            Each term is a separated solution, so the sum satisfies u<sub>t</sub> = αu<sub>xx</sub> and vanishes at both ends. At t = 0 it is the Fourier sine
            series of f. For t &gt; 0 the factors e<sup>−α(nπ/L)²t</sup> fall faster than any power of n, so the series converges and can be differentiated term by
            term, even if f has jumps: the heat equation smooths every starting temperature instantly. Energy estimates show the solution is unique.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          Fourier’s 1807 memoir was examined by Lagrange, Laplace, Monge and Lacroix. Lagrange objected to the claim that an arbitrary function, even one with
          corners, could be written as a sum of sines, and the memoir was not printed. Fourier entered an expanded version in the Institute’s prize competition on heat
          conduction, set for 1811, and won it in 1812, but the judges still criticised its rigour. The full account appeared as the 1822 book. The questions it raised about
          which functions have convergent Fourier series occupied Dirichlet, Riemann, Cantor and Lebesgue for the rest of the century.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The heat equation u<sub>t</sub> = αu<sub>xx</sub> separates: each sine mode keeps its shape and decays at its own rate, e<sup>−n²t</sup> on a rod of length π.</li>
          <li>High modes die first, so corners and spikes smooth out at once and the slowest mode sets the long-term cooling.</li>
          <li>A finite-difference grid gets the same answer, but the explicit scheme is stable only for αΔt/Δx² ≤ ½, which von Neumann’s mode-by-mode analysis explains.</li>
          <li>Boundaries choose the modes: sines for cold ends, cosines for insulated ends, both on a ring. Insulated rods and rings keep their heat and level out at the mean.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/vibrating-strings-and-drums" className={LINK}>
            Vibrating Strings and Drums
          </Link>{' '}
          for the wave equation, solved by the same separation,{' '}
          <Link href="/fourier/fourier-series" className={LINK}>
            Fourier Series
          </Link>{' '}
          for computing the coefficients, <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for more laws of this kind,{' '}
          <ModuleLink href="/thermodynamics/random-motion">Random Motion</ModuleLink> for heat as the spreading of random walkers, and{' '}
          <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink> for why the modes can be found one at a time.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
