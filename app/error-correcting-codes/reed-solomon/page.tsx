import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CurveVote } from '@/components/Codes/ReedSolomon/CurveVote';
import { DamageMessage } from '@/components/Codes/ReedSolomon/DamageMessage';
import { InsideDecoder } from '@/components/Codes/ReedSolomon/InsideDecoder';
import { BeyondTheLimit } from '@/components/Codes/ReedSolomon/BeyondTheLimit';

export const metadata: Metadata = {
  title: 'Reed–Solomon Codes | Error-Correcting Codes | MathAtlas',
  description: 'Spare points on a curve outvote bad ones. Drag points, damage and erase bytes, open a working Reed–Solomon decoder, and measure how often it is fooled.',
};

export default function ReedSolomonPage() {
  return (
    <CodesPageLayout slug="reed-solomon">
      <Opening title="Reed–Solomon Codes">
        Two points fix a straight line and three fix a parabola. Suppose your message is a curve. Send more points than are needed to draw it, and the extra ones can expose a liar. In 1960 Irving Reed and Gustave Solomon published a code built on that thought. It went on to protect compact
        discs, spacecraft, digital television and QR codes.
      </Opening>

      <Part
        title="Points That Outvote a Lie"
        intro="A message of three numbers is sent as seven points on a parabola. Drag some of them off it. The decoder looks for the parabola that most points agree on."
        demo={<CurveVote />}
        minHeight={880}
      >
        <Fact kind="Key result" name="Reed and Solomon, 1960">
          Send <em>k</em> message symbols as <em>n</em> points on a curve of degree less than <em>k</em>. Any <em>k</em> correct points recover the message, and any pattern of <em>e</em> errors and <em>s</em> erasures can be repaired when 2<em>e</em> + <em>s</em> ≤{' '}
          <em>n</em> − <em>k</em>. No code of that length and size can promise more.
        </Fact>
      </Part>

      <Part
        title="Damage a Message"
        intro="With real data the points are bytes, and the arithmetic is that of a finite field, so nothing is ever rounded. Write something, choose how much protection to add, and attack it."
        demo={<DamageMessage />}
        minHeight={960}
      >
        <Prose>
          Nobody tries every curve in practice. The arrangement here also puts the message itself at the front of the word, with the checks after it, so an undamaged message can be read without any decoding.
        </Prose>
      </Part>

      <Part
        title="Open the Decoder"
        intro="How does a decoder find errors nobody has pointed out? It runs a few tests, looks for the simplest rule behind their answers, and lets that rule point to the damage."
        demo={<InsideDecoder />}
        minHeight={900}
      >
        <Drawer title="Why the zeros land on the errors">
          <p>
            Give each place in the word its own nonzero number X. If place 1 is off by <em>a</em> and place 2 by <em>b</em>, then test number <em>j</em> gives <em>a</em>X₁<sup><em>j</em></sup> + <em>b</em>X₂<sup><em>j</em></sup>. The rest of the word drops out, because a codeword passes
            every test.
          </p>
          <p>
            Numbers of this form obey a recurrence, as the Fibonacci numbers do: each is a fixed combination of the two before it. The coefficients of the recurrence are those of (1 − X₁<em>z</em>)(1 − X₂<em>z</em>). So whoever finds the shortest recurrence has found a
            polynomial whose zeros give X₁ and X₂, and with them the bad places.
          </p>
          <p>
            Finding the shortest recurrence behind a list of numbers is what the Berlekamp–Massey algorithm does. Berlekamp published it for decoding in 1968, and Massey explained it in 1969 as the search for the shortest shift register that would print the list.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Past the Limit"
        intro="Now give the decoder more errors than it can bear. Sometimes it says so. Sometimes it does not."
        demo={<BeyondTheLimit />}
        minHeight={740}
      >
        <Prose>
          Going further is an active subject. If a decoder may return a short list of candidates, it can cope with more errors than half the distance allows, as Madhu Sudan showed in 1997. In September 2026 a preprint by Brakensiek, Chen, Putterman, Zhang and Zheng (<a href="https://arxiv.org/abs/2609.08005" className={LINK}>arXiv:2609.08005</a>) claimed an efficient
          list decoder for Reed–Solomon codes over prime fields up to the theoretical limit. We have not found a refereed version as of 23 December 2026.
        </Prose>
      </Part>

      <Closing
        points={[
          'A message becomes a curve, and the codeword is a set of points on it. Extra points let the majority expose errors.',
          'A wrong symbol costs two check symbols and an erased one costs only one.',
          'The decoder turns the failed tests into a polynomial whose zeros mark the damage.',
          'Beyond its limit the decoder usually gives up, and occasionally returns a wrong message with full confidence.',
        ]}
      >
        <ModuleLink href="/rings-and-fields/applications">Applications of Rings and Fields</ModuleLink> for the algebra,{' '}
        <ModuleLink href="/kakeya-conjecture/kakeya-over-finite-fields">Kakeya over Finite Fields</ModuleLink> for another use of low-degree polynomials, and{' '}
        <Link href="/error-correcting-codes/inside-a-qr-code" className={LINK}>Inside a QR Code</Link> for this decoder at work.
      </Closing>
    </CodesPageLayout>
  );
}
