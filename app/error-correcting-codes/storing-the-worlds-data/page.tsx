import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LoseSomeDisks } from '@/components/Codes/Storage/LoseSomeDisks';
import { RepairBill } from '@/components/Codes/Storage/RepairBill';
import { FountainBucket } from '@/components/Codes/Storage/FountainBucket';

export const metadata: Metadata = {
  title: 'Storing the World’s Data | Error-Correcting Codes | MathAtlas',
  description: 'Destroy disks and rebuild what was on them, compare the cost of copies, RAID, Reed–Solomon and local codes, and recover a photograph from a fountain of random mixtures.',
};

export default function StoringTheWorldsDataPage() {
  return (
    <CodesPageLayout slug="storing-the-worlds-data">
      <Opening title="Storing the World’s Data">
        Disks die. The storage company Backblaze publishes its records: 1,170 of its hard drives failed between July and September 2026, about thirteen a day in a fleet that ended the quarter at 369,682. A file kept on one disk would go with it, so each file is spread over many, with checks. This is error correction on its largest scale, and here the hard
        part is not surviving a failure but repairing it cheaply.
      </Opening>

      <Part
        title="Destroy Some Disks"
        intro="Your text is cut into bytes and dealt out over six data disks, with a few extra disks computed from them. Destroy any you like and see whether the rest can bring it back."
        demo={<LoseSomeDisks />}
        minHeight={960}
      >
        <Fact kind="Theorem" name="any k of n">
          A Reed–Solomon code can spread <em>k</em> disks of data over <em>n</em> = <em>k</em> + <em>m</em> disks so that any <em>k</em> of them give everything back. No scheme with <em>m</em> extra disks can survive more than <em>m</em> losses, so this is the best possible.
        </Fact>
        <Prose>
          The arithmetic is done in the field of 256 bytes from <Link href="/error-correcting-codes/clock-arithmetic-for-bytes" className={LINK}>Clock Arithmetic for Bytes</Link>. RAID 5 needs only its addition: the check disk is the XOR of the others.
        </Prose>
      </Part>

      <Part
        title="What a Repair Costs"
        intro="Almost every failure is a single disk. With Reed–Solomon, rebuilding one means reading many others in full, which clogs the network. Compare the schemes on space, traffic and safety."
        demo={<RepairBill />}
        minHeight={900}
      >
        <Drawer title="Codes made for repair">
          <p>
            Microsoft described its answer for the Azure cloud in 2012. Twelve blocks are split into two groups of six. Each group has its own check, and two more checks cover everything. A single lost block is rebuilt from the six others in its group. The total is 16 blocks for 12, or 1.33 times the data, and any
            three losses can be repaired. The demo uses the coefficients from that paper.
          </p>
          <p>
            Such codes are called locally repairable, and they raised a new mathematical question: how much safety must be given up in exchange for small groups? The answer is a formula that extends the Singleton bound. Another idea, regenerating codes, reads a little from many disks and not everything from a few.
          </p>
        </Drawer>
      </Part>

      <Part
        title="A Fountain of Data"
        intro="Suppose you send one file to a million listeners and each misses different parts. Do not resend anything. Send an endless spray of random mixtures, and let each listener fill a bucket."
        demo={<FountainBucket />}
        minHeight={860}
      >
        <Drawer title="From broadcasts to DNA">
          <p>
            Michael Luby devised these LT codes in 1998 and published them in 2002. The care is in how many blocks each drop mixes. Too few and some blocks are never touched, too many and nothing can be unlocked. A refined version, RaptorQ, is an internet standard (RFC 6330, 2011) that nearly always finishes with only
            a drop or two more than the minimum.
          </p>
          <p>
            In 2017 Yaniv Erlich and Dina Zielinski used a fountain code to store data in DNA. Each drop became a short strand, and drops whose letters would be hard to make or read were thrown away and replaced by others. They reported 215 million gigabytes per gram. Strands get lost at random, which is exactly
            what a fountain does not mind. Reading and writing DNA is still slow and costly, so for now it is a laboratory technique.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A failed disk is an erasure, which costs half as much to repair as an error in an unknown place.',
          'With m check disks, Reed–Solomon survives any m losses, and nothing can do better.',
          'Repair traffic matters as much as space, so large systems add checks over small groups.',
          'A fountain code has no fixed length: any sufficiently large collection of drops will do.',
        ]}
      >
        <Link href="/error-correcting-codes/reed-solomon" className={LINK}>Reed–Solomon Codes</Link> for the algebra, and <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for what is written on the disks.
        {' '}Drive figures: <a href="https://www.backblaze.com/cloud-storage/resources/hard-drive-test-data" className={LINK}>Backblaze Hard Drive Test Data</a>, Q3 2026.
      </Closing>
    </CodesPageLayout>
  );
}
