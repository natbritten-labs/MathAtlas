import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SevenHats } from '@/components/Codes/Disguise/SevenHats';
import { OneBadSample } from '@/components/Codes/Disguise/OneBadSample';
import { PoolTheCrowd } from '@/components/Codes/Disguise/PoolTheCrowd';
import { ErasedSudoku } from '@/components/Codes/Disguise/ErasedSudoku';

export const metadata: Metadata = {
  title: 'Codes in Disguise | Error-Correcting Codes | MathAtlas',
  description: 'Win a guessing game about hats seven times in eight, find a contaminated sample with four tests, choose the best group size for pooled testing, and solve a sudoku as an erasure code.',
};

export default function CodesInDisguisePage() {
  return (
    <CodesPageLayout slug="codes-and-other-maths">
      <Opening title="Codes in Disguise">
        A good code is a set of points spread out as evenly as possible. That turns out to be useful in places where nothing is being sent and nothing is damaged. Here the same ideas win a party game, save on laboratory tests, and explain what a sudoku solver is doing.
      </Opening>

      <Part
        title="The Seven Hats"
        intro="Seven players each get a blue or a gold hat at random. They see all the others but not their own. At a signal each names their own colour or passes. The team wins if someone is right and no one is wrong. They may agree a plan beforehand, but then say nothing."
        demo={<SevenHats />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="the best possible plan">
          With <em>n</em> = 2<sup><em>r</em></sup> − 1 players the best chance of winning is <em>n</em>/(<em>n</em> + 1), and the arrangements that lose are exactly the words of a perfect Hamming code.
        </Fact>
        <Drawer title="Where does the advantage come from?">
          <p>
            Each guess is right half of the time, whatever the plan. Over all 128 arrangements there must be as many wrong guesses as right ones, and no plan can change that. What a plan can choose is where they fall. In a winning round one player is right. In a losing round all seven are wrong together. Seven
            wins are paid for by one spectacular loss.
          </p>
          <p>
            For this to work every arrangement must be a losing one or be exactly one hat away from one. That is a perfect code, whose spheres of radius 1 fill the space without overlapping, as in{' '}
            <Link href="/error-correcting-codes/distance" className={LINK}>Keeping Words Apart</Link>. Todd Ebert introduced the puzzle in his doctoral thesis in 1998.
          </p>
        </Drawer>
      </Part>

      <Part
        title="One Bad Sample in Fifteen"
        intro="Fifteen samples, at most one of them contaminated. Testing each takes fifteen tests. Four are enough if you mix them cleverly, and all four can run at the same time."
        demo={<OneBadSample />}
        minHeight={800}
      >
        <Prose>
          Write each sample’s number in binary and put it into the tests where its digit is 1. The results then spell the number of the bad one, just as Hamming’s checks do in <Link href="/error-correcting-codes/parity-and-hamming" className={LINK}>Parity and Hamming’s Idea</Link>.
        </Prose>
      </Part>

      <Part
        title="Testing a Crowd"
        intro="When more than one person may be infected, a simpler plan works well. Test a group together. If the result is negative everyone is cleared at once. Choose the size of the groups."
        demo={<PoolTheCrowd />}
        minHeight={880}
      >
        <Prose>
          Robert Dorfman proposed this in 1943, when millions of American recruits were being tested for syphilis. The idea returned in 2020, when laboratories were short of tests for COVID-19.
        </Prose>
      </Part>

      <Part
        title="A Sudoku Is a Code"
        intro="The rules of sudoku allow very few of the possible grids. Those that are allowed are the codewords, and the empty cells of a puzzle are erasures. Erase what you like and see whether it can be decoded."
        demo={<ErasedSudoku />}
        minHeight={860}
      >
        <Prose>
          Filling in cells with a single choice is what the decoders of <Link href="/error-correcting-codes/codes-that-listen-to-each-other" className={LINK}>Codes That Listen to Each Other</Link> do with erasures, and it fails in the same way on the hardest full-size puzzles: one answer exists, but no single cell gives it
          away.
        </Prose>
        <Drawer title="How few clues can a sudoku have?">
          <p>
            For the 4 × 4 grid the answer is four, as you can check by trying to do better. For the usual 9 × 9 grid it is 17. Gary McGuire, Bastian Tugemann and Gilles Civario announced this in 2012 after a huge computer search through all 5.5 billion or so essentially different grids. None has a
            puzzle with 16 clues and only one answer.
          </p>
          <p>
            Deeper disguises exist. The Golay code with its 24-bit words leads to the densest packing of spheres in 24 dimensions, which you can explore in <ModuleLink href="/sphere-packing/e8-and-leech">E8 and the Leech Lattice</ModuleLink>, and to some of the strangest symmetries known, in{' '}
            <ModuleLink href="/simple-groups/sporadic-groups">Sporadic Groups</ModuleLink>.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A perfect code gathers all the wrong guesses of the hat game into as few arrangements as possible.',
          'A check matrix is a recipe for mixing samples: the results spell the address of the bad one.',
          'When few are infected, testing in groups saves most of the tests. When many are, it saves nothing.',
          'A puzzle with one solution is a damaged codeword that can still be repaired.',
        ]}
      >
        <Link href="/error-correcting-codes/distance" className={LINK}>Keeping Words Apart</Link> for perfect codes, and <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for the same question in ordinary space.
      </Closing>
    </CodesPageLayout>
  );
}
