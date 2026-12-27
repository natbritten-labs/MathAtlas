import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { PeelTheQuartic } from '@/components/GaloisTheory/Radicals/PeelTheQuartic';
import { SolvableQuintic } from '@/components/GaloisTheory/Radicals/SolvableQuintic';
import { TurnThePeriods } from '@/components/GaloisTheory/Radicals/TurnThePeriods';

export default function SolvabilityPage() {
  return (
    <GaloisTheoryPageLayout slug="solvability">
      <Opening title="Solvability and Radicals">
        At first you know only the coefficients, and any permitted shuffle of the solutions could have happened without your noticing. Each root that you take lets you rule out some of the shuffles. When only one is left, you know the solutions. How far can roots take you?
      </Opening>

      <DemoSection title="Peel a Quartic" try="Take the root signs one by one, and tap a shuffle that has just been struck out." demo={<PeelTheQuartic />} minHeight={1400}>
        <Prose>
          With four free solutions there are 24 shuffles. The square root of the discriminant leaves the 12 even ones. A cube root leaves 4. This is the cubic behind the quartic, which solves for the three ways to pair the letters off. Two more square roots leave 2, and then 1.
        </Prose>
        <Prose>
          The chain 24 &gt; 12 &gt; 4 &gt; 2 &gt; 1 has a special shape. Each group is normal in the one before, and each quotient is a ring of prime size: 2, 3, 2, 2. A finite group with such a chain is called <strong>solvable</strong>. The name comes from here.
        </Prose>
        <Result
          name="Galois’s criterion"
          statement={<>An equation with fractions as coefficients can be solved with roots exactly when its Galois group is solvable. (All solutions are then made of fractions, +, −, ×, ÷ and root signs.)</>}
          label="The idea of the proof"
        >
          <p>First adjoin all roots of 1 that will be needed. This makes the group no larger, and it changes nothing about being solvable, because adjoining roots of 1 has a commutative group.</p>
          <p><strong>One root is one ring.</strong> Suppose K contains the p-th roots of 1, for a prime p, and L is what you get by adjoining a solution of x<sup>p</sup> = c, not in K. The other solutions are ζα, ζ<sup>2</sup>α, …, so L is normal, and an automorphism is fixed by the power of ζ with which it multiplies α. So the group is a ring of p members.</p>
          <p><strong>One ring is one root.</strong> Let L over K have a ring of p members as its group, made by σ. Take a number y of L and form Lagrange’s sum λ = y + ζσ(y) + … + ζ<sup>p−1</sup>σ<sup>p−1</sup>(y). Then σ(λ) = ζ<sup>−1</sup>λ, so λ<sup>p</sup> does not move and lies in K. For some y the sum λ is not 0, because different automorphisms are linearly independent. This λ generates L.</p>
          <p><strong>Together.</strong> By the fundamental theorem, a chain of groups with rings as quotients is the same as a tower of fields with a p-th root at each step. If the solutions lie in a tower of roots, that tower can be made normal by adjoining the conjugate roots too. Its group is then solvable, and so is its quotient, the group of the equation.</p>
        </Result>
      </DemoSection>

      <DemoSection title="One Root for a Whole Ring" try="Turn the heaps and watch L jump round. Its fifth power does not move." demo={<TurnThePeriods />} minHeight={1250}>
        <Prose>
          The solutions of x<sup>11</sup> = 1 other than 1 can be sorted into five pairs. A symmetry of the field moves each pair to the next, in a ring of five. Lagrange’s sum L turns by a fifth of a circle each time, so its fifth power stands still. Exact arithmetic gives that fifth power in terms of fifth roots of 1. So cos(360°/11) can be written with roots.
        </Prose>
        <Prose>
          The same works for every regular polygon, since its group is commutative, and commutative groups are solvable. Whether <em>square</em> roots are enough is another question, and <Link href="/galois-theory/constructions-and-cyclotomy" className={LINK}>Constructions and Cyclotomy</Link> answers it.
        </Prose>
      </DemoSection>

      <DemoSection title="A Quintic That Gives In" try="Stop the arms at each root. Then type x^{5} − x − 1 and see what happens." demo={<SolvableQuintic />} minHeight={1450}>
        <Prose>
          Some quintics can be solved with roots after all, and not only x<sup>5</sup> = 2. For a quintic that does not split, the solvable groups are those with 5, 10 or 20 members. In each of them the solutions stand in a ring of five that the whole group respects. So Lagrange’s sums L<sub>1</sub>, …, L<sub>4</sub> have fifth powers that solve a quartic with fractions as coefficients.
        </Prose>
        <Drawer title="Galois’s own test for prime degree">
          <p>In his memoir of 1831 Galois gives a test without the word group. Take an equation of prime degree that does not split. It can be solved with roots exactly when any two of its solutions give all the others by arithmetic.</p>
          <p>In terms of groups: only the identity leaves two solutions in place. For x<sup>5</sup> = 2, two solutions give their quotient, a fifth root of 1, and so the rest. A quintic with exactly three real solutions fails the test. The mirror image keeps the three real ones and swaps the other two, so two real solutions cannot give all the others.</p>
        </Drawer>
        <Drawer title="What unsolvable does not mean">
          <p>It does not mean that there are no solutions, or that they cannot be found. Every quintic has five complex solutions, and a few steps of Newton’s method give them to any accuracy. It means that no finite expression with arithmetic and root signs is equal to them.</p>
          <p>It is also a statement about roots in particular. Allow one more function, and every quintic gives in: see <Link href="/galois-theory/the-quintic-solved-anyway" className={LINK}>The Quintic, Solved Anyway</Link>.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>Taking a p-th root cuts the group down by a normal step of prime size p.</>,
        <>An equation can be solved with roots exactly when its group can be cut down to nothing in such steps.</>,
        <>All groups of shuffles of up to four letters allow this. Among five letters it fails for the 60 even shuffles and for all 120.</>,
      ]}>
        <Link href="/galois-theory/no-formula-for-the-quintic" className={LINK}>No Formula for the Quintic</Link> for the case where it fails, <ModuleLink href="/group-theory/building-blocks">Building Blocks</ModuleLink> for chains of normal subgroups, <ModuleLink href="/group-theory/homomorphisms">Homomorphisms</ModuleLink> for S<sub>4</sub> and its three pairings, and <ModuleLink href="/simple-groups/what-are-simple-groups">What Are Simple Groups?</ModuleLink> for the pieces that cannot be cut.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
