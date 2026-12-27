import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { ManyValues } from '@/components/GaloisTheory/Symmetry/ManyValues';
import { SymmetricReducer } from '@/components/GaloisTheory/Symmetry/SymmetricReducer';
import { WhereRootsMeet } from '@/components/GaloisTheory/Symmetry/WhereRootsMeet';

export default function SymmetryHiddenInCoefficientsPage() {
  return (
    <GaloisTheoryPageLayout slug="symmetry-hidden-in-coefficients">
      <Opening title="Symmetry Hidden in the Coefficients">
        Suppose the solutions of a cubic are a, b and c. Its coefficients are made of a + b + c, ab + ac + bc and abc. Swap a and b, and nothing changes. The coefficients cannot tell the solutions apart. So what can they tell you?
      </Opening>

      <DemoSection title="How Many Values Does It Take?" try="Look at ab + cd. Then find an expression with two values, and one with a value for each shuffle." demo={<ManyValues />} minHeight={1150}>
        <Prose>
          Write an expression in the letters a, b, c, d. Then shuffle the letters in every possible way, and count how many different expressions you get. A sum of all four takes one value. ab + cd takes three. Lagrange saw in 1770 that the number of values always divides the number of shuffles.
        </Prose>
        <Result
          name="Lagrange, 1770"
          statement={<>The number of values of an expression in n letters, times the number of shuffles that leave it alone, is n!.</>}
        >
          <p>Let H be the set of shuffles that leave the expression E alone. Doing two of them one after the other leaves E alone too, and so does undoing one. So H is a group.</p>
          <p>Take any value E′ that E can take, and one shuffle g that turns E into E′. Which shuffles do the same? If h also turns E into E′, then doing h and then g backwards leaves E alone, so it belongs to H. The other way round, a member of H followed by g turns E into E′. So each value is reached by exactly as many shuffles as H has members. All n! shuffles are shared out among the values in equal parts.</p>
        </Result>
      </DemoSection>

      <DemoSection title="Symmetric Means: Made of Coefficients" try="Take away blocks until nothing is left. Then type a symmetric expression of your own." demo={<SymmetricReducer />} minHeight={1150}>
        <Prose>
          The sum of the squares of the solutions is (a + b + c)<sup>2</sup> − 2(ab + ac + bc). So you know it from the coefficients, without solving anything. The same is true of every expression that no shuffle changes.
        </Prose>
        <Result
          name="on symmetric polynomials"
          statement={<>Every polynomial in the letters a, b, c, … that no shuffle changes is a polynomial in a + b + c + …, ab + ac + …, and so on up to abc….</>}
        >
          <p>Put the terms in the order of a dictionary: first by the power of a, then of b, then of c. Let the first term be k·a<sup>i</sup>b<sup>j</sup>c<sup>l</sup>. As the expression is symmetric, it also holds all shuffled versions of this term, so i ≥ j ≥ l, or another version would come first.</p>
          <p>With p = a + b + c, q = ab + ac + bc and r = abc, the product k·p<sup>i−j</sup>q<sup>j−l</sup>r<sup>l</sup> has the same first term. Take it away. The rest is symmetric again, its first term comes later in the dictionary, and its total degree is no larger. There are only finitely many such terms, so the process ends, and it ends at 0. With more letters it works in the same way.</p>
        </Result>
        <Prose>
          If the coefficients are whole numbers or fractions, every symmetric expression in the solutions is a fraction. This module uses that fact again and again.
        </Prose>
      </DemoSection>

      <DemoSection title="Where Solutions Meet" try="Drag the cubic across the edge and watch two solutions leave the line. Then turn the surface of quartics." demo={<WhereRootsMeet />} minHeight={1200}>
        <Prose>
          One symmetric expression is worth a name. Multiply all differences of two solutions and square the result. This is the discriminant. It is 0 exactly when two solutions are equal. For x<sup>3</sup> + px + q it is −4p<sup>3</sup> − 27q<sup>2</sup>, so you can see from p and q alone whether solutions coincide.
        </Prose>
        <Prose>
          Without the square, the product of the differences takes two values. Half of the shuffles keep it, and the other half change its sign. The first kind are called even and the second kind odd.
        </Prose>
        <Drawer title="What the sign of the discriminant says">
          <p>Take an equation with real coefficients and no repeated solution. Solutions off the real line come in mirror pairs z and z̄. For two real solutions the difference is real and its square positive. For a mirror pair the difference is 2i times a real number, so its square is negative. All other differences come in mirror pairs themselves, and the squares of such a pair multiply to a positive number.</p>
          <p>So the discriminant is negative exactly when the number of mirror pairs is odd. For a cubic that settles everything: positive means three real solutions and negative means one. For a quartic, positive can mean four real solutions or none.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>The coefficients are symmetric in the solutions, and every other symmetric expression can be made from them.</>,
        <>An expression that is not symmetric takes several values. Their number is n! divided by the size of a group.</>,
        <>The discriminant tells whether two solutions are equal. Its square root is the first thing that sees the difference between even and odd shuffles.</>,
      ]}>
        <Link href="/galois-theory/solving-the-cubic-and-quartic" className={LINK}>Solving the Cubic and the Quartic</Link> for formulas made from expressions with few values, <ModuleLink href="/group-theory/subgroups-and-cosets">Subgroups and Cosets</ModuleLink> for Lagrange’s theorem in any group, <ModuleLink href="/simple-groups/alternating-groups">Alternating Groups</ModuleLink> for the even shuffles, and <ModuleLink href="/functions/polynomials">Polynomials</ModuleLink> for roots and coefficients.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
