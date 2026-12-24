import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WhoIsThePartner } from '@/components/Goldbach/Chen/WhoIsThePartner';
import { ChensWeights } from '@/components/Goldbach/Chen/ChensWeights';
import { NinePlusNine } from '@/components/Goldbach/Chen/NinePlusNine';

export const metadata: Metadata = {
  title: 'Chen’s Theorem: One Plus Two | Goldbach’s Conjecture | MathAtlas',
  description: 'Count partners with at most two prime factors, run Chen’s weights on real numbers, and trace the road from Brun’s 9 + 9 to Chen’s 1 + 2.',
};

export default function ChensTheoremPage() {
  return (
    <GoldbachConjecturePageLayout slug="chens-theorem">
      <Opening title="Chen’s Theorem">
        Keep the first prime and relax the second. Chen Jingrun proved that every large even number is a prime plus a number with at most two prime factors. Among accepted theorems of this shape, nothing has come closer in more than fifty years.
      </Opening>

      <Part
        title="Who Is the Partner?"
        intro={<>Fix an even number n. Take away each prime p in turn and look at what is left. Goldbach wants it to be prime. Chen also accepts a product of two primes.</>}
        demo={<WhoIsThePartner />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="Chen, announced 1966, published 1973">
          Every sufficiently large even number is a sum <em>p</em> + <em>m</em>, where <em>p</em> is prime and <em>m</em> is a prime or a product of two primes.
        </Fact>
        <Prose>
          The same method shows that infinitely many primes p have a p + 2 of this kind. <ModuleLink href="/twin-primes/chens-theorem">Chen’s theorem for twin primes</ModuleLink> looks at those.
        </Prose>
      </Part>

      <Part
        title="How Chen Kept Score"
        intro={<>A sieve can’t point to a good partner. It can estimate totals. So Chen gave every partner a score, arranged so that only good partners score above zero, and showed that the scores add up to more than zero.</>}
        demo={<ChensWeights />}
        minHeight={820}
      >
        <Drawer title="The idea behind the scores">
          <p>First throw away every partner with a prime factor below n<sup>1/10</sup>. The rest have few factors, all fairly large. Each starts with 1 point and loses ½ for every prime factor below n<sup>1/3</sup>. At most two factors can be above n<sup>1/3</sup>, because three would multiply to more than n.</p>
          <p>So a partner with a positive score has at most one middle factor and at most two large ones. The only bad case left is one middle and two large. Chen took off another ½ for that case, and found a way to bound how often it happens. That bound was his great step: he switched the roles of the numbers and sieved for the prime p instead.</p>
        </Drawer>
      </Part>

      <Part
        title="From 9 + 9 to 1 + 2"
        intro={<>Viggo Brun showed in 1920 that every large even number is a sum of two numbers with at most nine prime factors each. People call that 9 + 9. Goldbach’s conjecture is 1 + 1.</>}
        demo={<NinePlusNine />}
        minHeight={760}
      >
        <Prose>
          “Large” in Chen’s theorem has been made explicit: every even number above e to the power e<sup>32.7</sup> will do. Two preprints of late 2026 claim the result for every even number from 4 on, using GRH and a computer check of smaller numbers. Both come with Lean proofs. We have not found a check of either by a named outsider.
        </Prose>
      </Part>

      <Closing
        points={[
          'Chen’s theorem replaces one of the two primes by a number with at most two prime factors.',
          'The proof gives each partner a score and shows that the total is positive.',
          'The theorem cannot say that even one of those partners is a true prime. The parity barrier is the reason.',
        ]}
      >
        <Link href="/goldbach-conjecture/the-parity-barrier" className={LINK}>The Parity Barrier</Link> for why 1 + 1 is out of a sieve’s reach, <ModuleLink href="/twin-primes/sieving-for-twins">Sieving for Twins</ModuleLink> for how sieves count, and <Link href="/goldbach-conjecture/where-it-stands" className={LINK}>Where It Stands</Link> for the claims of 2026.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
