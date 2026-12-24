import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GeneratorBuilder } from '@/components/Codes/Linear/GeneratorBuilder';
import { SyndromeTable } from '@/components/Codes/Linear/SyndromeTable';
import { WeightCounts } from '@/components/Codes/Linear/WeightCounts';

export const metadata: Metadata = {
  title: 'Linear Codes and Syndromes | Error-Correcting Codes | MathAtlas',
  description: 'Build a whole code from a few rows of bits, fill in a syndrome decoding table by experiment, and predict undetected errors by counting weights.',
};

export default function LinearCodesPage() {
  return (
    <CodesPageLayout slug="linear-codes">
      <Opening title="Linear Codes">
        A code with a trillion words cannot be stored as a list. Fortunately it need not be. If the sum of any two codewords is again a codeword, then a few rows of bits describe all of them, and a few checks recognise them. Codes like that are called <strong>linear</strong>, and
        most codes in daily use are of this kind.
      </Opening>

      <Part
        title="A Few Rows Make a Code"
        intro="Each message bit switches one row on or off, and the codeword is the sum of the rows that are on. Edit the rows and try to make every codeword heavy."
        demo={<GeneratorBuilder />}
        minHeight={840}
      >
        <Fact kind="Key result">
          In a linear code, the smallest distance between two codewords equals the smallest number of ones in a codeword other than zero.
        </Fact>
        <Prose>
          The reason fits in a line. Two codewords differ exactly where their sum has a one, and their sum is itself a codeword. So instead of comparing every pair, you weigh each word once.
        </Prose>
      </Part>

      <Part
        title="Learn the Damage by Experiment"
        intro="The receiver works out each check and writes down which ones fail. That pattern is called the syndrome, as in medicine. Make some damage, see the symptoms, and build up a table of diagnoses."
        demo={<SyndromeTable />}
        minHeight={840}
      >
        <Drawer title="Why the message does not matter">
          <p>
            Every codeword passes every check, so its own contribution to each check is zero. A received word is a codeword plus some damage, and the checks simply add. What is left is the effect of the damage alone. The decoder can diagnose the damage without
            knowing the message, just as a spelling mistake can sometimes be recognised in a language you cannot read.
          </p>
          <p>
            In the language of matrices, the rows of the first demo form a generator matrix <em>G</em>, the checks form a matrix <em>H</em>, and every row of <em>G</em> is sent to zero by <em>H</em>. The code is the null space of <em>H</em>, over a field with only two
            numbers.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Weigh the Words, Know the Risk"
        intro="Some damage can never be noticed: damage that turns one codeword into another. Counting the codewords of each weight tells you exactly how often that happens."
        demo={<WeightCounts />}
        minHeight={1000}
      >
        <Prose>
          Jessie MacWilliams proved in the early 1960s that the counts for a code determine the counts for its checks, and the other way round. For a long code with few checks, that turns an impossible count into a small one.
        </Prose>
      </Part>

      <Closing
        points={[
          'A linear code is every sum of a few rows. Describing it takes a small table, however many words it has.',
          'Its distance is the weight of its lightest nonzero word.',
          'The syndrome depends only on the damage, not on the message. A decoder looks up the lightest damage that fits.',
          'The table doubles in size with every extra check, so long codes need cleverer decoders than a lookup.',
        ]}
      >
        <ModuleLink href="/linear-algebra/rank-and-null-space">Rank and Null Space</ModuleLink> for the same ideas over ordinary numbers, and{' '}
        <Link href="/error-correcting-codes/reed-solomon" className={LINK}>Reed–Solomon Codes</Link> for a linear code whose damage can be found by algebra instead of a table.
      </Closing>
    </CodesPageLayout>
  );
}
