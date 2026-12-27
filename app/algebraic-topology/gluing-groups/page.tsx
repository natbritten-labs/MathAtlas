import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { GraphLoopsDemo } from '@/components/AlgebraicTopology/Words/GraphLoopsDemo';
import { PushToTheRimDemo } from '@/components/AlgebraicTopology/Words/PushToTheRimDemo';
import { WordSpaceDemo } from '@/components/AlgebraicTopology/Words/WordSpaceDemo';

export const metadata: Metadata = {
  title: 'Gluing Groups | Algebraic Topology | MathAtlas',
  description:
    'Glue discs along words and see which group is left, read a word from any walk in a network, and push a punctured surface on to its rim.',
};

export default function GluingGroupsPage() {
  return (
    <AlgebraicTopologyPageLayout slug="gluing-groups">
      <PageHeader title="Gluing Groups" theme="rose">
        <p>Walk round a building with two courtyards and come back to the door. Did you go round the first yard and then the second, or the other way about? Written as letters, the walks become words, and words can be multiplied by saying one after the other. What happens to the words when a floor is laid across a courtyard?</p>
      </PageHeader>

      <DemoSection title="Every Walk Is a Word" try="Walk from dot to dot and come home. Then add and remove paths, and watch the number of letters." demo={<GraphLoopsDemo />} minHeight={950}>
        <Prose>
          In a network of paths, choose a tree that reaches every dot. Walking inside the tree never gains anything, since there is only one way between two dots. So give a letter to each path outside the tree. A walk that comes home spells a word, and a letter followed at once by its inverse cancels, because it means turning back.
        </Prose>
        <Formula>π<sub>1</sub>(network) = all words in E − V + 1 letters, cancelled where possible</Formula>
        <Prose>
          A group in which nothing but this cancelling happens is called <em>free</em>. The loops at a chosen point, up to bending, always form a group, the <ModuleLink href="/topology/fundamental-group">fundamental group</ModuleLink> π<sub>1</sub>. For a connected network it is free, and the number of letters is the number of edges minus the number of dots plus one.
        </Prose>
      </DemoSection>

      <DemoSection title="A Disc Kills a Word" try="Type words, one for each disc, and see how many loops are left. Try a a a, then a b A B." demo={<WordSpaceDemo />} minHeight={1000}>
        <Prose>
          Now glue a disc along a loop. The loop can be pulled in across the disc, so its word becomes nothing, and with it everything that follows from it. Glue one along <em>a a a</em> and going round three times is going nowhere. Glue one along <em>a b a</em><sup>−1</sup><em>b</em><sup>−1</sup> and the order of <em>a</em> and <em>b</em> stops mattering: that space is the torus.
        </Prose>
        <Prose>
          Every list of letters and words gives a space in this way, so every group that can be written with finitely many letters and rules is the group of loops of some space. That has a striking consequence. No program can decide for all such lists whether every loop can be shrunk, because no program can decide it for the groups. This demo therefore has to say “stopped” sometimes.
        </Prose>
        <DeepDive title="Why nobody can write the perfect program" accentColor="rose">
          <p>A list of letters and words is called a presentation. Pyotr Novikov in 1955 and William Boone soon after proved that there are fixed presentations for which no algorithm can tell which words are trivial. Sergei Adian and Michael Rabin then showed that no algorithm can take any presentation and say whether the group is trivial at all.</p>
          <p>Since every presentation is the group of a space made from circles and discs, there is no algorithm that decides whether such a space is simply connected. In dimension four and above one can build closed manifolds with any given presentation, so these can’t be sorted by an algorithm either. For surfaces, and by the work after Perelman also for closed three-dimensional manifolds, it can be done.</p>
          <p>Forgetting the order of the letters gives a much weaker group that can always be computed. It is H<sub>1</sub>, as explained in <Link href="/algebraic-topology/homology" className={LINK}>Homology</Link>.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Take Out One Disc" try="Push the surface back to its rim and read the word on it." demo={<PushToTheRimDemo />} minHeight={950}>
        <Prose>
          Here is the same idea for whole surfaces. Take a small disc out of a surface and widen the gap. What is left shrinks on to the seams, which are a bunch of circles, and the edge of the disc becomes a word in them. So the group of the surface has one letter for each circle and a single rule. For the torus the word is <em>a b a</em><sup>−1</sup><em>b</em><sup>−1</sup>, for a surface with two handles it is <em>a b a</em><sup>−1</sup><em>b</em><sup>−1</sup><em>c d c</em><sup>−1</sup><em>d</em><sup>−1</sup>.
        </Prose>
        <TheoremProof kind="Theorem" name="Seifert and van Kampen" accent="rose" statement={<>Let X be the union of two open sets U and V, let U, V and their overlap all be path-connected, and let the base point lie in the overlap. Then π<sub>1</sub>(X) is made from all words in elements of π<sub>1</sub>(U) and π<sub>1</sub>(V), with one new rule: a loop in the overlap counts the same in U as in V.</>}>
          <p><em>Nothing is missing.</em> Take a loop in X. By compactness it can be cut into finitely many stretches, each inside U or inside V, with the cuts in the overlap. The overlap is path-connected, so from each cut there is a path in it to the base point. Walk there and back at each cut. This changes nothing and turns the loop into a product of loops, each in U or in V.</p>
          <p><em>No other rules are needed.</em> Suppose a product of such loops can be shrunk in X. The shrinking is a map from a square. Cut the square into small tiles, each of which goes into U or into V, shifted like bricks so that at most three meet in a point. Join the image of each such point to the base point by a path, inside the overlap or in every set in which the tiles there lie. Now push the path at the bottom of the square over one tile after another. Over a tile inside U the change is a rule of π<sub>1</sub>(U), and likewise for V. Between two tiles, a stretch in the overlap may have to be renamed from a loop of U to a loop of V, which is the new rule. In the end the word has become empty.</p>
        </TheoremProof>
        <Prose>
          The demand that the overlap is in one piece is needed. A circle is the union of two open arcs, each with no loops, and yet it has a loop. The overlap of the arcs is in two pieces.
        </Prose>
        <DeepDive title="Different numbers of handles, different groups" accentColor="rose">
          <p>The surface with <em>g</em> handles has 2<em>g</em> letters and one rule, in which every letter occurs once with each sign. Forget the order of letters, and the rule says nothing at all. What is left is ℤ<sup>2g</sup>. So surfaces with different numbers of handles have different groups, and none can be bent into another.</p>
          <p>For a disc glued to any space along a loop <em>w</em>, take U to be the space with a collar in the disc and V to be the inside of the disc. The overlap is a ring, its loop is <em>w</em> in U and trivial in V, and the theorem gives: the group of U with the rule <em>w</em> = 1. Balls of dimension three and above are glued along spheres with no loops of their own, so they leave π<sub>1</sub> alone.</p>
          <p>The theorem is due to Herbert Seifert and to Egbert van Kampen, whose paper appeared in 1933. For the complement of a knot it gives the rules read off at the crossings, as in <ModuleLink href="/knot-theory/the-knot-group">The Knot Group</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>In a network, loops are words with free cancelling, one letter for each edge outside a tree.</li>
          <li>Gluing a disc along a loop makes its word trivial, and does no more.</li>
          <li>If a space is the union of two open parts with a path-connected overlap, its group is glued from theirs.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <ModuleLink href="/topology/fundamental-group">The Fundamental Group</ModuleLink> for loops and how to multiply them, <ModuleLink href="/group-theory">Group Theory</ModuleLink> for groups from rules, and <Link href="/algebraic-topology/covering-spaces" className={LINK}>Covering Spaces</Link> for a way to see these groups at work.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
