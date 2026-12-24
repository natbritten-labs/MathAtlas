import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NumberChecker } from '@/components/Codes/CheckDigits/NumberChecker';
import { SlipCatcher } from '@/components/Codes/CheckDigits/SlipCatcher';
import { DesignWeights } from '@/components/Codes/CheckDigits/DesignWeights';

export const metadata: Metadata = {
  title: 'Check Digits: ISBN, Luhn and IBAN | Error-Correcting Codes | MathAtlas',
  description: 'See how the last digit of a book, card or bank account number catches typing slips. Every wrong digit and every swap is tried on five real schemes.',
};

export default function CheckDigitsPage() {
  return (
    <CodesPageLayout slug="check-digits">
      <Opening title="Check Digits">
        People copy numbers badly. They mistype one digit, or swap two neighbours. So the long numbers of daily life carry a passenger: a last digit, or a pair of digits, worked out from the others. It cannot repair a mistake,
        but it can notice one before your payment goes to a stranger.
      </Opening>

      <Part
        title="The Sum Behind the Number"
        intro="Pick a scheme. Each character adds something to a running total, and the total must come out right. Then make a slip and watch the total give it away."
        demo={<NumberChecker />}
        minHeight={760}
      >
        <Prose>
          The rule for payment cards was patented by Hans Peter Luhn of IBM in 1960, and was designed for a small mechanical gadget with wheels. All of these rules are public. They guard against accidents, not against thieves, who can
          work out a check digit as easily as you can.
        </Prose>
      </Part>

      <Part
        title="Every Slip, Tried One by One"
        intro="How good is each rule? There is no need to guess. Take one number, make every possible slip, and ask the rule about each."
        demo={<SlipCatcher />}
        minHeight={840}
      >
        <Prose>
          Between them, a wrong digit and a swap of neighbours make up most of the mistakes people make when copying numbers, so those are the two that check digits are built to catch. Two slips at once can always conspire to cancel.
        </Prose>
      </Part>

      <Part
        title="Design Your Own"
        intro="Give each place a multiplier and choose what the total must divide by. Can you catch every wrong digit and every swap?"
        demo={<DesignWeights />}
        minHeight={760}
      >
        <Fact kind="Fact">
          A multiplier <em>w</em> catches every wrong digit only if <em>w</em>(<em>a</em> − <em>b</em>) never divides by the modulus for different digits <em>a</em> and <em>b</em>. Two neighbours{' '}
          <em>w</em><sub>1</sub>, <em>w</em><sub>2</sub> catch every swap only if (<em>w</em><sub>1</sub> − <em>w</em><sub>2</sub>)(<em>a</em> − <em>b</em>) never does. With modulus 10 no choice of multipliers does both.
        </Fact>
        <Drawer title="Why ten is an awkward number">
          <p>
            To catch every wrong digit modulo 10, each multiplier must share no factor with 10, so it is odd. The difference of two odd multipliers is even. Take two digits that differ by 5: an even number times 5 is a multiple of 10, so the swap
            changes nothing.
          </p>
          <p>
            Eleven escapes because it is prime and larger than every digit. No product of two numbers from 1 to 10 divides by it. The cost is an eleventh check value, which is why old book numbers sometimes end in X.
          </p>
          <p>
            Luhn’s doubling rule is not a plain multiplier, because it folds 10 back to 1, 12 to 3 and so on. It misses only one swap, 09 for 90. Michael Damm’s scheme gives up on sums altogether. It walks through a 10 × 10 table in which every row and
            column holds each digit once, and it catches every wrong digit and every swap using ordinary digits only.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A check digit is worked out from the other digits, so a slip usually breaks the agreement between them.',
          'Different multipliers in neighbouring places are what make swaps visible.',
          'Dividing by a prime larger than any digit catches every single slip and every swap; dividing by ten cannot.',
          'A check digit detects. It does not say where the slip is, and it does not stop a person who wants to cheat.',
        ]}
      >
        <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink> for clock sums, <Link href="/error-correcting-codes/checksums" className={LINK}>Checksums</Link> for the same job done on whole files, and{' '}
        <Link href="/error-correcting-codes/clock-arithmetic-for-bytes" className={LINK}>Clock Arithmetic for Bytes</Link> for why primes help.
      </Closing>
    </CodesPageLayout>
  );
}
