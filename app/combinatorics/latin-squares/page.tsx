import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { OfficerPuzzle } from '@/components/Combinatorics/Latin/OfficerPuzzle';
import { RowByRow } from '@/components/Combinatorics/Latin/RowByRow';
import { SudokuCounter } from '@/components/Combinatorics/Latin/SudokuCounter';

export default function LatinSquaresPage() {
  return (
    <CombinatoricsPageLayout slug="latin-squares">
      <Opening title="Latin Squares">
        Fill a square with symbols so that each appears once in every row and once in every column. That is a Latin square, and a finished sudoku is one with an extra rule. Making them is easy and counting them is hard. Laying two of them on each other led Euler to a guess that stood for 177
        years before it fell.
      </Opening>

      <DemoSection title="Thirty-Six Officers" try="Drag officers to swap them until no line has a rank or a regiment twice. Try 4 × 4 or 5 × 5 as well." demo={<OfficerPuzzle />} minHeight={960}>
        <Prose>
          Six regiments each send six officers of six different ranks. Can the thirty-six stand in a square so that every row and column has each rank and each regiment? Leonhard Euler wrote about this in 1782. The ranks must form a Latin square and so must the regiments, and laid on each other
          the two must show every pair once. Such squares are called orthogonal.
        </Prose>
        <Prose>
          Euler could make a pair for every odd size and every multiple of 4. He was convinced that 6 is impossible, and he guessed the same for 10, 14, 18 and so on. Gaston Tarry confirmed the case of 6 in 1901 by working through all the cases.
        </Prose>
        <Result name="Bose, Shrikhande and Parker, 1960">Orthogonal pairs of Latin squares exist for every size except 2 and 6.</Result>
        <Drawer title="More than two squares at once">
          <p>
            How many squares of size n can be orthogonal to each other, all in pairs? At most n − 1. When that number is reached, the squares amount to a <LessonLink slug="designs-and-finite-planes">projective plane</LessonLink> of order n. For size 10 there is no such plane, so 9 is out of reach.
            Pairs exist. Whether there are three squares of size 10, each orthogonal to the other two, is open as of December 2026, in spite of long computer searches.
          </p>
          <p>
            The officers found a way out in 2022. If they are allowed to be in quantum superpositions, with ranks and regiments entangled, then all thirty-six can be placed. Suhail Ahmad Rather and colleagues found such an arrangement, which gives a code for protecting quantum information.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Row by Row Without Regret" try="Pull lines from columns to symbols to fill the next row. Try to get stuck, then clear the row and see that there was a way." demo={<RowByRow />} minHeight={920}>
        <Prose>
          Fill a square from the top down. Could you finish a few rows, all in order, and find that no next row fits? You can spoil a single row by careless choices. But full rows never block you.
        </Prose>
        <Result
          name="Hall, 1945"
          proof={
            <>
              <p>
                Suppose r rows are full. Join each column to the n − r symbols it does not have yet. Each symbol has been used r times, in r different columns, so it is joined to n − r columns. To fill the next row, every column needs a partner of its own.
              </p>
              <p>
                Philip Hall’s marriage theorem of 1935 says that this works if any k columns are joined to at least k symbols between them. Take k columns. Their lines number k(n − r), and a symbol can take in at most n − r of these. So at least k symbols are needed to receive them all.
              </p>
            </>
          }
        >
          If the first r rows of an n × n square are filled so that no symbol repeats in a row or column, then the rest can always be filled in to give a Latin square.
        </Result>
        <Prose>
          The statement about Latin squares is due to Marshall Hall, no relation of Philip. Fillings that are not in full rows are another matter: a few badly placed symbols can already make a square impossible to finish.
        </Prose>
      </DemoSection>

      <DemoSection title="How Many Ways to Finish?" try="Put in a digit or take one away, and watch the number of solutions." demo={<SudokuCounter />} minHeight={960}>
        <Prose>
          The number of Latin squares grows wildly: 12 of size 3, 576 of size 4, 161,280 of size 5. The exact number is known only up to size 11, where Brendan McKay and Ian Wanless found it in 2005. It has 48 digits.
        </Prose>
        <Prose>
          Sudoku adds nine boxes to a square of size 9. Bertram Felgenhauer and Frazer Jarvis counted the grids in 2005: 6,670,903,752,021,072,936,960. Many of them differ only by renaming digits, swapping rows within a band, turning the grid and the like. Ed Russell and Frazer Jarvis used the{' '}
          <LessonLink slug="counting-up-to-symmetry">counting lemma for symmetries</LessonLink> to find that 5,472,730,538 are really different.
        </Prose>
        <Prose>
          What is the smallest number of digits that can determine a grid? There are many puzzles with 17. In 2012 Gary McGuire, Bastian Tugemann and Gilles Civario went through all the grids with a computer and found that 16 are never enough.
        </Prose>
        <Drawer title="A diagonal through every square?">
          <p>
            In a Latin square of size n, choose n cells with no two in the same row, in the same column or with the same symbol. This is called a transversal. Herbert Ryser conjectured in 1967 that every square of odd size has one, and Richard Brualdi and Sherman Stein that every square has at
            least n − 1 such cells.
          </p>
          <p>
            Richard Montgomery announced in 2023 that n − 1 cells can always be found once n is large, which is the best possible for even sizes. As of December 2026 the paper is a preprint, and Ryser’s conjecture for odd sizes is open.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'Two Latin squares are orthogonal when, laid on each other, they show every pair of symbols once. Only sizes 2 and 6 have no such pair.',
          'A Latin square can be filled row by row, and full rows never lead to a dead end.',
          'Hall’s theorem: partners can be found for all unless some group has too few candidates between them.',
          'Exact counts are known only up to size 11.',
        ]}
      >
        <LessonLink slug="designs-and-finite-planes">Designs and Finite Planes</LessonLink>, <LessonLink slug="permutations">Permutations</LessonLink>, since every row is one, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for matchings.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
