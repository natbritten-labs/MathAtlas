import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { MarsPicture } from '@/components/Codes/Space/MarsPicture';
import { FastDecoder } from '@/components/Codes/Space/FastDecoder';
import { ViterbiPaths } from '@/components/Codes/Space/ViterbiPaths';
import { WorthInDecibels } from '@/components/Codes/Space/WorthInDecibels';

export const metadata: Metadata = {
  title: 'Talking to Spacecraft | Error-Correcting Codes | MathAtlas',
  description: 'Receive a Mariner 9 photo of Mars through noise, decode it with a fast Hadamard transform, step through Viterbi’s algorithm and measure what each code saves.',
};

export default function TalkingToSpacecraftPage() {
  return (
    <CodesPageLayout slug="talking-to-spacecraft">
      <Opening title="Talking to Spacecraft">
        A probe at another planet sends with about the power of a light bulb. What reaches a dish on Earth is far weaker than the hiss of the receiver itself. There are three ways to cope: a bigger dish, a bigger transmitter, or better mathematics. The third weighs nothing and needs no
        launch.
      </Opening>

      <Part
        title="A Picture From Mars"
        intro="In 1971 Mariner 9 became the first spacecraft to orbit another planet, and it sent back thousands of pictures. Each dot was six bits, and each six bits travelled as a codeword of 32 pulses. Turn the energy up and down."
        demo={<MarsPicture />}
        minHeight={760}
      >
        <Fact kind="Fact" name="the code of the Mariner missions from 1969">
          Its 64 words are 32 bits long, and any two differ in 16 places or in all 32. Seven wrong bits out of 32 can always be repaired.
        </Fact>
        <Prose>
          A receiver does not hear zeros and ones. It measures a voltage, perhaps clearly positive, perhaps close to zero. Rounding each to a bit is called a <strong>hard decision</strong>. Keeping the voltage, and with it a sense of how sure to be, is a <strong>soft decision</strong>. On a
          channel like this one it is worth around 2 decibels, for free.
        </Prose>
      </Part>

      <Part
        title="Sixty-Four Comparisons at Once"
        intro="To decode one dot, find which of the 64 patterns the signal resembles most. A clever arrangement does all the comparisons together in five rounds."
        demo={<FastDecoder />}
        minHeight={880}
      >
        <Prose>
          The transform is named after Jacques Hadamard. The machine that ran it on the ground had to keep up with the pictures as they came in, using the electronics of the 1960s, so the saving mattered.
        </Prose>
      </Part>

      <Part
        title="Follow Every Path, Remember a Few"
        intro="A convolutional code has no separate words. Each pair of pulses depends on the newest message bit and a few before it, so a message is a path through a chart. Step along it and watch most of the possibilities die."
        demo={<ViterbiPaths />}
        minHeight={940}
      >
        <Drawer title="Why it is safe to forget">
          <p>
            After 100 steps there are 2<sup>100</sup> possible messages, but they lead to only four states. Suppose two paths meet in the same state, one with 3 mismatches and one with 5. Whatever the sender did next, it would add the same cost to both. The path with 5 can never catch up, so it
            can be dropped at once.
          </p>
          <p>
            That leaves one survivor for each state, however long the message. Andrew Viterbi published the method in 1967. It has since been used in mobile phones, in modems and in speech recognition, where the hidden path is the sequence of sounds a speaker intended.
          </p>
        </Drawer>
      </Part>

      <Part
        title="What a Code Is Worth"
        intro="Engineers price a code in decibels: how much less energy it needs for the same quality. These curves are measured now, by sending bits through simulated noise."
        demo={<WorthInDecibels />}
        minHeight={860}
      >
        <Prose>
          Voyager, launched in 1977, used the 64-state code, and for its visits to Uranus and Neptune it wrapped a Reed–Solomon code around it. A Viterbi decoder makes its mistakes in clumps, and clumps are what Reed–Solomon codes repair best. Together the pair saves about 7 decibels at an error rate of one in 100,000. How much further
          could one go? That question has an exact answer, in <Link href="/error-correcting-codes/the-shannon-limit" className={LINK}>The Shannon Limit</Link>.
        </Prose>
      </Part>

      <Closing
        points={[
          'A code lets a spacecraft whisper: the same picture arrives with less energy for each bit.',
          'Keep the voltages. Rounding to bits before decoding throws information away.',
          'The Mariner code compares a signal with 64 patterns at once, using only additions and subtractions.',
          'Viterbi’s algorithm finds the best of countless paths by keeping one survivor for each state.',
        ]}
      >
        <ModuleLink href="/fourier/the-dft-and-fft">The DFT and FFT</ModuleLink> for the same trick with waves, and{' '}
        <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink> for what makes the 32 patterns so different from one another.
      </Closing>
    </CodesPageLayout>
  );
}
