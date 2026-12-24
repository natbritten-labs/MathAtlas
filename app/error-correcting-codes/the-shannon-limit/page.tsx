import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CodesAtTheWall } from '@/components/Codes/Shannon/CodesAtTheWall';
import { RandomBooks } from '@/components/Codes/Shannon/RandomBooks';
import { ClosingTheGap } from '@/components/Codes/Shannon/ClosingTheGap';

export const metadata: Metadata = {
  title: 'The Shannon Limit | Error-Correcting Codes | MathAtlas',
  description: 'Plot real codes against the limit Shannon found in 1948, toss coins to make random codes that work, and see how codes closed the gap over half a century.',
};

export default function TheShannonLimitPage() {
  return (
    <CodesPageLayout slug="the-shannon-limit">
      <Opening title="The Shannon Limit">
        In 1948, before anyone had a good code, Claude Shannon worked out how good a code could ever be. Every noisy line has a speed limit. Below it messages can be made as reliable as you like without going any slower. Above it nothing helps. He proved that good codes exist and gave no usable
        example. It took 45 years to find one.
      </Opening>

      <Part
        title="Codes in Front of a Wall"
        intro="Each dot is a real code: how much of the line it leaves for data, and how much noise it can bear. The curve is Shannon’s limit. Demand more reliability and watch the dots retreat."
        demo={<CodesAtTheWall />}
        minHeight={880}
      >
        <Fact kind="Theorem" name="Shannon, 1948">
          If each bit flips with chance <em>p</em>, reliable codes exist at every rate below 1 − <em>H</em>(<em>p</em>) and at none above it, where <em>H</em>(<em>p</em>) = −<em>p</em> log₂ <em>p</em> − (1 − <em>p</em>) log₂(1 − <em>p</em>).
        </Fact>
        <Prose>
          The proof is explored in <ModuleLink href="/information-theory/channel-capacity">Channel Capacity</ModuleLink>. Here the question is what it takes to get close.
        </Prose>
      </Part>

      <Part
        title="Good Codes, Made by Tossing Coins"
        intro="Shannon’s argument was astonishing. Do not design anything: fill the codebook with random words. Try it. Each length below is tested with thousands of random books."
        demo={<RandomBooks />}
        minHeight={760}
      >
        <Drawer title="If almost every code is good, why was it so hard?">
          <p>
            A random code has no pattern, so the only way to decode it is to compare the received word with every entry in the book. At length 24 and rate one half that means 4,096 words. At length 1,000 it means about 10<sup>150</sup>, and there are only about 10<sup>80</sup> atoms in the visible
            universe.
          </p>
          <p>
            So there was a dilemma. Codes with enough structure to decode quickly, such as Hamming’s or Reed and Solomon’s, stayed well short of the limit. Codes that reached it were impossible to use. For decades a saying went round that all codes are good, except those we can think of.
          </p>
          <p>
            The way out was to take codes that look random but are built from small, simple pieces, and to accept a decoder that is nearly right instead of perfect. That is the story of{' '}
            <Link href="/error-correcting-codes/codes-that-listen-to-each-other" className={LINK}>Codes That Listen to Each Other</Link>.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Half a Century of Closing the Gap"
        intro="For radio the limit involves two resources, energy and bandwidth. Moving up is faster, and moving towards the wall is cheaper. See how far each generation of codes came."
        demo={<ClosingTheGap />}
        minHeight={880}
      >
        <Prose>
          The wall leans to one side because speed and energy trade against each other. A phone short of radio spectrum works near the top, and a spacecraft with bandwidth to spare works near the bottom.
        </Prose>
      </Part>

      <Closing
        points={[
          'Every noisy line has a capacity. Below it, errors can be made as rare as you wish at a fixed speed.',
          'Long codes do better, because the amount of damage in a long word is predictable.',
          'Almost any random code is good. The difficulty was never finding good codes but decoding them.',
          'Even with unlimited bandwidth, each bit costs at least −1.59 decibels of energy against the noise.',
        ]}
      >
        <ModuleLink href="/information-theory/channel-capacity">Channel Capacity</ModuleLink> for where the limit comes from, and{' '}
        <Link href="/error-correcting-codes/talking-to-spacecraft" className={LINK}>Talking to Spacecraft</Link> for the codes that came before 1993.
      </Closing>
    </CodesPageLayout>
  );
}
