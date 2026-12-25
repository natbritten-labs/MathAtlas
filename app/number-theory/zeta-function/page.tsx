import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EulerProductExplorer } from '@/components/NumberTheory/Zeta/EulerProductExplorer';
import { ZetaDomainColoring } from '@/components/NumberTheory/Zeta/ZetaDomainColoring';
import { ZetaZeroExplorer } from '@/components/NumberTheory/Zeta/ZetaZeroExplorer';
import { ExplicitFormulaDemo } from '@/components/NumberTheory/Zeta/ExplicitFormulaDemo';

export const metadata: Metadata = {
  title: 'Riemann Zeta Function: Euler Product, Zeros and Primes | Number Theory | MathAtlas',
  description: 'Build the zeta function from primes, explore it in colour over the complex plane, climb the critical line and add up its zeros until the primes appear.',
};

export default function ZetaFunctionPage() {
  return (
    <NumberTheoryPageLayout slug="zeta-function">
      <Opening title="The Zeta Function">
        Add up 1 + 1 ⁄ 4 + 1 ⁄ 9 + 1 ⁄ 16 and so on, and the total is π² ⁄ 6. Change the squares to another power and you get other totals. All of them together are one function. It knows every prime, and in 1859 Bernhard Riemann showed how to get them back out.
      </Opening>

      <Part
        title="Every Number, Built from Primes"
        intro={<>The tiles are the terms of the series, drawn to size. Switch on primes, and each tile whose number they can build lights up. Then slide <em>s</em> down to 1.</>}
        demo={<EulerProductExplorer />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="Euler, 1737">
          For <em>s</em> &gt; 1, ζ(<em>s</em>) = 1 + 1 ⁄ 2<sup><em>s</em></sup> + 1 ⁄ 3<sup><em>s</em></sup> + ⋯ is the product over all primes <em>p</em> of 1 ⁄ (1 − <em>p</em><sup>−<em>s</em></sup>).
        </Fact>
      </Part>

      <Part
        title="A Function of Two Directions"
        intro={<>Riemann let <em>s</em> be a complex number and extended the function to the whole plane. Colour shows which way the value points and brightness shows its size. Look for the black points.</>}
        demo={<ZetaDomainColoring />}
        minHeight={960}
      >
        <Drawer title="Reaching where the series fails">
          <p>The series adds up only when the real part of <em>s</em> is more than 1. The function it defines is smooth enough to have just one natural extension, to every <em>s</em> except 1. A symmetry found by Riemann links the value at <em>s</em> with the value at 1 − <em>s</em>, so the calm half on one side decides the wild half on the other.</p>
          <p>The extension gives ζ(−1) = −1 ⁄ 12. That is a true statement about the extended function. It does not say that 1 + 2 + 3 + ⋯ adds up to −1 ⁄ 12: that series has no sum.</p>
        </Drawer>
      </Part>

      <Part
        title="Climbing the Critical Line"
        intro={<>Walk straight up the line where the real part is ½. The value traces loops, and each time it passes through 0 you have found a zero.</>}
        demo={<ZetaZeroExplorer />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="The Riemann hypothesis, proved in November 2026">
          Every zero of ζ(<em>s</em>) with real part between 0 and 1 has real part exactly ½.
        </Fact>
        <Prose>
          Riemann thought it very likely in 1859 and set it aside. The Riemann Hypothesis module tells how it was settled, what has been checked and what it gives for the primes.
        </Prose>
      </Part>

      <Part
        title="Primes from Zeros"
        intro={<>Give each zero its own wave and add them up. With a handful you see ripples. With hundreds, spikes stand exactly on the primes and their powers.</>}
        demo={<ExplicitFormulaDemo />}
        minHeight={780}
      />

      <Closing
        points={[
          'The zeta function is a sum over all whole numbers and also a product over all primes.',
          'It extends to every complex number except 1.',
          'Its zeros between real parts 0 and 1 all lie on the critical line.',
          'Each zero is a wave, and together the waves point to the primes.',
        ]}
      >
        <LessonLink slug="prime-distribution">The Distribution of Primes</LessonLink> for the counts these waves correct, <ModuleLink href="/riemann-hypothesis">The Riemann Hypothesis</ModuleLink> for the full story, <ModuleLink href="/complex-analysis/analytic-continuation">Analytic Continuation</ModuleLink> for how a function can be extended, and <ModuleLink href="/random-matrix/riemannium">Random Matrices</ModuleLink> for the spacing of the zeros.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
