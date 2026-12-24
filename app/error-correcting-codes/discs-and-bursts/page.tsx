import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ShuffleGrid } from '@/components/Codes/Discs/ShuffleGrid';
import { ScratchTheDisc } from '@/components/Codes/Discs/ScratchTheDisc';
import { DrilledHole } from '@/components/Codes/Discs/DrilledHole';

export const metadata: Metadata = {
  title: 'Scratched Discs and Burst Errors | Error-Correcting Codes | MathAtlas',
  description: 'How a scratched CD still plays. Shuffle data so that damage spreads thinly, run the disc’s own interleaved Reed–Solomon code, and drill a hole in the music.',
};

export default function DiscsAndBurstsPage() {
  return (
    <CodesPageLayout slug="discs-and-bursts">
      <Opening title="Discs and Bursts">
        Codes like their errors rare and scattered. Real damage is neither. A scratch on a disc or a thumbprint on a lens ruins thousands of bits in a row and leaves the rest untouched. The remedy is almost embarrassingly simple: shuffle the data before recording it, and
        unshuffle it afterwards, so that one great wound becomes many small ones.
      </Opening>

      <Part
        title="Deal It Out Like Cards"
        intro="Six short codewords are recorded one after another, and something ruins a stretch of the track. Then shuffle: record the first letter of every word, then the second of every word, and so on."
        demo={<ShuffleGrid />}
        minHeight={900}
      >
        <Fact kind="Key result">
          If <em>m</em> codewords are interleaved and each can repair <em>t</em> errors, then any clump of up to <em>m</em> × <em>t</em> damaged symbols can be repaired, with no extra check symbols at all.
        </Fact>
      </Part>

      <Part
        title="Scratch a Compact Disc"
        intro="The compact disc, designed by Philips and Sony around 1980, uses two Reed–Solomon codes with a shuffle between them. Make the scratch longer and listen with your eyes."
        demo={<ScratchTheDisc />}
        minHeight={860}
      >
        <Drawer title="Two codes that share the work">
          <p>
            Music comes in frames of 24 bytes. The outer code adds 4 check bytes, making 28. Each of the 28 is then delayed by a different amount, 4 frames more than the last, so one frame ends up spread over 109. The inner code adds 4 more checks to each row that results, and those 32 bytes go on
            the disc.
          </p>
          <p>
            In playback the inner code goes first. It mends the odd wrong byte. When it meets a scratch it cannot mend anything, but it can tell, and it marks the whole row as unreliable. The shuffle is undone, and the marks scatter: each outer codeword receives a few bytes that are marked as bad.
            Known gaps cost half as much as unknown errors, so 4 check bytes fill 4 of them. With a step of 4 frames that comes to 16 frames in a row: about 4,000 bits of music and checks, on 2.8 millimetres of track. The figure usually quoted, 2.5 millimetres, is a little more cautious.
          </p>
          <p>
            Beyond that the disc relies on the ear. Even-numbered and odd-numbered samples are recorded far apart, so a long scratch usually leaves every lost sample with two good neighbours.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Drill a Hole"
        intro="Now for real violence. A hole cuts right through thousands of turns of the track. But each turn only loses the short stretch that crosses the hole."
        demo={<DrilledHole />}
        minHeight={940}
      >
        <Prose>
          Hard disks, digital television and QR codes all shuffle for the same reason. In a QR code the bytes are dealt out among the blocks, as you can see in <Link href="/error-correcting-codes/inside-a-qr-code" className={LINK}>Inside a QR Code</Link>.
        </Prose>
      </Part>

      <Closing
        points={[
          'Interleaving turns one long burst into many small errors, and it costs waiting time instead of space.',
          'On a compact disc an inner code finds the damage and an outer code, on shuffled data, fills it in.',
          'About 2.8 millimetres of track can be lost and restored exactly. Longer gaps are disguised, and still longer ones are silenced.',
          'Concealing an error is not the same as correcting it. A disc holding a computer program cannot guess, so data discs add another layer of checks.',
        ]}
      >
        <ModuleLink href="/fourier/sampling-and-aliasing">Sampling and Aliasing</ModuleLink> for why 44,100 samples a second are enough for music, and{' '}
        <Link href="/error-correcting-codes/reed-solomon" className={LINK}>Reed–Solomon Codes</Link> for the codes on the disc.
      </Closing>
    </CodesPageLayout>
  );
}
