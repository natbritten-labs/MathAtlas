import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChosenTurns } from '@/components/GroupTheory/CubePuzzle/ChosenTurns';
import { CommutatorLab } from '@/components/GroupTheory/CubePuzzle/CommutatorLab';
import { CubePuzzle } from '@/components/GroupTheory/CubePuzzle/CubePuzzle';
import { TakenApart } from '@/components/GroupTheory/CubePuzzle/TakenApart';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function TheCubePuzzlePage() {
  return (
    <GroupTheoryPageLayout slug="the-cube-puzzle">
      <Opening title="The Cube Puzzle">
        The puzzle that Ernő Rubik devised in 1974 is a group you can hold. Its elements are the ways to rearrange the coloured stickers by turning faces, and there are more than forty-three quintillion of them. Everything that makes it hard, and everything that makes it solvable, is group theory.
      </Opening>

      <Part title="Turn It" intro="Drag a sticker near an edge of the cube and its layer follows. Drag a middle one, or the space outside, to look round it. Scramble the cube as badly as you like, then have it solved." demo={<CubePuzzle />} minHeight={1000}>
        <Fact kind="Convention">
          U, D, L, R, F and B turn the top, bottom, left, right, front and back a quarter clockwise, as seen from outside that face. A dash means the other way, and a 2 means twice. Sequences are read from left to right.
        </Fact>
        <Prose>
          The solver uses Herbert Kociemba’s two-phase method of 1992. It looks for a short answer quickly and does not prove that nothing shorter exists. In 2010 Tomas Rokicki, Kociemba, Morley Davidson and John Dethridge showed that every position can be solved in 20 turns or fewer, counting a half-turn as one, and that some need all 20.
        </Prose>
        <Prose>Rubik’s Cube is a trademark of its owner, who has no connection with this page.</Prose>
      </Part>

      <Part title="Moves That Hardly Do Anything" intro="Do x, do y, undo x, undo y. If x and y nearly commute, almost everything goes back where it was. The arrows show what did not." demo={<CommutatorLab />} minHeight={1000}>
        <Fact kind="Definition">
          The <strong>commutator</strong> of <em>x</em> and <em>y</em> is <em>xyx</em><sup>−1</sup><em>y</em><sup>−1</sup>. It is the identity exactly when <em>x</em> and <em>y</em> commute.
        </Fact>
        <Prose>
          This is the key to solving by hand. Late in a solution you need moves that change three pieces and spare the rest, and commutators supply them. To reach other pieces, set up first and undo it afterwards. That is <LessonLink slug="conjugacy">conjugation</LessonLink>, and it keeps the pattern of cycles.
        </Prose>
      </Part>

      <Part title="How Far Can These Turns Reach?" intro="Allow some of the turns and forbid others. The number of positions is worked out exactly, on the spot." demo={<ChosenTurns />} minHeight={1000}>
        <Drawer title="Counting without listing">
          <p>
            Fix your eye on one piece. The allowed turns can take it to some number of places, say 24. The sequences that bring it back home form a subgroup, and by <LessonLink slug="subgroups-and-cosets">Lagrange’s theorem</LessonLink> the group is 24 times as large as that subgroup.
          </p>
          <p>
            Now fix a second piece and ask the same of the subgroup, and carry on until nothing can move. The order is the product of the numbers you met on the way:
          </p>
          <Formula>
            order = 24 × 21 × 18 × 15 × …
          </Formula>
          <p>
            The hard part is finding moves that generate each subgroup in the chain. Charles Sims gave a way to do it around 1970, and this demo uses Donald Knuth’s version of it.
          </p>
        </Drawer>
      </Part>

      <Part title="Take It Apart" intro="Tap a piece to hold it. Then twist it, or tap another to exchange the two, as if you had pulled the cube to pieces." demo={<TakenApart />} minHeight={1000}>
        <Fact name="what turns cannot change">
          Every turn keeps three things: the total twist of the corners (in thirds of a turn), whether the number of flipped edges is even, and whether the pieces are an even number of swaps from home. So a cube put together at random can be solved one time in 3 × 2 × 2 = 12.
        </Fact>
        <Prose>
          The third of these is the same obstacle that stops the sliding tiles in <LessonLink slug="permutations-and-shuffles">Permutations and Shuffles</LessonLink>. The twelve boxes are the cosets of the group of the cube inside the larger group of all reassemblies.
        </Prose>
      </Part>

      <Closing
        points={[
          'The positions of the cube form a group, generated by six quarter-turns.',
          'A commutator of two moves that nearly commute disturbs only a few pieces.',
          'The exact order of the group comes from fixing one piece after another.',
          'Pull the cube to pieces and put it back at random, and turns can solve it one time in twelve.',
        ]}
      >
        <ModuleLink href="/symmetry">Symmetry</ModuleLink> and <ModuleLink href="/simple-groups/alternating-groups">Alternating Groups</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
