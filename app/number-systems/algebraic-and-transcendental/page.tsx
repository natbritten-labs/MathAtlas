import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { CompassDemo } from '@/components/NumberSystems/Algebraic/CompassDemo';
import { CrowdDemo } from '@/components/NumberSystems/Algebraic/CrowdDemo';
import { FoldDemo } from '@/components/NumberSystems/Algebraic/FoldDemo';

export const metadata: Metadata = {
  title: 'Algebraic and Transcendental | Number Systems | MathAtlas',
  description:
    'Build exact lengths with ruler and compass, fold a sheet to get a cube root, and see every root of every small equation at once.',
};

export default function AlgebraicAndTranscendentalPage() {
  return (
    <NumberSystemsPageLayout slug="algebraic-and-transcendental">
            <Opening title="Algebraic and Transcendental">
              The line has holes between its fractions, and √2 sits in one of them. But √2 is still a tame number: it solves x<sup>2</sup> = 2. Is every number the solution of some equation? And which of them can you actually draw?
            </Opening>

            <DemoSection title="Exact Lengths with Ruler and Compasses" try="Build the golden ratio. Then take the last length and get a root of it." demo={<CompassDemo />} minHeight={1350}>
              <Prose>
                Give a Greek geometer a length of 1. With a ruler and compasses they can add, subtract, multiply and divide lengths, and they can take square roots. The demo does the same and keeps every length exactly, without a single rounded digit.
              </Prose>
              <Result
                name="what ruler and compasses can do"
                statement={<>The lengths that can be drawn from 1 are exactly those you get with +, −, ×, ÷ and square roots. Each of them is a root of an equation with whole coefficients whose lowest possible degree is a power of 2.</>}
              >
                <p>A new point comes from two lines, a line and a circle, or two circles. Finding it means solving equations of degree 1 or 2, so it takes at most one new square root. Each new root doubles the size of the system of numbers that you work in, or leaves it alone. After k steps the size is a power of 2, and the lowest degree of any number in there divides that power.</p>
              </Result>
              <Prose>
                The cube root of 2 solves x<sup>3</sup> = 2, and no equation of degree 1 or 2. Its degree is 3, which is no power of 2. So the old riddle of doubling a cube with ruler and compasses has no solution, however clever you are.
              </Prose>
            </DemoSection>

            <DemoSection title="One Fold Goes Further" try="Slide the crease until Q lands on its line. Then read off the height." demo={<FoldDemo />} minHeight={1200}>
              <Prose>
                Take a sheet of paper instead. You can fold it so that two points land on two lines at the same time. In 1936 Margherita Piazzola Beloch showed that this single fold solves cubic equations. Doubling the cube takes one crease.
              </Prose>
              <Drawer title="Why the crease finds the cube root">
                <p>P = (−1, 0) lands on the line x = 1 at a point (1, 2c). The crease is the line of points that are equally far from both, so it passes through the midpoint (0, c) with slope −1/c.</p>
                <p>Q = (0, −k) lands at a height k in the same way, at a point (2d, k). The crease passes through the midpoint (d, 0), and the slope of the way from Q to its image is 2k/2d = k/d, so the slope of the crease is −d/k. The crease goes through (0, c) and (d, 0), so its slope is also −c/d.</p>
                <p>Now −1/c = −c/d gives d = c<sup>2</sup>, and −1/c = −d/k gives k = cd = c<sup>3</sup>. The height c is the cube root of k.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Everyone Who Solves an Equation" try="Stand at √2, then at e. Raise the degree, and look for a dot under your feet." demo={<CrowdDemo />} minHeight={1100}>
              <Prose>
                Numbers that solve some equation with whole coefficients are called algebraic. Here are thousands of them, from all small equations at once. They crowd everywhere, and yet they leave gaps around the simple ones.
              </Prose>
              <Result
                kind="Theorem"
                name="Georg Cantor, 1874"
                statement={<>All algebraic numbers together can be put in one endless list. The real numbers cannot. So nearly every real number is transcendental: it solves no equation with whole coefficients, not even one.</>}
              >
                <p>For each equation add its degree and the sizes of its coefficients. Only finitely many equations have the same total. List those with total 2, then 3, and so on, and write down their finitely many roots as you go. That reaches every algebraic number.</p>
                <p>No list holds all real numbers: given a list, make a decimal that differs from the first number in the first place, from the second in the second place, and so on, using only the digits 4 and 5. It is not on the list. Cantor found this short argument in 1891. His first proof, in 1874, went another way.</p>
              </Result>
              <Drawer title="Which numbers do we know to be transcendental?">
                <p>Joseph Liouville made the first ones on purpose in 1844, and in 1851 he gave the decimal 0.110001000… with a 1 in the places 1, 2, 6, 24 and so on. Charles Hermite proved it for e in 1873 and Ferdinand von Lindemann for π in 1882, which settled that a circle cannot be squared with ruler and compasses.</p>
                <p>For very ordinary combinations it was open for much longer, and no refereed proof says that e + π is even irrational. But in December 2026 OpenAI released a paper and a Lean proof of Schanuel’s conjecture. If it stands, no equation with whole coefficients links e and π, and then e + π is transcendental. Andrew Sutherland of MIT ran the proof again with several independent checkers. So its standing is: Lean proof, re-checked independently, not yet refereed. <ModuleLink href="/schanuels-conjecture/algebraic-or-transcendental">Algebraic or Transcendental?</ModuleLink> has the details.</p>
              </Drawer>
            </DemoSection>

            <Takeaways points={[
              <>With ruler and compasses you get square roots and what can be made from them, and nothing else.</>,
              <>One fold with two points on two lines gives cube roots too.</>,
              <>The solutions of all equations fit into one list, and the real numbers do not. So most numbers solve no equation at all.</>,
            ]}>
              <Link href="/number-systems/every-polynomial-has-a-root" className={LINK}>Every Polynomial Has a Root</Link> for the same crowd in the plane, <ModuleLink href="/geometry/constructions">Constructions</ModuleLink> for ruler and compasses at work, <ModuleLink href="/galois-theory/constructions-and-cyclotomy">Constructions and Cyclotomy</ModuleLink> for polygons, and <ModuleLink href="/schanuels-conjecture/squaring-the-circle">Squaring the Circle</ModuleLink> for the proof about π.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
