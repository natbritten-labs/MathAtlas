import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { ArnoldsGame } from '@/components/GaloisTheory/Arnold/ArnoldsGame';
import { NestTheLoops } from '@/components/GaloisTheory/Arnold/NestTheLoops';
import { TwoPrimes } from '@/components/GaloisTheory/Arnold/TwoPrimes';

export default function NoFormulaForTheQuinticPage() {
  return (
    <GaloisTheoryPageLayout slug="no-formula-for-the-quintic">
      <Opening title="No Formula for the Quintic">
        Degree two has a formula, and so have three and four. For degree five people searched for more than 250 years. Perhaps they were not clever enough? Write down any formula you like, as wild as you like, and see what happens to it.
      </Opening>

      <DemoSection title="Catch Any Formula" try="Type a formula for a root of x^{5} − x + t. Then run the loop that catches it." demo={<ArnoldsGame />} minHeight={1500}>
        <Prose>
          The roots depend on t, so a formula for them has to be made of t. Lead t round a loop. The roots move, and your formula moves with t. If it really gives root A, it has to stay on A the whole way, and end wherever A ends. The trick is a loop that brings every formula of your kind back to its starting value, while A ends in another place.
        </Prose>
        <Prose>
          A formula without root signs has one value for each t, so any loop brings it home. A single root sign can end on another of its values: √t changes its sign when t goes round 0. But run x, then y, then x backwards, then y backwards. Whatever x and y do to √t is multiplied on and divided off again, so it comes home. Every deeper root sign needs one more level of nesting.
        </Prose>
        <Result
          name="Abel’s theorem, in the form of Vladimir Arnold"
          statement={<>No formula made of t, fixed numbers, +, −, ×, ÷ and roots of any order gives a solution of x<sup>5</sup> − x + t = 0 for all t. So the general equation of degree 5 has no such formula.</>}
        >
          <p>Niels Henrik Abel proved in 1824 that the general equation of degree 5 has no formula. This argument is the one that Vladimir Arnold gave to Moscow school pupils in 1963. Suppose a formula F gives a root, and its root signs lie at most k deep. Call a closed loop of t a loop of level 0, and call x, y, x back, y back a loop of level m + 1 when x and y have level m.</p>
          <p><strong>Loops of level k bring F home.</strong> A part of F with no root sign has a single value for each t, so all loops bring it home. Now take a root sign whose contents come home under all loops of level m. Such a loop can only multiply the root by some n-th root of 1. Two loops x and y multiply it by u and v, and then x back and y back divide by u and v again. So loops of level m + 1 bring it home.</p>
          <p><strong>Some loop of level k moves the root.</strong> Loops make all 120 orders of the five roots. Among them are the turns of three roots, such as (A B C). And each turn of three is a commutator of two other turns of three that share one root: with five letters there is always room for x = (A B D) and y = (A C E). So turns of three survive at every level, and for any root there is one that moves it.</p>
          <p>Along this loop F comes home and the root does not, so F is not that root. Where a loop would pass a value of t at which something under a root sign or below a fraction bar vanishes, bend it a little to one side. That does not change what it does to the roots, as long as it crosses no meeting point.</p>
        </Result>
        <Drawer title="What this proves, and what it does not">
          <p><strong>Which formulas.</strong> F is one finite expression in t. Its pieces may be fixed complex numbers, +, −, ×, ÷ and roots of any order, nested to any finite depth. You may also use any function that has a single value for each t and changes continuously, away from a few single points. Such pieces come home under every loop.</p>
          <p><strong>Which value of a root.</strong> A root sign has several values. The argument lets you pick any of them at the start. After that the value follows t without jumps, as the solutions do. You may not switch to another value halfway, and a fixed rule such as “take the value with positive real part” does jump.</p>
          <p><strong>How deep.</strong> Loops of level k defeat root signs nested up to k deep. For every depth there is a loop that works. No single loop works for all depths at once.</p>
          <p><strong>Not a single equation.</strong> The proof needs t to move. It rules out one formula for the whole family x<sup>5</sup> − x + t = 0. It says nothing about one fixed t. For t = 0 the solutions are plain: 0, 1, −1, i and −i. For t = −1 you need Galois, in the last part of this page.</p>
        </Drawer>
        <Drawer title="Who proved what">
          <p>Paolo Ruffini published a proof in 1799 and improved it several times. It had a gap: he took for granted that the roots inside a formula can themselves be written with the solutions of the equation. Abel, in his early twenties, printed a proof at his own cost in 1824, on six pages to save money, and a full version appeared in 1826. He closed that gap.</p>
          <p>Neither says which single equations can be solved. That is what Évariste Galois found around 1830. Arnold’s argument is much younger. It was written up by his pupil V. B. Alekseev as a book of problems, <em>Abel’s Theorem in Problems and Solutions</em>. Askold Khovanskii carried the idea much further.</p>
          <p>The argument allows more than roots. The functions e<sup>x</sup>, sin x and cos x have one value for each x, so adding them to your formula changes nothing. Even the logarithm comes home after a commutator, because whatever x and y add to it is taken off again.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Why It Stops at Five" try="Go down the levels with four roots. Then do the same with five." demo={<NestTheLoops />} minHeight={1050}>
        <Prose>
          With two roots a commutator already brings everything home, so one root sign can be enough. With three roots it takes two levels, and Cardano’s formula has a square root inside a cube root. With four roots it takes three levels. With five it never happens. The 60 even orders go on making each other.
        </Prose>
        <Prose>
          In the language of groups, this strips a group down by taking commutators again and again. If you reach the trivial group, the group is called solvable, and this is where the word comes from. <ModuleLink href="/group-theory/building-blocks">Building Blocks</ModuleLink> in Group Theory does it for many groups.
        </Prose>
      </DemoSection>

      <DemoSection title="One Equation That Roots Cannot Solve" try="Find an equation with both pieces of evidence. Then bring the beads home with turns and swaps." demo={<TwoPrimes />} minHeight={1500}>
        <Prose>
          Abel’s theorem says that no single formula works for all equations. It leaves a loophole: perhaps x<sup>5</sup> − x − 1 = 0 has a solution made of roots, just by some trick of its own, as x<sup>5</sup> = 2 has. Galois closed the loophole. Every equation has a group of its own, and roots can solve it only if that group is solvable.
        </Prose>
        <Result
          name="a quintic without a solution in roots"
          statement={<>No solution of x<sup>5</sup> − x − 1 = 0 can be written with whole numbers, +, −, ×, ÷ and roots.</>}
        >
          <p>Work modulo a prime p that leaves the solutions distinct. Richard Dedekind showed that if the polynomial splits there into pieces of degrees d<sub>1</sub>, d<sub>2</sub>, …, its Galois group has a member that moves the roots in rings of just these lengths.</p>
          <p>Modulo 5 our polynomial does not split, so there is a ring of five. Modulo 2 it is (x<sup>2</sup> + x + 1)(x<sup>3</sup> + x<sup>2</sup> + 1), so there is a member that swaps two roots and turns the other three. Done three times, it only swaps the two. Number the ring so that some power of the turn takes one swapped root to the other. Then the turn carries the swap round, giving all swaps of neighbours, and these sort any order. So the group is all of S<sub>5</sub>, which is not solvable.</p>
          <p>By <Link href="/galois-theory/solvability" className={LINK}>Galois’s criterion</Link> all solutions of an equation can be written with roots only if its group is solvable. Could just one of the five be written so? No. The polynomial does not split modulo 5, so it does not split over the fractions either. Then the symmetries carry any solution to any other, and an expression with roots for one of them turns into expressions for all.</p>
        </Result>
        <Prose>
          The solutions exist all the same. There are five of them, one is about 1.1673, and you can compute them to as many places as you like. What does not exist is a way to write them with root signs.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>A commutator of loops brings home every formula whose roots are not nested. Each deeper root costs one more level.</>,
        <>With up to four roots, nested commutators run dry. With five they never do, so no formula can keep up.</>,
        <>Abel’s theorem is about all equations at once. For a single equation, look at its own group.</>,
      ]}>
        <Link href="/galois-theory/swapping-the-roots" className={LINK}>Swapping the Roots</Link> for the loops themselves, <Link href="/galois-theory/the-quintic-solved-anyway" className={LINK}>The Quintic, Solved Anyway</Link> for a formula with more than roots, <Link href="/galois-theory/finding-the-group" className={LINK}>Finding the Group</Link> for any equation you type, and <ModuleLink href="/group-theory/building-blocks">Building Blocks</ModuleLink> for why A<sub>5</sub> cannot be taken apart.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
