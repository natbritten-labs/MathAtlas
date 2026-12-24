import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DetectOrCorrect } from '@/components/Codes/Distance/DetectOrCorrect';
import { CodePacker } from '@/components/Codes/Distance/CodePacker';
import { PerfectMap } from '@/components/Codes/Distance/PerfectMap';

export const metadata: Metadata = {
  title: 'Hamming Distance and Perfect Codes | Error-Correcting Codes | MathAtlas',
  description: 'Why codewords must differ in many places. Trade repairing against refusing, pack words by hand, and hunt for the rare perfect codes that waste nothing.',
};

export default function DistancePage() {
  return (
    <CodesPageLayout slug="distance">
      <Opening title="Keeping Words Apart">
        Pilots say “alpha” and “bravo” because “A” and “B” sound alike over a bad radio. A code does the same with strings of bits: it uses only a few of the possible words, chosen so that no small accident turns one into another. The number of places
        in which two words differ is the <strong>distance</strong> between them.
      </Opening>

      <Part
        title="Repair or Refuse?"
        intro="Two codewords stand some distance apart, and a damaged word lands between them. How close must it be before you dare to repair it?"
        demo={<DetectOrCorrect />}
        minHeight={860}
      >
        <Fact kind="Key result">
          A code whose words are at least <em>d</em> apart can repair every pattern of up to <em>t</em> flips and also notice every pattern of up to <em>s</em> flips, where <em>s</em> ≥ <em>t</em>, exactly when <em>t</em> + <em>s</em> + 1 ≤ <em>d</em>.
        </Fact>
        <Prose>
          A phone call would rather have a guess than silence. A bank would rather be asked again. The same code serves both; what changes is how much of its distance is spent on repairing. If the place of the damage is already known, as with a missing
          disk or a smudged square, the word is <em>erased</em> rather than wrong there, and a code can fill in up to <em>d</em> − 1 such places. That is twice as many as it can find and repair.
        </Prose>
      </Part>

      <Part
        title="Pack the Words Yourself"
        intro="Here is every word of a given length. Choose as many as you can while keeping them all far apart."
        demo={<CodePacker />}
        minHeight={760}
      >
        <Prose>
          Choosing well by hand is hard, and a computer’s search soon becomes hopeless too: there are over a million words of 20 bits. The way out is to choose words by a rule, so that they are far apart by design.
        </Prose>
      </Part>

      <Part
        title="Codes That Waste Nothing"
        intro="Draw a sphere around each codeword containing everything it can be repaired from. Could the spheres fill the whole space, with no word left out? Such a code is called perfect. This map shows where the numbers allow it."
        demo={<PerfectMap />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Tietäväinen; Zinoviev and Leontiev, 1973">
          Apart from codes with a single word or the whole space, the perfect binary codes are the repetition codes of odd length, codes with the lengths and sizes of Hamming’s, and Golay’s code of length 23.
        </Fact>
        <Drawer title="Why length 90 fails">
          <p>
            Suppose there were a perfect code of length 90 repairing two flips, containing the word of all zeros. Its words are at least 5 apart. Look at the words of weight 3 that begin with two ones. There are 88 of them, one for each place of the third one.
          </p>
          <p>
            Each must lie within distance 2 of some codeword, and that codeword must have weight exactly 5 and cover all three of its ones. A codeword of weight 5 that starts with two ones covers three of the 88, one for each of its other ones. No word is covered
            twice, so the 88 would split into groups of three. But 88 does not divide by 3.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Distance counts the places where two words differ, and the smallest distance in a code decides what it can promise.',
          'Distance can be spent on repairing errors, on noticing them, or on a mixture.',
          'Filling in a known gap costs one unit of distance; finding and repairing an unknown error costs two.',
          'Perfect codes are rare, and good codes do not need to be perfect.',
        ]}
      >
        <ModuleLink href="/sphere-packing/codes-and-spheres">Codes and Spheres</ModuleLink> in Sphere Packing for Golay’s code and its link with packings in 24 dimensions, and{' '}
        <Link href="/error-correcting-codes/linear-codes" className={LINK}>Linear Codes</Link> for how to find words that are far apart without searching.
      </Closing>
    </CodesPageLayout>
  );
}
