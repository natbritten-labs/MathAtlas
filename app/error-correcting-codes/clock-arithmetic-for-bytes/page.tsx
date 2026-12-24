import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DivisionTable } from '@/components/Codes/Fields/DivisionTable';
import { ChoosePolynomial } from '@/components/Codes/Fields/ChoosePolynomial';
import { ByteCalculator } from '@/components/Codes/Fields/ByteCalculator';

export const metadata: Metadata = {
  title: 'Finite Fields for Bytes, GF(256) | Error-Correcting Codes | MathAtlas',
  description: 'Why ordinary bytes cannot always be divided, and how a polynomial fixes it. Build fields of 4, 8 and 16 numbers, then calculate in the one QR codes use.',
};

export default function ClockArithmeticPage() {
  return (
    <CodesPageLayout slug="clock-arithmetic-for-bytes">
      <Opening title="Clock Arithmetic for Bytes">
        Powerful codes need to solve equations, and solving equations needs division. Decimals would do, but they round, and a computer stores bytes: 256 values and nothing between them. Is there a way to add, subtract, multiply and divide bytes so that
        the answer is always a byte, and always exact?
      </Opening>

      <Part
        title="Where the Clock Breaks"
        intro="The obvious idea is a clock with 256 hours. Try it with fewer. Pick a row and see whether multiplying by that number can be undone."
        demo={<DivisionTable />}
        minHeight={820}
      >
        <Prose>
          A clock allows division by everything except zero only when its number of hours is prime. No power of two above 2 is prime, so for bytes the clock has to go. The numbers stay, and multiplication gets a new meaning.
        </Prose>
      </Part>

      <Part
        title="Choose What Happens on Overflow"
        intro="Read a binary number as a polynomial: 1011 is x³ + x + 1. Multiplying by x shifts the digits up one place. When a digit falls off the top, a fixed polynomial says what to take away. Everything depends on choosing it well."
        demo={<ChoosePolynomial />}
        minHeight={840}
      >
        <Fact kind="Theorem" name="Galois, 1830; E. H. Moore, 1893">
          A system of <em>q</em> numbers with exact addition, subtraction, multiplication and division exists when <em>q</em> is a power of a prime, and for no other <em>q</em>. For each such <em>q</em> there is essentially only one.
        </Fact>
        <Drawer title="Why an unsplittable polynomial is enough">
          <p>
            Take a nonzero number <em>a</em> and multiply it by every number in turn. If two products were equal, say <em>ab</em> = <em>ac</em>, then <em>a</em>(<em>b</em> − <em>c</em>) would be a multiple of the fixed polynomial. A polynomial that cannot be
            split behaves like a prime: to divide a product it must divide one of the factors. But both factors have a smaller degree, so neither is a multiple unless it is zero, and <em>b</em> = <em>c</em>.
          </p>
          <p>
            So the products are all different. There are as many of them as there are numbers, so one of them is 1, and that is the inverse of <em>a</em>.
          </p>
        </Drawer>
      </Part>

      <Part
        title="A Calculator for Bytes"
        intro="Here is the field that QR codes use, with 256 numbers and the polynomial x⁸ + x⁴ + x³ + x² + 1. Every line of the working is shown."
        demo={<ByteCalculator />}
        minHeight={860}
      >
        <Prose>
          The numbers no longer measure anything. It makes no sense to ask which of two of them is larger. What survives is the algebra: a polynomial of degree <em>d</em> still has at most <em>d</em> roots, two points still determine a line, and equations are solved the way you learned at
          school. That is all that <Link href="/error-correcting-codes/reed-solomon" className={LINK}>Reed–Solomon Codes</Link> ask for.
        </Prose>
      </Part>

      <Closing
        points={[
          'On a clock with 256 hours, half of the numbers cannot be divided by.',
          'Treating bytes as polynomials, and reducing by one that does not split, makes division possible for every byte except zero.',
          'Adding is comparing digits. Multiplying can be done by adding exponents, with two small tables.',
          'The arithmetic is exact, which is why it suits data.',
        ]}
      >
        <ModuleLink href="/rings-and-fields/finite-fields">Finite Fields</ModuleLink> for the theory,{' '}
        <ModuleLink href="/cryptography/block-ciphers">Block Ciphers</ModuleLink> for the cipher AES, which calculates in a field of the same size, and{' '}
        <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink> for clocks.
      </Closing>
    </CodesPageLayout>
  );
}
