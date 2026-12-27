import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { CubePieces } from '@/components/GaloisTheory/Quest/CubePieces';
import { FormulaRace } from '@/components/GaloisTheory/Quest/FormulaRace';
import { FourThousandYears } from '@/components/GaloisTheory/Quest/FourThousandYears';
import { TheLastLetter } from '@/components/GaloisTheory/Quest/TheLastLetter';

export default function QuestForFormulasPage() {
  return (
    <GaloisTheoryPageLayout slug="quest-for-formulas">
      <Opening title="The Quest for Formulas">
        Give me the coefficients of an equation and I will give you its solutions. For degree two this has been possible for four thousand years. For degree three it took until about 1515, and for degree four another twenty-five years. Then nothing happened for almost three centuries.
      </Opening>

      <DemoSection title="From Coefficients Back to Solutions" try="Drag the solutions about. Then go up from degree 2 to degree 5." demo={<FormulaRace />} minHeight={1100}>
        <Prose>
          You move the solutions, and the coefficients follow. The formula sees only the coefficients. For degrees 2, 3 and 4 it finds your solutions again, with nothing but +, −, ×, ÷ and roots. For degree 5 the last line stays empty. That line is what this module is about.
        </Prose>
        <Prose>
          Nothing is wrong with the solutions of a quintic. There are five of them, and a computer finds them to any number of places. The question is a different one: can you write them down with root signs, starting from the coefficients?
        </Prose>
      </DemoSection>

      <DemoSection title="Completing the Cube" try="Pull the pieces apart, and find the three equal blocks. Then try x^{3} + 6x = 20." demo={<CubePieces />} minHeight={1150}>
        <Prose>
          For degree two you complete a square: x<sup>2</sup> + 6x is a square with a strip on two sides, and one small square is missing in the corner. For degree three you complete a cube. Cut a cube of side u by three planes, each at distance x from one side, and you get a cube of side x, a cube of side v = u − x, and three equal blocks.
        </Prose>
        <Result
          kind="Formula"
          name="del Ferro, Tartaglia, Cardano"
          statement={<>One solution of x<sup>3</sup> + px = q, for p &gt; 0, is x = <sup>3</sup>√(√D + q/2) − <sup>3</sup>√(√D − q/2), where D = (q/2)<sup>2</sup> + (p/3)<sup>3</sup>.</>}
          label="Why it is right"
        >
          <p>Take any two numbers u and v and put x = u − v. The cut cube says x<sup>3</sup> + 3uvx = u<sup>3</sup> − v<sup>3</sup>. (Multiply out (u − v)<sup>3</sup> to check it without a picture.) So x solves the equation as soon as 3uv = p and u<sup>3</sup> − v<sup>3</sup> = q.</p>
          <p>Write U = u<sup>3</sup> and V = v<sup>3</sup>. We need U − V = q and UV = (p/3)<sup>3</sup>. So U<sup>2</sup> − qU − (p/3)<sup>3</sup> = 0, a quadratic, with the positive solution U = q/2 + √D. Then V = U − q = √D − q/2. Take cube roots.</p>
        </Result>
        <Drawer title="Any cubic can be brought into this shape">
          <p>A cubic such as x<sup>3</sup> − 6x<sup>2</sup> + 15x − 34 = 0 has a square term. Shift the unknown by a third of its coefficient: put x = y + 2, and the square term is gone. What is left is y<sup>3</sup> + 3y − 20 = 0.</p>
          <p>Cardano did not like negative numbers and treated thirteen kinds of cubic one by one. When p is negative, D can be negative too, and the formula asks for the square root of a negative number. <Link href="/galois-theory/solving-the-cubic-and-quartic" className={LINK}>Solving the Cubic and the Quartic</Link> shows what happens then.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Four Thousand Years, and Three" try="Walk through the moments. Then switch to the three years of Galois, and follow each of his papers." demo={<FourThousandYears />} minHeight={1150}>
        <Prose>
          Lagrange was the first to ask why the formulas work. He found that each of them rests on shuffles of the solutions. Ruffini and Abel used such shuffles to prove that degree five has no general formula. Galois, not yet twenty, saw that every single equation has its own set of permitted shuffles, and that this set decides whether roots can solve it.
        </Prose>
        <Drawer title="What Galois wrote, and what is told about him">
          <p>The best-known tale says that Galois wrote down his whole theory during the night before the duel. His papers say otherwise. He had handed in his first papers to the Academy in 1829. His main memoir is dated January 1831, more than a year before he died. In the last night he corrected it, and wrote a letter that lists his results and adds new ones.</p>
          <p>The Academy lost one version, around the time when its secretary Fourier died in 1830. It turned down the next, because the referee, Poisson, could not follow it. That is a poor record, but it is no plot. Tony Rothman compared the tales with the papers in the American Mathematical Monthly in 1982. Peter Neumann edited everything that Galois left, in French and English, in 2011.</p>
          <p>Joseph Liouville published the papers in 1846. The first mathematicians to use them widely came a generation later. Among them was Camille Jordan, whose book of 1870 is all about groups of shuffles.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="What Was New in the Last Night" try="Press the three moves and count the shapes. Then break up the pairs and make your own." demo={<TheLastLetter />} minHeight={1250}>
        <Prose>
          Most of the letter to Chevalier sums up older work. But one page of it corrects something that Galois had printed two years before. It is about equations of degree p + 1 that come from elliptic functions. Their solutions carry the signs 0, 1, …, p − 1 and ∞. The group moves a sign x to (ax + b)/(cx + d), counting modulo p. Can such an equation be traded for one of lower degree?
        </Prose>
        <Prose>
          Galois looks for p different things that the group shuffles. He finds them by joining the signs in pairs. For p = 7 he writes that ∞, 1, 2, 4 have 0, 3, 6, 5 for their linked letters. For p = 11 he lists the pairs too. For p = 5 his rule gives 1 with 4 and 2 with 3.
        </Prose>
        <Result
          name="from the letter of 29 May 1832"
          statement={<>Let p ≥ 5 be a prime, and take all maps x → (ax + b)/(cx + d) modulo p for which ad − bc is a square and not 0. This group can shuffle p things, with every thing reaching every other, only for p = 5, 7 and 11. With fewer than p things, but more than one, it never can.</>}
          label="What the demo shows, and what it leaves"
        >
          <p><strong>Fewer than p is impossible.</strong> The map x → x + 1 has to be made p times until nothing moves. A shuffle of fewer than p things has rings shorter than p only, so p rounds could bring it home only if it moved nothing. And the group has no normal subgroup but itself and the trivial one, so if one map other than x → x moves nothing, none does.</p>
          <p><strong>For 5, 7 and 11 it can be done.</strong> The demo is the proof. The three moves generate the group, and they send the p shapes to one another.</p>
          <p><strong>For larger p it cannot.</strong> “In all rigour, this reduction is not possible in the higher cases,” Galois writes, and gives no reason. Proofs were published by others decades later. They go through all the subgroups that such a group can have.</p>
        </Result>
        <Prose>
          The case p = 5 trades degree six for degree five. Read backwards, it ties the quintic to elliptic functions, and this is the way in which Charles Hermite solved the quintic in 1858. <Link href="/galois-theory/the-quintic-solved-anyway" className={LINK}>The Quintic, Solved Anyway</Link> tells how that is possible.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>A formula takes the coefficients and gives the solutions, with arithmetic and roots only.</>,
        <>Degree two is a completed square, and degree three a completed cube with a quadratic inside.</>,
        <>Degree four was solved in 1540. For degree five there is no general formula, and Galois explained which equations are exceptions.</>,
      ]}>
        <Link href="/galois-theory/symmetry-hidden-in-coefficients" className={LINK}>Symmetry Hidden in the Coefficients</Link> for what the coefficients know, <Link href="/galois-theory/no-formula-for-the-quintic" className={LINK}>No Formula for the Quintic</Link> for the proof, <ModuleLink href="/functions/polynomials">Polynomials</ModuleLink> for their graphs, and <ModuleLink href="/number-systems/the-square-root-of-minus-one">The Square Root of Minus One</ModuleLink> for the numbers that cubics made necessary.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
