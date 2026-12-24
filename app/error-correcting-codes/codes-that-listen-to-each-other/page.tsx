import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LoopOnACube } from '@/components/Codes/Iterative/LoopOnACube';
import { CrowdOfOpinions } from '@/components/Codes/Iterative/CrowdOfOpinions';
import { TwoDecoders } from '@/components/Codes/Iterative/TwoDecoders';
import { SplitTheChannel } from '@/components/Codes/Iterative/SplitTheChannel';

export const metadata: Metadata = {
  title: 'Codes That Listen to Each Other | Error-Correcting Codes | MathAtlas',
  description: 'Watch belief propagation repair a low-density code one round at a time, let two turbo decoders trade opinions, and split a noisy channel into perfect and useless parts.',
};

export default function CodesThatListenPage() {
  return (
    <CodesPageLayout slug="codes-that-listen-to-each-other">
      <Opening title="Codes That Listen to Each Other">
        The codes that finally approached Shannon’s limit have no clever algebra in their decoders. They are built from many tiny checks, each too weak to be of use alone. Every check tells its neighbours what it suspects, they adjust their views, and after a few rounds of gossip the whole message falls
        into place.
      </Opening>

      <Part
        title="Gossip on a Cube"
        intro="Here the bits are the twelve edges of a cube, and a message is a closed loop. At every corner the loop must come in and go out again, so an even number of its edges meet there. Some edges were heard wrongly. Let the corners and edges talk."
        demo={<LoopOnACube />}
        minHeight={1000}
      >
        <Fact kind="Rule" name="what a check says">
          To a bit <em>i</em>, a check says <em>m</em> with tanh(<em>m</em>/2) = the product of tanh(<em>m<sub>j</sub></em>/2) over its other bits <em>j</em>. The bit adds up what it hears: its own signal plus every check’s message. If one of the other bits is unsure, the check has little to say.
        </Fact>
      </Part>

      <Part
        title="A Crowd of 1,200"
        intro="The same rule works on a graph far too large to draw. Each square is a bit, watched by three checks chosen at random. Damage some and let them talk."
        demo={<CrowdOfOpinions />}
        minHeight={1000}
      >
        <Drawer title="Found, forgotten and found again">
          <p>
            Robert Gallager invented these low-density parity-check codes, or LDPC codes, in his doctoral work at MIT around 1960. The decoder was more than the computers of the day could handle, and the codes were set aside for over thirty years. Michael Tanner drew them as graphs in 1981. In the mid-1990s
            David MacKay and others rediscovered them and found how good they were.
          </p>
          <p>
            In 2001 Sae-Young Chung and colleagues designed one that worked within 0.04 decibels of the limit in simulation, with words ten million bits long. LDPC codes now protect the data in 5G phones and satellite television, and are an option or a requirement in the recent versions of Wi-Fi.
          </p>
          <p>
            Belief propagation gives exact answers when the graph has no loops. Real codes do have loops, so a rumour can come back to the bit that started it and sound like independent support. In a large sparse graph loops are long and this happens late. On the cube it happens after a few rounds, which is one
            reason its totals become overconfident.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Two Decoders, One Message"
        intro="Turbo codes broke through first, in 1993. Claude Berrou, Alain Glavieux and Punya Thitimajshima encoded the message twice, the second time shuffled, and let two simple decoders argue about it. The results were so good that they met with scepticism at first."
        demo={<TwoDecoders />}
        minHeight={900}
      >
        <Prose>
          The name comes from the turbocharger, which feeds an engine’s exhaust back into it. Each half here is a small convolutional code of the kind in{' '}
          <Link href="/error-correcting-codes/talking-to-spacecraft" className={LINK}>Talking to Spacecraft</Link>.
        </Prose>
      </Part>

      <Part
        title="Make Some Uses Perfect and the Rest Useless"
        intro="In 2009 Erdal Arıkan found a third way. Combine two uses of a line so that one becomes better and the other worse. Repeat, and nearly every use ends up at one extreme or the other."
        demo={<SplitTheChannel />}
        minHeight={1050}
      >
        <Fact kind="Theorem" name="Arıkan, 2009">
          For any line that treats 0 and 1 alike, the share of inputs that become almost perfect tends to the line’s capacity as the construction is repeated. Polar codes were the first with an explicit design and a fast decoder that were proved to reach Shannon’s limit.
        </Fact>
        <Drawer title="Which one is in your phone?">
          <p>
            Turbo codes carried 3G and 4G data. In 5G the data moved to LDPC codes, which decode quickly in parallel, and the short control messages use polar codes. Both choices are written into the 5G standard, 3GPP TS 38.212.
          </p>
          <p>
            Sometimes the old turns out to be good enough. Reed–Muller codes date from 1954, and one of them brought pictures back from Mars in 1971. In 2023 Emmanuel Abbe and Colin Sandon announced a proof that Reed–Muller codes also reach capacity on lines that flip bits.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A large number of small checks, each connected to a few bits, can do what one big algebraic code cannot.',
          'Decoders pass on opinions with a degree of confidence, not decisions, and pass on only what is new.',
          'Performance has a cliff: a little less noise and nearly everything is repaired, a little more and nearly nothing is.',
          'LDPC, turbo and polar codes all come close to Shannon’s limit, in three different ways.',
        ]}
      >
        <Link href="/error-correcting-codes/the-shannon-limit" className={LINK}>The Shannon Limit</Link> for the wall these codes approach, and <ModuleLink href="/information-theory">Information Theory</ModuleLink> for how it is found.
      </Closing>
    </CodesPageLayout>
  );
}
