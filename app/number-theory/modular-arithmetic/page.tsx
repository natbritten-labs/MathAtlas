import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModularClockVisualizer } from '@/components/NumberTheory/Clocks/ModularClockVisualizer';
import { ModularMultiplicationTable } from '@/components/NumberTheory/Clocks/ModularMultiplicationTable';
import { CongruenceClassExplorer } from '@/components/NumberTheory/Clocks/CongruenceClassExplorer';

export const metadata: Metadata = {
  title: 'Modular Arithmetic and Congruences | Number Theory | MathAtlas',
  description: 'Draw a cardioid with a times table, weave patterns from any formula on a clock and use remainders to prove that equations have no solution.',
};

export default function ModularArithmeticPage() {
  return (
    <NumberTheoryPageLayout slug="modular-arithmetic">
      <Opening title="Modular Arithmetic">
        Five hours after ten o’clock it is three. Nobody finds that strange, though it says that 10 + 5 = 3. Throw away everything except the remainder and arithmetic still works, on a clock with as many hours as you like. The infinite line of numbers folds up into a circle, and questions that seemed endless can be settled by checking a few cases.
      </Opening>

      <Part
        title="String Art from a Times Table"
        intro={<>Put the hours of a large clock round a circle. Tie a string from every hour to the hour you reach by multiplying it. Slide the multiplier and watch the petals form.</>}
        demo={<ModularClockVisualizer />}
        minHeight={820}
      >
        <Fact kind="Definition" name="Gauss, 1801">
          <em>a</em> ≡ <em>b</em> (mod <em>m</em>) means that <em>m</em> divides <em>a</em> − <em>b</em>. If also <em>c</em> ≡ <em>d</em> (mod <em>m</em>), then <em>a</em> + <em>c</em> ≡ <em>b</em> + <em>d</em> and <em>ac</em> ≡ <em>bd</em> (mod <em>m</em>).
        </Fact>
      </Part>

      <Part
        title="Weaving a Formula"
        intro={<>Type a formula in <em>x</em> and <em>y</em>. Each thread crossing takes its colour from the result on the clock. Then change the number of hours.</>}
        demo={<ModularMultiplicationTable />}
        minHeight={840}
      >
        <Drawer title="When can you divide?">
          <p>On a clock of 10 hours, 5 × 2 and 5 × 4 both give 0, so dividing by 5 makes no sense there. Multiplying by <em>a</em> can be undone exactly when <em>a</em> and <em>m</em> have no common factor. Bézout’s identity gives <em>ax</em> + <em>my</em> = 1, and on the clock the second term vanishes, so <em>x</em> is one over <em>a</em>.</p>
          <p>If <em>m</em> is prime, everything except 0 can be divided by. The clock is then a field, a complete arithmetic with only <em>m</em> numbers in it. In the cloth for <em>x</em> · <em>y</em>, a prime clock shows zeros only along the two edges.</p>
        </Drawer>
      </Part>

      <Part
        title="What a Clock Rules Out"
        intro={<>Which numbers are the sum of two squares? On a clock of 4 hours a square can only be 0 or 1, so two of them never make 3. Type another formula and look for the clock that forbids most.</>}
        demo={<CongruenceClassExplorer />}
        minHeight={840}
      >
        <Fact kind="Theorem" name="Legendre 1798, Gauss 1801">
          A whole number is a sum of three squares unless it has the form 4<sup><em>a</em></sup>(8<em>b</em> + 7). The clock of 8 hours rules those out, and nothing else is excluded.
        </Fact>
        <Prose>
          Remainders can prove that something is impossible. They cannot, on their own, prove that it is possible. Passing the test on every clock is enough for sums of two or three squares, but there are cubic equations that pass every such test and still have no solution.
        </Prose>
      </Part>

      <Closing
        points={[
          'Adding and multiplying remainders gives the remainder of the true answer.',
          'You can divide by a on a clock of m hours exactly when a and m have no common factor.',
          'A prime clock is a complete arithmetic with finitely many numbers.',
          'If an equation has no solution on some clock, it has none in whole numbers.',
        ]}
      >
        <LessonLink slug="powers-and-primitive-roots">Powers and Primitive Roots</LessonLink> for multiplying again and again, <LessonLink slug="sums-of-squares">Sums of Squares</LessonLink> for what the clocks allow, <ModuleLink href="/group-theory">Group Theory</ModuleLink> for clocks as groups, <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for all the powers of a prime at once, and <ModuleLink href="/error-correcting-codes/check-digits">Check Digits</ModuleLink> for remainders in barcodes.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
