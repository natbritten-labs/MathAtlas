import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { DessinBuilder } from '@/components/GaloisTheory/Horizon/DessinBuilder';
import { InverseCatalogue } from '@/components/GaloisTheory/Horizon/InverseCatalogue';
import { TwistTheTower } from '@/components/GaloisTheory/Horizon/TwistTheTower';

export default function FrontiersPage() {
  return (
    <GaloisTheoryPageLayout slug="frontiers">
      <Opening title="Inverse Galois and Frontiers">
        Every equation has a group. Now turn the question round. You name a finite group: is there an equation with fractions as coefficients that has it? The question is more than a century old, and nobody knows the answer.
      </Opening>

      <DemoSection title="Name a Group" try="Pick M_{23} and test it with more primes. Do the bars settle on the white marks?" demo={<InverseCatalogue />} minHeight={1500}>
        <Prose>
          David Hilbert found equations for all S<sub>n</sub> and A<sub>n</sub> in 1892. Igor Shafarevich showed in 1954 that every solvable group occurs. A gap in the argument at the prime 2 was closed later. For groups that are not solvable, one works through the simple groups, family by family. Many are done, many are not.
        </Prose>
        <Result
          name="for commutative groups"
          statement={<>Every finite commutative group is the Galois group of a polynomial with fractions as coefficients.</>}
        >
          <p>A finite commutative group is a product of rings of sizes n<sub>1</sub>, …, n<sub>k</sub>. By a theorem of Dirichlet there are infinitely many primes that leave the remainder 1 when divided by n<sub>i</sub>. So choose different primes p<sub>1</sub>, …, p<sub>k</sub> such that n<sub>i</sub> divides p<sub>i</sub> − 1.</p>
          <p>Let n be their product. The group of ℚ(ζ), with ζ an n-th root of 1, is the product of rings of sizes p<sub>1</sub> − 1, …, p<sub>k</sub> − 1. Each of these has a ring of size n<sub>i</sub> as a quotient. So the product of the n<sub>i</sub>-rings is a quotient G/H of the whole group. By the fundamental theorem it is the group of the field that belongs to H. A generator of this field solves a polynomial of the kind we want.</p>
        </Result>
        <Drawer title="M₂₃, the last of the sporadic groups">
          <p>Twenty-six simple groups belong to no family. Twenty-five of them were found as Galois groups over the fractions between 1984 and 1989. The Mathieu group M<sub>23</sub>, with 10,200,960 members, held out.</p>
          <p><strong>Claimed, August 2026.</strong> Huang, Jackson, Lee, Poonen, Pries and Zhang gave a polynomial of degree 23 for it, in a preprint (<a href="https://arxiv.org/abs/2608.08538" className={LINK} target="_blank" rel="noopener noreferrer">arXiv:2608.08538</a>). They certify its group by computer algebra. As of December 2026 we know of no refereed version. The picture above uses their polynomial. Its splittings at the primes fit M<sub>23</sub>, which is strong evidence but no proof.</p>
          <p>The general question stays <strong>open</strong>, even for many simple groups that are much smaller to describe.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Children’s Drawings" try="Grow a tree by tapping near its corners. Then look at the family that shares its numbers." demo={<DessinBuilder />} minHeight={1500}>
        <Prose>
          Draw any tree with black and white corners. There is exactly one way to bend it, up to moving, turning and scaling, so that it is the picture of a polynomial P: its edges are where P lies between 0 and 1. The coefficients of P can be taken to be algebraic numbers. So a symmetry of the algebraic numbers turns P into another polynomial, and the tree into another tree.
        </Prose>
        <Prose>
          Alexander Grothendieck wrote about these drawings in 1984. He was struck that something so simple, which a child can draw, carries an action of the group of all algebraic numbers. He built on a theorem of Gennadii Belyi from 1979. It says that every curve with algebraic coefficients can be drawn in such a way, with loops allowed. No two symmetries act alike on all the drawings. Even on trees alone they can be told apart.
        </Prose>
      </DemoSection>

      <DemoSection title="A Tower Without End" try="Turn one digit and see which floors move. The floors below stay as they are." demo={<TwistTheTower />} minHeight={1350}>
        <Prose>
          Take all algebraic numbers at once. Their group, the <strong>absolute Galois group</strong> of the fractions, contains the answer for every equation. It is not a finite group, but it is built from finite ones: a member is a choice at every floor of an endless tower that fits with the floors below. Here you see one small part of it, for the roots of 1 whose order is a power of p. There a symmetry is an endless row of digits in base p.
        </Prose>
        <Prose>
          Only two members of the whole group can be described completely, the identity and the mirror image. We learn about the others from what they do, for instance to the points of a curve. The proof of Fermat’s last theorem rests on such actions, and the Langlands program is about all of them.
        </Prose>
        <Drawer title="The same idea for other equations">
          <p>Émile Picard and Ernest Vessiot carried Galois’s idea over to linear differential equations at the end of the 19th century. The group now consists of matrices. It decides whether the solutions can be written with integrals, exponentials and algebraic functions. For y″ = xy they cannot.</p>
          <p>A relative of this theory, due to Joseph Liouville, shows that the integral of e<sup>−x²</sup> is not an elementary function.</p>
        </Drawer>
        <Drawer title="Checked by machine">
          <p>The fundamental theorem of this module has been checked line by line in the proof assistant Lean, by Thomas Browning and Patrick Lutz. With Jordan Brown they also checked that an equation cannot be solved with roots if its group is not solvable. Sophie Bernard, Cyril Cohen, Assia Mahboubi and Pierre-Yves Strub published a proof of the whole criterion in Coq in 2021.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>Whether every finite group is the Galois group of an equation over the fractions is an open question.</>,
        <>Every commutative group occurs, and so does every solvable one.</>,
        <>All these groups are quotients of a single one, the absolute Galois group.</>,
      ]}>
        <Link href="/galois-theory/finding-the-group" className={LINK}>Finding the Group</Link> for the opposite direction, <ModuleLink href="/simple-groups/sporadic-groups">Sporadic Groups</ModuleLink> for M<sub>23</sub> and its relatives, <ModuleLink href="/number-theory/primes-in-progressions">Primes in Progressions</ModuleLink> for Dirichlet’s theorem, <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for endless digits, <ModuleLink href="/langlands-program/galois-representations">Galois Representations</ModuleLink> and <ModuleLink href="/fermats-last-theorem/wiles">Wiles</ModuleLink> for the absolute group at work, and <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for equations with derivatives.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
