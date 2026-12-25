import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { AztecDiamond } from '@/components/Combinatorics/Tilings/AztecDiamond';
import { StackedBoxes } from '@/components/Combinatorics/Tilings/StackedBoxes';
import { KasteleynBoard } from '@/components/Combinatorics/Tilings/KasteleynBoard';

export default function TilingsPage() {
  return (
    <CombinatoricsPageLayout slug="tilings">
      <Opening title="Random Tilings">
        Cover a region with dominoes, choosing blindly among all the ways to do it. You would expect a mess. Instead order appears by itself: whole corners in which every tile points the same way, and a sharp curve between them and the chaos inside.
      </Opening>

      <DemoSection title="The Arctic Circle" try="Let the diamond grow, and watch the first steps slowly. Then turn a pair of dominoes yourself." demo={<AztecDiamond />} minHeight={1120}>
        <Result name="Elkies, Kuperberg, Larsen and Propp, 1992">
          The Aztec diamond of order n has exactly 2<sup>n(n+1)/2</sup> tilings by dominoes.
        </Result>
        <Prose>
          Domino shuffling proves this formula and at the same time builds a random tiling with perfectly equal chances. In each step from order n to order n + 1, the new pairs outnumber the pairs that vanish by n + 1. Every pair is one coin toss, and that is where the exponent comes from.
        </Prose>
        <Prose>
          William Jockusch, James Propp and Peter Shor proved in 1998 that the edge of the frozen corners tends to a circle, which they called arctic. Near its edge, the boundary wobbles by an amount that follows the same law as the largest eigenvalue of a{' '}
          <ModuleLink href="/random-matrix">random matrix</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Boxes in a Corner" try="Tap to add boxes. Then switch to flat tiles and make yourself see a hexagon." demo={<StackedBoxes />} minHeight={1080}>
        <Prose>
          Stack boxes in the corner of a room so that none has a gap behind it or below it. Look at the drawing long enough and the depth drops away: it is a hexagon covered with lozenges in three directions. Every tiling is a stack and every stack is a tiling.
        </Prose>
        <Formula>
          number of stacks = product of
          <br />
          (i + j + k − 1) / (i + j + k − 2)
          <br />
          for all places (i, j, k) in the room
        </Formula>
        <Prose>
          Percy MacMahon found this product early in the twentieth century. For a room of 6 by 6 by 6 it already gives 1,478,619,421,136. The random stacks here are drawn by a method of James Propp and David Wilson that runs two extreme rooms, one empty and one full, through the same
          random moves until they agree. When they do, the result is exactly fair and not just nearly so.
        </Prose>
      </DemoSection>

      <DemoSection title="Counting With One Determinant" try="Cut squares out of the board, or start from a ready-made shape. Move over a domino to find it in the matrix." demo={<KasteleynBoard />} minHeight={1000}>
        <Prose>
          A chessboard can be covered with dominoes in 12,988,816 ways. The Dutch physicist Pieter Kasteleyn, and independently Harold Temperley and Michael Fisher, found out in 1961 how to get such numbers without listing anything: write a table with a row for each dark square, a
          column for each light one and ±1 where they touch, and take its determinant.
        </Prose>
        <Drawer title="Why the signs work">
          <p>
            A determinant adds up all ways to choose one entry from each row and column, each with the sign of a permutation. For this table such a choice is a tiling. Two tilings can be changed into each other by turning pairs of dominoes in a two-by-two block, as long as the region
            has no holes, and every turn swaps two columns, which flips the sign.
          </p>
          <p>
            Kasteleyn’s minus signs flip it back. In each two-by-two block exactly one or three of the four entries are −1, so a turn also changes the product of the entries. The two changes cancel, all tilings count with the same sign, and the determinant counts them.
          </p>
        </Drawer>
        <Drawer title="The formula for a rectangle">
          <p>
            For an m by n board Kasteleyn even found the determinant in closed form, as a product of the numbers 4 cos²(πj/(m + 1)) + 4 cos²(πk/(n + 1)) over about a quarter of all pairs j and k. A product of cosines gives 12,988,816 exactly. For large boards each square
            contributes a factor of about e<sup>G/π</sup> = 1.3385, where G = 0.9159… is Catalan’s constant.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'Random tilings of some shapes freeze near the corners, with a sharp curve between order and disorder.',
          'Stacks of boxes and lozenge tilings of a hexagon are the same objects.',
          'With the right signs, a determinant counts the domino tilings of any region without holes.',
          'A fair sample from an enormous set can be made without ever listing the set.',
        ]}
      >
        <LessonLink slug="paths-and-determinants">Paths and Determinants</LessonLink> for the paths hidden in every stack of boxes, <ModuleLink href="/aperiodic">Aperiodic Tilings</ModuleLink> for tiles that never repeat, and{' '}
        <ModuleLink href="/random-matrix">Random Matrix Theory</ModuleLink> for the law at the edge.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
