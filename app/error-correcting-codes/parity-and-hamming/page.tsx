import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ParityGrid } from '@/components/Codes/Hamming/ParityGrid';
import { OwnCircles } from '@/components/Codes/Hamming/OwnCircles';
import { MemoryWord } from '@/components/Codes/Hamming/MemoryWord';

export const metadata: Metadata = {
  title: 'Parity and Hamming Codes | Error-Correcting Codes | MathAtlas',
  description: 'Find a flipped bit from the checks that fail, design Hamming’s code with three circles, and watch eight spare bits guard 64 bits of computer memory.',
};

export default function ParityAndHammingPage() {
  return (
    <CodesPageLayout slug="parity-and-hamming">
      <Opening title="Parity and Hamming’s Idea">
        In 1947 Richard Hamming ran his calculations on a Bell Labs relay computer at weekends, when nobody was there to restart it. The machine could notice an error, and when it did, it dropped the job. After losing a second weekend he
        asked: if the machine can tell that something is wrong, why can it not find the mistake and put it right?
      </Opening>

      <Part
        title="Where Two Failures Cross"
        intro="Add one bit to every row and column so that each holds an even number of ones. Flip a bit and one row and one column turn odd."
        demo={<ParityGrid />}
        minHeight={760}
      >
        <Prose>
          A single spare bit that makes a count even is called a <strong>parity check</strong>. One check can say that something is wrong. Several overlapping checks can say where.
        </Prose>
      </Part>

      <Part
        title="No Two Bits Alike"
        intro="The grid is wasteful: 11 checks for 25 bits. Hamming asked for the fewest checks that still tell every flip apart. Here are three circles, each with a check. Place the four message bits so that each breaks a different set of circles."
        demo={<OwnCircles />}
        minHeight={960}
      >
        <Fact kind="Key result" name="Hamming, 1950">
          With <em>r</em> checks there are 2<sup><em>r</em></sup> patterns of failure. One must mean “all is well”, so at most 2<sup><em>r</em></sup> − 1 bits can be told apart, checks included. Hamming’s codes reach this limit: 3 checks guard 7
          bits, 4 guard 15, and 10 guard 1,023.
        </Fact>
        <Drawer title="The trick of numbering">
          <p>
            Number the places 1, 2, 3 and so on in binary. Let the first check cover every place whose last binary digit is 1, the second every place whose second-last digit is 1, and so on. If place 6 flips, and 6 is 110 in binary, then the checks for the
            digits worth 4 and 2 fail and the check for the units passes. The failures spell 110.
          </p>
          <p>
            Places 1, 2, 4, 8 and so on belong to exactly one check each, so they are the natural homes for the check bits themselves. Every other place is free for data. Nothing has to be looked up: the pattern of failure <em>is</em> the address.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Eight Spare Bits in Your Computer’s Memory"
        intro="Stretch the idea to 64 bits of data, add one more check over everything, and you have the scheme used to protect server memory. Store eight letters and strike them."
        demo={<MemoryWord />}
        minHeight={1000}
      >
        <Prose>
          The extra check does not repair anything more. It separates one flip, which can be repaired, from two, which can only be reported. That distinction between correcting and detecting runs through{' '}
          <Link href="/error-correcting-codes/distance" className={LINK}>Keeping Words Apart</Link>.
        </Prose>
      </Part>

      <Closing
        points={[
          'A parity check makes a count of ones even. A flip makes it odd.',
          'If every bit lies in a different combination of checks, the checks that fail identify the bit that flipped.',
          'The number of checks grows very slowly: each new check roughly doubles the length that can be guarded.',
          'Past its limit a decoder can do harm. Three flips in a memory word are usually “repaired” into something worse.',
        ]}
      >
        <ModuleLink href="/information-theory/error-correction">Error Correction</ModuleLink> for another set of Hamming’s circles, and{' '}
        <ModuleLink href="/how-computers-work/memory">Memory</ModuleLink> for how the bits are stored in the first place.
      </Closing>
    </CodesPageLayout>
  );
}
