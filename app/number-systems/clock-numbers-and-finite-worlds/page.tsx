import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { ClockDemo } from '@/components/NumberSystems/Finite/ClockDemo';
import { FiniteGeometryDemo } from '@/components/NumberSystems/Finite/FiniteGeometryDemo';
import { FinitePlaneDemo } from '@/components/NumberSystems/Finite/FinitePlaneDemo';

export const metadata: Metadata = {
  title: 'Clock Numbers and Finite Worlds | Number Systems | MathAtlas',
  description:
    'Find the clocks on which you can always divide, run through every number of a finite complex plane, and draw lines and circles among a few points.',
};

export default function ClockNumbersAndFiniteWorldsPage() {
  return (
    <NumberSystemsPageLayout slug="clock-numbers-and-finite-worlds">
            <Opening title="Clock Numbers and Finite Worlds">
              Five hours after ten o’clock it is three. On a clock you can add, subtract and multiply, and there are only twelve numbers to know. Can you also divide? And can a system with a handful of numbers have something like an i, or a geometry?
            </Opening>

            <DemoSection title="On Which Clocks Can You Divide?" try="Multiply by 5 on the clock with 12 hours, then by 4. Then take one hour away." demo={<ClockDemo />} minHeight={1200}>
              <Prose>
                To divide by a, you need a number b with a × b = 1. On a clock with 12 hours, 5 × 5 is 25, which is 1. So 5 is its own inverse there. But the multiples of 4 are only 0, 4 and 8, and they never come to 1. On top of that, 3 × 4 is 0, although neither 3 nor 4 is.
              </Prose>
              <Result
                name="clocks that are fields"
                statement={<>On a clock with n ≥ 2 hours you can divide by every number except 0 if and only if n is prime.</>}
              >
                <p>If n = ab with a and b both smaller than n, then a × b = 0 on the clock. If a had an inverse, you could multiply by it and find b = 0, which is false.</p>
                <p>If n is prime and a is not 0, look at the multiples 0a, 1a, 2a and so on up to (n − 1)a. Two of them can only be equal if n divides a times a smaller number, and a prime divides a product only if it divides a factor. So all n multiples are different, they fill the whole clock, and one of them is 1.</p>
              </Result>
            </DemoSection>

            <DemoSection title="A Complex Plane with 49 Numbers" try="Press Play and follow the powers of g. Then look for a g that reaches everything." demo={<FinitePlaneDemo />} minHeight={1150}>
              <Prose>
                On the clock with 7 hours, −1 is 6, and none of the squares 0, 1, 2, 4 equals 6. So −1 has no square root there, just as on the real line. Then do the same as with the real numbers: add an i with i<sup>2</sup> = −1. You get a plane of 7 × 7 numbers, in which you can divide by everything but 0.
              </Prose>
              <Result
                kind="Theorem"
                name="finite fields"
                statement={<>For every prime p and every k ≥ 1 there is a field with p<sup>k</sup> elements, and only one up to a change of names. There are no other finite fields. In each of them, some element has powers that run through all elements except 0.</>}
              ></Result>
              <Drawer title="Who uses this?">
                <p>Anyone who scans a QR code or talks over an encrypted line. Codes that correct errors calculate in a field with 256 elements, since a byte has 256 values. Many ciphers rely on it being easy to walk along the powers of g and hard to tell how far someone has walked.</p>
                <p><ModuleLink href="/rings-and-fields/finite-fields">Finite Fields</ModuleLink> shows how the other sizes, such as 8 and 9, are made. Évariste Galois described them in 1830.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Geometry with a Few Points" try="Drag the points until the two lines are parallel. Then draw a circle." demo={<FiniteGeometryDemo />} minHeight={1050}>
              <Prose>
                School geometry with coordinates needs only the four operations. So it works over a clock with a prime number of hours just as well. The plane has only p × p points, and a line looks like scattered dots. Yet two points still lie on exactly one line, and two lines still meet once or are parallel.
              </Prose>
              <Prose>
                Circles are there as well. Each has p + 1 or p − 1 points, depending on whether −1 has a square root on the clock.
              </Prose>
              <Formula>p<sup>2</sup> points,  p<sup>2</sup> + p lines,  p points on every line</Formula>
            </DemoSection>

            <Takeaways points={[
              <>You can divide on a clock exactly when its number of hours is prime.</>,
              <>A finite field can be enlarged by a square root, just like the real numbers.</>,
              <>Lines, circles and parabolas keep their laws even when there are only a few dozen points.</>,
            ]}>
              <Link href="/number-systems/another-way-to-be-close" className={LINK}>Another Way to Be Close</Link> for clocks with p, p<sup>2</sup>, p<sup>3</sup> hours all at once, <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink> for more on clocks, <ModuleLink href="/combinatorics/designs-and-finite-planes">Designs and Finite Planes</ModuleLink> for games with such geometries, and <ModuleLink href="/algebraic-geometry/counting-over-finite-fields">Counting over Finite Fields</ModuleLink> for deeper questions about circles and curves.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
