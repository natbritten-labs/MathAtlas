import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { FixedByAverage } from '@/components/GaloisTheory/Correspondence/FixedByAverage';
import { MovedFields } from '@/components/GaloisTheory/Correspondence/MovedFields';
import { TwoLattices } from '@/components/GaloisTheory/Correspondence/TwoLattices';

export default function FundamentalTheoremPage() {
  return (
    <GaloisTheoryPageLayout slug="fundamental-theorem">
      <Opening title="The Fundamental Theorem">
        Between the fractions and a splitting field lie other fields. How many are there, and how do they sit inside each other? There are infinitely many numbers to choose from, so it looks like a hopeless search. But the answer can be read off from a finite group.
      </Opening>

      <DemoSection title="Two Pictures of One Thing" try="Tap a subgroup and see its field light up. Go up in one picture and you go down in the other." demo={<TwoLattices />} minHeight={1500}>
        <Prose>
          Take a subgroup H of the Galois group and collect all numbers that no member of H moves. They form a field. The larger H is, the fewer numbers stay. So the picture of the subgroups and the picture of the fields are the same, with one of them upside down.
        </Prose>
        <Result
          name="the fundamental theorem of Galois theory"
          statement={<>Let N be the splitting field of a polynomial with fractions as coefficients, and G its Galois group. Sending each subgroup H to the field N<sup>H</sup> of numbers that H leaves alone matches the subgroups of G with the fields between ℚ and N, one to one. It turns inclusions round, and N has degree |H| over N<sup>H</sup>.</>}
        >
          <p><strong>From H and back.</strong> Let H have m members and let θ generate N. The polynomial with the solutions h(θ), one for each h in H, has degree m, and members of H only shuffle its solutions. So its coefficients are left alone by H and lie in N<sup>H</sup>. Hence θ, and with it N, has degree at most m over N<sup>H</sup>. On the other hand, the automorphisms of N that leave N<sup>H</sup> alone include the m members of H, and there cannot be more of them than the degree. So the degree is m, and these automorphisms are exactly H.</p>
          <p><strong>From E and back.</strong> Let E be a field between ℚ and N, and H the automorphisms that leave all of E alone. N is also the splitting field over E. The theorem on the size of the group works over E as it does over ℚ, so H has as many members as the degree of N over E. By the first part this is also the degree of N over N<sup>H</sup>. As E lies inside N<sup>H</sup>, the two are equal.</p>
          <p>So the two ways undo each other. A larger H leaves fewer numbers alone, which turns the inclusions round.</p>
        </Result>
        <Drawer title="What the theorem needs">
          <p>Three things are used. The extension is <strong>finite</strong>. It is <strong>normal</strong>, so no conjugates are missing. And it is <strong>separable</strong>: conjugates are different from each other. Over the fractions the last one is always true.</p>
          <p>Leave out normal, and ℚ(<sup>3</sup>√2) is a counterexample. Its only automorphism moves nothing. So one group stands against two fields, ℚ and ℚ(<sup>3</sup>√2). For infinite extensions there is a version by Wolfgang Krull from 1928, in which only the subgroups that are closed in a certain topology count.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Averages Stand Still" try="Pull the images together. Then change the subgroup, and see where the average lands." demo={<FixedByAverage />} minHeight={1200}>
        <Prose>
          How do you find numbers that a subgroup leaves alone? Take any number at all, move it by every member, and take the average. Moving it once more only changes the order of the terms. So the average cannot move. Every number of the smaller field comes up in this way, because it is its own average.
        </Prose>
        <Prose>
          Lagrange’s sums and Gauss’s periods are averages of this kind, with or without weights. The idea works wherever a finite group acts.
        </Prose>
      </DemoSection>

      <DemoSection title="Fields That Move, Fields That Stay" try="Go through the members of the group for x^{3} − 2. Which field is never moved?" demo={<MovedFields />} minHeight={1250}>
        <Prose>
          An automorphism can take a smaller field to another one. ℚ(<sup>3</sup>√2) goes to ℚ(ω·<sup>3</sup>√2). But ℚ(ω) stays where it is, whatever you do. Such a field is normal, and the members of G act on it. Those that act in the same way count as one.
        </Prose>
        <Result
          name="on normal subgroups"
          statement={<>A field E between ℚ and N is normal over ℚ exactly when its subgroup H is normal in G. In that case the Galois group of E is G/H.</>}
        >
          <p>Let g be in G. If h leaves e alone, then going back by g, doing h, and going forward by g leaves the image of e alone. So the field g(E) belongs to the conjugate subgroup. By the one-to-one match, g(E) = E for all g exactly when H equals all its conjugates, which is what a normal subgroup is.</p>
          <p>And E is normal over ℚ exactly when g(E) = E for all g: write E = ℚ(ε). The conjugates of ε are its images under G, and E is normal exactly when all of them lie in E.</p>
          <p>In that case each g gives an automorphism of E by restriction. Those that give the identity are the members of H. So G/H sits inside the group of E. Both have size |G|/|H|, the degree of E, so they are the same.</p>
        </Result>
      </DemoSection>

      <Takeaways points={[
        <>Subgroups of the Galois group match the fields in between, one to one and upside down.</>,
        <>The number of members of a subgroup is the degree of the large field over the field that belongs to it.</>,
        <>Normal subgroups belong to normal fields, and the quotient is the group of the smaller field.</>,
      ]}>
        <Link href="/galois-theory/solvability" className={LINK}>Solvability and Radicals</Link> for a first great use of the theorem, <ModuleLink href="/group-theory/subgroups-and-cosets">Subgroups and Cosets</ModuleLink> for lattices of subgroups, <ModuleLink href="/group-theory/products-and-quotients">Products and Quotients</ModuleLink> for G/H, <ModuleLink href="/category-theory">Category Theory</ModuleLink> for matches that turn arrows round, and <ModuleLink href="/algebraic-topology/covering-spaces">Covering Spaces</ModuleLink> for the same theorem about shapes.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
