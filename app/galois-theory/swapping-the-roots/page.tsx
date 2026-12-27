import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { EquationGroup } from '@/components/GaloisTheory/Loops/EquationGroup';
import { LoopRecorder } from '@/components/GaloisTheory/Loops/LoopRecorder';
import { RootBraid } from '@/components/GaloisTheory/Loops/RootBraid';

export default function SwappingTheRootsPage() {
  return (
    <GaloisTheoryPageLayout slug="swapping-the-roots">
      <Opening title="Swapping the Roots">
        Take an equation and change one coefficient a little. The solutions move a little. Now lead the coefficient round a closed loop and bring it back. The equation is the same as before. Are the solutions?
      </Opening>

      <DemoSection title="Record a Loop" try="Drag t round one of the crosses and back into its ring. Then combine two of your loops." demo={<LoopRecorder />} minHeight={1150}>
        <Prose>
          The set of solutions comes back, but each single solution may end where another one began. So a closed loop of the coefficient turns into a reordering of the roots. Loops that go round no cross do nothing. A loop round one cross swaps the two roots that would meet there.
        </Prose>
        <Prose>
          Two loops can be run one after the other, and a loop can be run backwards. So the reorderings that you can make form a group: you can combine them and you can undo them. This module writes them from left to right. “a, then b” means that a comes first. The order matters, as the buttons show.
        </Prose>
        <Result
          name="every order can be reached"
          statement={<>Loops of t make every one of the n! orders of the roots of x<sup>n</sup> − x + t.</>}
        >
          <p>For t = 0 the roots are 0 and the n − 1 solutions of x<sup>n−1</sup> = 1. Move t from 0 straight along the direction of one of these solutions, ω. Writing x = ωy and t = ωs turns the equation into y<sup>n</sup> − y + s = 0 with s real. As s grows from 0, the real roots that start at 0 and 1 move towards each other and meet. So the middle root meets the root in direction ω, and nobody else is involved.</p>
          <p>Close to a place where exactly two roots meet, the equation behaves like y<sup>2</sup> = s − s<sub>0</sub>, and going once round s<sub>0</sub> swaps ±√(s − s<sub>0</sub>). So each cross gives a swap of the middle root with one of the others. Any order can be sorted with such swaps: whenever some other root stands in the middle, swap it to its own place, and if the middle root is there, swap in one that is not home yet.</p>
        </Result>
      </DemoSection>

      <DemoSection title="The Loop as a Braid" try="Run a loop twice, and look at the strands. Then type a word of your own." demo={<RootBraid />} minHeight={1150}>
        <Prose>
          Stack the moments on top of each other and the roots draw a braid. At the top you read off who has gone where. The braid remembers more than that. Run the same loop twice, and the two roots are back home, but their strands have gone once round each other.
        </Prose>
        <Drawer title="What a commutator is">
          <p>Run a loop x, then a loop y, then x backwards, then y backwards. If the order of x and y did not matter, everything would cancel. What is left over measures how far they are from commuting, and it is called their commutator, written [x, y].</p>
          <p>If x swaps the middle root A with B, and y swaps A with C, then [x, y] sends three roots round in a ring. Two loops, each run once forwards and once backwards, and still the roots do not come home. That small surprise is the seed of the proof that equations of degree 5 have no formula.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Every Equation Has a Group" try="Compare x^{5} − x with x^{5} − 5x^{3} + 5x. Then type a polynomial of your own." demo={<EquationGroup />} minHeight={1300}>
        <Prose>
          Not every equation lets its roots move freely. Solve P(x) = t and lead t round its crosses, and you get a group that belongs to P. For x<sup>5</sup> it only turns the five roots round in a ring. For x<sup>5</sup> − 5x<sup>3</sup> + 5x it holds 10 reorderings, and a formula for x exists. For x<sup>5</sup> − x it holds all 120.
        </Prose>
        <Drawer title="The same group, seen by algebra">
          <p>Victor Puiseux followed the roots of equations around loops in 1850. Camille Jordan, in his great book of 1870, called the result the group of monodromy, from the Greek for a single course.</p>
          <p>It is a Galois group. Take as known numbers all fractions made of polynomials in t with complex coefficients. The symmetries of the roots that keep every such relation true are exactly the reorderings that loops can make. One half is easy: a relation between the roots stays true while you follow them, since both sides move together, and t is back at the end.</p>
          <p>With whole numbers in place of t, nothing can be moved a little, and other tools are needed. <Link href="/galois-theory/galois-group" className={LINK}>The Galois Group</Link> makes the same idea work there.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>A closed loop of a coefficient brings the equation back, and may leave the roots in a new order.</>,
        <>The orders that loops can make form a group. It measures how freely the roots can be moved.</>,
        <>Round one simple cross, two roots swap. Two swaps that share a root give, as a commutator, a ring of three.</>,
      ]}>
        <Link href="/galois-theory/no-formula-for-the-quintic" className={LINK}>No Formula for the Quintic</Link> for loops that catch formulas, <ModuleLink href="/complex-analysis/many-valued-functions">Many-Valued Functions</ModuleLink> for roots and logarithms round a point, <ModuleLink href="/number-systems/every-polynomial-has-a-root">Every Polynomial Has a Root</ModuleLink> for why there are always n of them, and <ModuleLink href="/group-theory/permutations-and-shuffles">Permutations and Shuffles</ModuleLink> for reorderings by themselves.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
