import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { BijectionStage } from '@/components/Combinatorics/Catalan/BijectionStage';
import { ReflectThePath } from '@/components/Combinatorics/Catalan/ReflectThePath';
import { Associahedron } from '@/components/Combinatorics/Catalan/Associahedron';

export default function CatalanNumbersPage() {
  return (
    <CombinatoricsPageLayout slug="catalan-numbers">
      <Opening title="Catalan Numbers">
        1, 2, 5, 14, 42, 132, 429. The same numbers count mountain paths, cut polygons, brackets, trees and people shaking hands across a table. That is no accident: these are one kind of object, seen from different sides.
      </Opening>

      <DemoSection title="One Object, Seven Costumes" try="Pull the large picture about and watch the small ones follow. Then tap a small one and carry on from there." demo={<BijectionStage />} minHeight={1000}>
        <Prose>
          Each small picture is worked out from the large one by a fixed rule that can be run backwards. A rule of that kind is a bijection, and it proves that two collections have the same size without counting either. Read the path from its start: up means open a bracket,
          let a car into the siding, or put the next number in the top row. Down means close one, let the last car out, or use the bottom row.
        </Prose>
        <Prose>
          The tree comes from the brackets. Any word can be split in one way as ( first part ) second part, and that split is a node with two branches. The polygon does the same with the triangle on its bottom side. Euler was counting cut polygons in 1751, and Eugène Catalan
          brackets in 1838; Richard Stanley’s book of 2015 lists 214 families with these counts.
        </Prose>
      </DemoSection>

      <DemoSection title="The Reflection" try="Drag the corners of the route until it crosses the diagonal, and see where the blue copy ends." demo={<ReflectThePath />} minHeight={1000}>
        <Result
          name="the Catalan formula"
          proof={
            <>
              <p>
                Turn a mountain path into a route of n steps right and n up that stays below the diagonal. There are C(2n, n) routes in all, and we subtract the bad ones. A bad route touches the line one step above the diagonal. Reflect everything after the first touch in
                that line. The rest of the route had one more step right than up, and now it has one more up than right, so the route ends at (n − 1, n + 1).
              </p>
              <p>
                That corner lies beyond the line, so every route to it must touch the line, and reflecting after the first touch turns it back into a bad route. The bad routes and the routes to that corner are therefore equally many: C(2n, n + 1).
              </p>
            </>
          }
        >
          The number of routes that never rise above the diagonal is C(2n, n) − C(2n, n + 1) = C(2n, n) / (n + 1).
        </Result>
        <Prose>
          The trick carries the name of Désiré André, who settled a question about vote counting in 1887. His own argument was a different one, and the reflection was added by later writers. It is still the shortest way there.
        </Prose>
      </DemoSection>

      <DemoSection title="A Solid Made of Brackets" try="Tap a cut in the hexagon to flip it, and follow the yellow ball. Can you visit all fourteen corners?" demo={<Associahedron />} minHeight={900}>
        <Prose>
          Flipping one cut of a triangulated hexagon gives another. Make each of the 14 triangulations a corner and each flip an edge, and the result closes up into a solid with six pentagons and three four-sided faces: the associahedron. In the language of products, an
          edge moves one pair of brackets, turning (xy)z into x(yz).
        </Prose>
        <Drawer title="From brackets to the shape of space">
          <p>
            Dov Tamari studied the order on bracketings in his thesis of 1951, and Jim Stasheff met the same cell complex in 1963 while asking when a multiplication on a space is associative up to continuous change. Whether the corners could be placed to give an honest flat-faced
            solid was settled later. The simple whole-number coordinates used here are Jean-Louis Loday’s, from 2004: for each node of the tree, the leaves on one side times the leaves on the other.
          </p>
          <p>
            How many flips can it take to get from one triangulation of a polygon to another? Daniel Sleator, Robert Tarjan and William Thurston showed in 1988, with hyperbolic geometry, that 2n − 10 are needed at worst for very large polygons of n corners. Lionel Pournin
            proved in 2014 that this holds for every n above 12.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'A bijection shows that two collections have the same size without counting either of them.',
          'The Catalan numbers are C(2n, n) / (n + 1), and they grow a little more slowly than 4ⁿ.',
          'Subtracting the bad cases works well when a reflection matches them with something easy to count.',
          'Flips connect all triangulations of a polygon, and for the hexagon they are the edges of a solid.',
        ]}
      >
        <ModuleLink href="/data-structures/counting-trees">Counting Trees</ModuleLink> for search trees and their rotations, <LessonLink slug="generating-functions">Generating Functions</LessonLink> for the square root behind these numbers, and{' '}
        <LessonLink slug="young-tableaux-and-growing-shapes">Young Tableaux</LessonLink> for tables with more than two rows.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
