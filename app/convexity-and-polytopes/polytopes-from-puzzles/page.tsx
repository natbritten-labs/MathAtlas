import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { LinkDotsDemo } from '@/components/ConvexityAndPolytopes/Puzzles/LinkDotsDemo';
import { OrdersDemo } from '@/components/ConvexityAndPolytopes/Puzzles/OrdersDemo';
import { TimetableDemo } from '@/components/ConvexityAndPolytopes/Puzzles/TimetableDemo';

export const metadata: Metadata = {
  title: 'Polytopes from Puzzles | Convexity and Polytopes | MathAtlas',
  description:
    'Orders, bracketings and timetables as the corners of polytopes: the permutohedron, the associahedron and its relatives, and Birkhoff’s theorem.',
};

export default function PolytopesFromPuzzlesPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="polytopes-from-puzzles">
      <PageHeader title="Polytopes from Puzzles" theme="rose">
        <p>Nobody designed the solids in this lesson. They were hiding in questions such as: in how many ways can you line up four people, or bracket a product, or share out a week’s work? Give every answer a point, pull a skin tight round the points, and a solid appears.</p>
      </PageHeader>

      <DemoSection title="All the Ways to Line Up" try="Swap neighbours and see where you go. Then press “Go as far as possible” and count the steps back." demo={<OrdersDemo />} minHeight={1100}>
        <Prose>
          Four tiles can be put in 24 orders. Give each order a corner, and join two corners when a single swap of neighbours leads from one to the other. The result is not a tangle. It is the truncated octahedron, a solid that Archimedes knew. Pieter Schoute described it in this way in 1911, and it is called the <em>permutohedron</em>.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="Take the points whose coordinates are the numbers 1, 2, …, n in any order. All n! of them are corners of their hull. The fewest neighbour swaps between two orders is the number of pairs that stand in a different order in the two.">
          <p>Pick one of the points, <em>p</em>, and look in the direction of <em>p</em> itself. All the points have the same distance from the origin, because their coordinates are the same numbers. So <em>p</em> · <em>q</em> is largest when <em>q</em> = <em>p</em> and smaller for every other <em>q</em>. A point that is the only highest one in some direction is a corner.</p>
          <p>A swap of two neighbours changes the order of that one pair and of no other. So you need at least as many swaps as there are pairs in a different order. And that many are enough: as long as the orders differ, some two neighbours stand in the wrong order, and swapping them puts one more pair right.</p>
        </TheoremProof>
        <Prose>
          The square faces are two swaps that do not disturb each other, done in either order. The hexagons are three tiles running through all their six orders while the fourth waits at one end.
        </Prose>
      </DemoSection>

      <DemoSection title="Draw Links, Carve a Solid" try="Change a group in the first picture and follow the white corner. Then add a link and see the solid get a new cut." demo={<LinkDotsDemo />} minHeight={1250}>
        <Prose>
          Draw four dots and link some of them. A <em>group</em> is a set of dots that hangs together through its links, short of all four. Start with a tetrahedron, one wall for each dot, and make one cut for each larger group. Every drawing gives a solid. Its corners are the ways to choose three groups that respect each other: one lies inside the other, or they are apart and no link joins them.
        </Prose>
        <Prose>
          With all links drawn you get the permutohedron. With the dots in a row you get the most famous of the family, the <em>associahedron</em>. Its 14 corners are the ways to bracket a product of five factors, and its edges move one pair of brackets. Dov Tamari met it in 1951 and Jim Stasheff in 1963, both long before anyone could show it with flat faces. The coordinates used here go back to Jean-Louis Loday and to Alexander Postnikov, and the solids for other drawings to Michael Carr and Satyan Devadoss.
        </Prose>
        <DeepDive title="Why cuts and brackets agree" accentColor="rose">
          <p>Let the four dots stand for the four signs in <em>a</em> · <em>b</em> · <em>c</em> · <em>d</em> · <em>e</em>. A group of neighbouring signs is a stretch of the product, and so a pair of brackets. Two pairs of brackets may be nested, or they may be apart, as in (<em>ab</em>)<em>c</em>(<em>de</em>). They may not overlap: no product has both (<em>abc</em>) and (<em>bcd</em>) as parts.</p>
          <p>Two groups that only just touch, such as the first sign and the second, are not allowed either. They would say (<em>ab</em>) and (<em>bc</em>) at once, and <em>b</em> cannot be in both. That is the rule about links: two groups that are apart must have a dot between them.</p>
          <p>Choose as many brackets as you can and there are three of them, whatever you choose. Take one pair away, and there is exactly one other pair that can take its place. So three edges leave every corner.</p>
        </DeepDive>
        <Prose>
          The same 14 also counts the ways to cut a hexagon into triangles. <ModuleLink href="/combinatorics/catalan-numbers">Catalan Numbers</ModuleLink> in Combinatorics tells that side of the story.
        </Prose>
      </DemoSection>

      <DemoSection title="From Shares to a Timetable" try="Pick a cell and change the wish. Then look at the stretches of the week one by one." demo={<TimetableDemo />} minHeight={950}>
        <Prose>
          Four people share four jobs. Ada wants to spend a tenth of her week on the first job, Ben a third of his, and so on. Everybody’s shares add up to a week, and every job needs exactly one person at all times. Can the shares be turned into a timetable in which nobody has to be in two places at once?
        </Prose>
        <TheoremProof kind="Theorem" name="Garrett Birkhoff, 1946" accent="rose" statement="Let a square table have entries that are not negative, with every row and every column adding up to 1. Then it is a mixture of tables that have a single 1 in each row and each column and zeros elsewhere.">
          <p>First, such a table allows a plain assignment that uses only its positive entries. Take any <em>k</em> rows. Their entries add up to <em>k</em>. If the positive ones among them stood in fewer than <em>k</em> columns, those columns would add up to less than <em>k</em>, which is impossible. So any <em>k</em> people have together at least <em>k</em> jobs they can do. By Philip Hall’s marriage theorem everybody can then get a job of their own.</p>
          <p>Let <em>s</em> be the smallest entry used by this assignment. Give the assignment a stretch of length <em>s</em> and take <em>s</em> away from its entries. All rows and columns now add up to 1 − <em>s</em>, no entry is negative, and at least one more entry is 0. Do the same again with what is left. Each round makes a new zero, so the rounds come to an end, and they end when the table is empty.</p>
        </TheoremProof>
        <Prose>
          Seen as points, these tables fill a polytope whose corners are the plain assignments. For four people it has 24 corners and lives in nine dimensions. This has a welcome effect. To find the assignment with the highest total value you can look for the highest point of the polytope, as in <Link href="/convexity-and-polytopes/walking-the-edges" className={LINK}>Walking the Edges</Link>. The search ends at a corner, and a corner never cuts a person in half.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>The orders of four things are the corners of a solid, and swaps of neighbours are its edges.</li>
          <li>Four dots with links give a whole family of solids. A row of dots gives all ways to bracket a product.</li>
          <li>A table of shares is a mixture of plain assignments, so any fair sharing has a timetable.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for matchings, and <Link href="/convexity-and-polytopes/adding-shapes" className={LINK}>Adding Shapes</Link>, where the permutohedron is built from six sticks.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
