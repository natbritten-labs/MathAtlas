import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { AiryDemo } from '@/components/DiffEquations/Series/AiryDemo';
import { HangingChainDemo } from '@/components/DiffEquations/Series/HangingChainDemo';
import { SeriesReachDemo } from '@/components/DiffEquations/Series/SeriesReachDemo';

export const metadata: Metadata = {
  title: 'Power-Series Solutions | Differential Equations | MathAtlas',
  description: 'Build a solution term by term and meet a wall that only complex numbers explain. Hunt the one slope that draws the edge of a rainbow, and shake a hanging chain.',
};

export default function PowerSeriesSolutionsPage() {
  return (
    <DiffEquationsPageLayout slug="power-series-solutions">
      <Opening title="Power-Series Solutions">
        The edge of a rainbow and a chain that swings from a nail obey short equations that no combination of sines and exponentials can solve. What do you do when the function you need does not exist yet? You build it, one power at a time.
      </Opening>

      <Part title="How Far Does a Series Reach?" intro="Add terms and watch the sum follow the solution. Then move the start and see what stops it." demo={<SeriesReachDemo />} minHeight={1100}>
        <Prose>
          Write the unknown as y = c<sub>0</sub> + c<sub>1</sub>x + c<sub>2</sub>x² + … and put it into the equation. Powers of the same order must cancel, and this gives each coefficient from the ones before it. The start fixes the first two. The rest is routine work.
        </Prose>
        <Formula>y″ = x y &nbsp; ⟹ &nbsp; (n + 2)(n + 1) c<sub>n+2</sub> = c<sub>n−1</sub></Formula>
        <Fact name="Fuchs’s theorem at an ordinary point">
          Let A, B and C be polynomials without a common zero and A(x<sub>0</sub>) ≠ 0. Then every solution of A y″ + B y′ + C y = 0 has a power series around x<sub>0</sub>. It converges at least up to the nearest zero of A in the complex plane.
        </Fact>
        <Prose>
          Take 1 + x². It is never zero on the line of real numbers, but it is zero at i and −i, at distance 1 from the origin. The series around 0 feels them and stops there. Real problems can have reasons that lie off the real line, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> is about them.
        </Prose>
      </Part>

      <Part title="The Edge of the Rainbow" intro="Set the slope so that the curve neither shoots up nor dives. Each press halves the range that is left." demo={<AiryDemo />} minHeight={900}>
        <Prose>
          In y″ = xy the pull changes its sign at x = 0. On one side the solution swings, on the other almost every solution explodes. Between those that go up and those that go down there is a single one that sinks to zero. George Biddell Airy met it in 1838, when he worked out how bright light is near the edge of a rainbow.
        </Prose>
        <Fact name="Airy’s function">
          The solutions of y″ = xy that tend to 0 as x → +∞ form a line through the origin: they are the multiples of one function, Ai. It has Ai′(0)/Ai(0) = −3<sup>1/3</sup> Γ(2/3)/Γ(1/3) = −0.72901… For x &gt; 0 it decreases faster than any exponential, and it has infinitely many zeros, all negative.
        </Fact>
        <Prose>
          The ray theory of light predicts an edge of infinite brightness. Airy’s function replaces it by a bright band with weaker ones beside it. The same function describes a particle in <ModuleLink href="/quantum-mechanics">quantum mechanics</ModuleLink> where it runs out of energy and turns back.
        </Prose>
      </Part>

      <Part title="A Chain on a Nail" intro="Shake at one of the chain’s own rhythms. Then take the hand yourself and crack it like a whip." demo={<HangingChainDemo />} minHeight={1150}>
        <Prose>
          In a guitar string the tension is the same everywhere, and its shapes are sines. In a hanging chain each link carries what hangs below it, so the tension falls to zero at the free end. Daniel Bernoulli studied its swings in the 1730s and found the function that now bears the name of Friedrich Bessel.
        </Prose>
        <Formula>(x y′)′ + (ω²/g) y = 0 &nbsp; ⟹ &nbsp; y(x) = J<sub>0</sub>(2ω√(x/g))</Formula>
        <Fact name="The swings of a chain">
          For small sideways swings of a uniform chain of length L that hangs from a fixed point, the frequencies are ω<sub>k</sub> = (j<sub>k</sub>/2)√(g/L), where j<sub>1</sub> = 2.4048…, j<sub>2</sub> = 5.5201…, … are the zeros of J<sub>0</sub>. The k-th shape has k − 1 places that stand still between its ends.
        </Fact>
        <Drawer title="A start where the equation breaks down">
          <p>At the free end, x = 0, the factor of y″ is zero. Still there is a solution given by a power series: 1 − z + z²/4 − z³/36 + …, with z = ω²x/g. The other solutions contain a logarithm and run off to infinity at the free end, so nature has no use for them here.</p>
          <p>Georg Frobenius worked out in 1873 what happens at such points. If the equation is not too wild there, at least one solution is a power series times a power of x, which need not be a whole number.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'Putting a power series into a linear equation gives its coefficients one by one.',
        'The series reaches at least as far as the nearest zero of the leading factor in the complex plane.',
        'Airy’s and Bessel’s functions are defined by their equations, as sine and cosine could be.',
      ]}>
        <Link href="/diff-equations/aiming-at-a-target" className={LINK}>Aiming at a Target</Link> for conditions at two ends, <Link href="/diff-equations/second-order" className={LINK}>Oscillators</Link> for constant coefficients, <ModuleLink href="/fourier/vibrating-strings-and-drums">Vibrating Strings and Drums</ModuleLink> for Bessel functions on a drum, and <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for when series converge.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
