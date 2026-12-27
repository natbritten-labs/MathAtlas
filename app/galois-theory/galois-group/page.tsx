import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { GroupTable } from '@/components/GaloisTheory/Group/GroupTable';
import { MovingField } from '@/components/GaloisTheory/Group/MovingField';
import { RespectTheRules } from '@/components/GaloisTheory/Group/RespectTheRules';

export default function GaloisGroupPage() {
  return (
    <GaloisTheoryPageLayout slug="galois-group">
      <Opening title="The Galois Group">
        The solutions of an equation satisfy rules. In x<sup>4</sup> = 2, for example, two of them always add up to 0. Now let the solutions trade places. Some shuffles break a rule. Those that break none are the symmetries of the equation, and they form a group.
      </Opening>

      <DemoSection title="Which Shuffles Keep the Rules?" try="Swap two neighbours in x^{4} − 2. Then find a shuffle that breaks nothing." demo={<RespectTheRules />} minHeight={1250}>
        <Prose>
          A rule here is any equation between the solutions with fractions as coefficients, such as A + C = 0 or AB = CD. A shuffle belongs to the <strong>Galois group</strong> if every true rule is still true afterwards. For x<sup>4</sup> − 2 only 8 of the 24 shuffles do that. They are the symmetries of the square.
        </Prose>
        <Prose>
          For most equations there are no rules apart from the ones that hold for any numbers with these coefficients. Then every shuffle is allowed. The more special an equation is, the more rules it has, and the smaller its group.
        </Prose>
      </DemoSection>

      <DemoSection title="The Whole Field Moves" try="Choose another automorphism, and compare the two pictures. Then type your own x and y." demo={<MovingField />} minHeight={1350}>
        <Prose>
          Once you know where the solutions go, you know where every number made from them goes. So a permitted shuffle moves the whole splitting field. It keeps each sum and each product, and it leaves the fractions alone. Such a map is called an <strong>automorphism</strong>. Points that are close to each other may be thrown far apart, because arithmetic knows nothing of distance.
        </Prose>
        <Result
          name="on the size of the group"
          statement={<>The splitting field N of a polynomial with fractions as coefficients has exactly as many automorphisms as its degree over ℚ.</>}
        >
          <p>By the theorem on a single generator, N = ℚ(θ) for some number θ. Let h be its lowest equation, of degree d. Then N has degree d over ℚ.</p>
          <p>An automorphism keeps the equation h(θ) = 0, so it sends θ to a solution of h. It is fixed by where it sends θ, since every number of N is a polynomial in θ. So there are at most d.</p>
          <p>Now let θ′ be any solution of h. As N is normal, θ′ lies in N. Send g(θ) to g(θ′) for every polynomial g with fractions as coefficients. This makes sense: if two polynomials agree at θ, their difference is divisible by h, so they agree at θ′ too. The map keeps sums and products. It sends nothing but 0 to 0, and it is a map from a space with d directions to itself, so every number is reached. The d solutions of h are different. So there are d automorphisms.</p>
        </Result>
        <Drawer title="Why ℚ(³√2) has no symmetry at all">
          <p>An automorphism of ℚ(<sup>3</sup>√2) must send <sup>3</sup>√2 to a solution of x<sup>3</sup> = 2. But ℚ(<sup>3</sup>√2) lies on the real line, and the other two solutions do not. So <sup>3</sup>√2 stays where it is, and with it every other number. The field has degree 3 and only one automorphism.</p>
          <p>The count fails because the field is not normal. This is why one works in splitting fields. There, no solution is missing.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="One After the Other" try="Pick two members and read off what they do together. Then pick them the other way round." demo={<GroupTable />} minHeight={1250}>
        <Prose>
          Do one permitted shuffle and then another. No rule is broken, so the result is permitted again. You can also undo a shuffle. So the permitted shuffles form a group, and it has a table like any other. Products are read from left to right in this module: “first f, then g”.
        </Prose>
        <Prose>
          For x<sup>3</sup> − 2 the group is that of all six shuffles, and the order matters. For the 7-gon the order never matters. That difference decides which formulas exist.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>The Galois group of an equation consists of the shuffles of its solutions that keep every rule with fractions true.</>,
        <>Each of them moves the whole splitting field and keeps + and ×.</>,
        <>A splitting field has as many automorphisms as its degree.</>,
      ]}>
        <Link href="/galois-theory/swapping-the-roots" className={LINK}>Swapping the Roots</Link> for the same groups made by loops, <Link href="/galois-theory/finding-the-group" className={LINK}>Finding the Group</Link> for any equation you type, <ModuleLink href="/group-theory/symmetry-and-shape">Symmetry and Shape</ModuleLink> for the square, and <ModuleLink href="/group-theory/multiplication-tables">Multiplication Tables</ModuleLink> for tables of groups.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
