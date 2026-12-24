import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ExceptionsYouCanSee } from '@/components/Goldbach/Almost/ExceptionsYouCanSee';
import { AverageTheErrors } from '@/components/Goldbach/Almost/AverageTheErrors';
import { ExponentRace } from '@/components/Goldbach/Almost/ExponentRace';

export const metadata: Metadata = {
  title: 'Almost All Even Numbers Are Sums of Two Primes | Goldbach’s Conjecture | MathAtlas',
  description: 'See real exceptional sets, average the errors of the circle method, and follow the bound on Goldbach exceptions from 1937 to December 2026.',
};

export default function AlmostAllEvenNumbersPage() {
  return (
    <GoldbachConjecturePageLayout slug="almost-all-even-numbers">
      <Opening title="Almost All Even Numbers">
        If Goldbach’s conjecture fails, it fails rarely. That much is proved, and since 1937 the word “rarely” has been made sharper and sharper. In the autumn of 2026 it began to move quickly.
      </Opening>

      <Part
        title="Exceptions You Can See"
        intro={<>Goldbach’s list of exceptions is empty as far as we know. Swap the second prime for something else and you get lists with real numbers in them.</>}
        demo={<ExceptionsYouCanSee />}
        minHeight={860}
      >
        <Prose>
          Some lists seem to stop and one goes on forever. From the first few thousand numbers alone you could not say which is which.
        </Prose>
      </Part>

      <Part
        title="Average the Errors"
        intro={<>For a single number the circle method cannot control the minor arcs. Take many numbers together and it can.</>}
        demo={<AverageTheErrors />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="van der Corput, Chudakov and Estermann, 1937–38">
          Almost all even numbers are sums of two primes: the share of exceptions among the even numbers up to <em>X</em> tends to 0 as <em>X</em> grows.
        </Fact>
      </Part>

      <Part
        title="The Race for the Exponent"
        intro={<>In 1975 Hugh Montgomery and Robert Vaughan showed that at most X<sup>θ</sup> numbers up to X can be exceptions, for some θ below 1. Since then θ has come down step by step.</>}
        demo={<ExponentRace />}
        minHeight={760}
      >
        <Drawer title="What happened in late 2026">
          <p>In 1924 Hardy and Littlewood had shown that the generalised Riemann hypothesis, GRH, would give an exponent of ½, up to a factor that grows more slowly than any power. In November 2026 a Lean proof of GRH was released and re-checked by Andrew Sutherland of MIT, who had no part in it. It is not yet refereed. If it stands, ½ no longer needs an assumption.</p>
          <p>Weaker assumptions were also found to do. A preprint of October 2026 by Huixi Li and Zhixin Liu claims about ½ if no zero of these L-functions has real part above some fixed number below 11 ⁄ 12.</p>
          <p>Other work went below ½. A preprint by Andrew Droll, posted on 1 December, claims every exponent above 29 ⁄ 225, about 0.129. It is labelled as mainly AI-generated text. It comes with a Lean proof that builds on the Lean proof of GRH. We found no check of it by a named outsider.</p>
          <p>A lower exponent would still not prove the conjecture for large numbers. Even X<sup>0.001</sup> grows without limit.</p>
        </Drawer>
        <Prose>
          <Link href="/goldbach-conjecture/where-it-stands" className={LINK}>Where It Stands</Link> lists the sources and what each claim rests on.
        </Prose>
      </Part>

      <Closing
        points={[
          '“Almost all” means that the share of possible exceptions goes to zero. It does not mean that there are finitely many.',
          'The proof squares the errors and adds them over many numbers. Few numbers can have a large error at once.',
          <>The accepted bound allows at most about X<sup>0.72</sup> exceptions up to a large X. Preprints of 2026 claim much less.</>,
        ]}
      >
        <Link href="/goldbach-conjecture/why-two-is-harder-than-three" className={LINK}>Why Two Is Harder Than Three</Link> for the errors one number at a time, <ModuleLink href="/collatz-conjecture/almost-all">Almost All Orbits</ModuleLink> for another theorem with this kind of gap, and <ModuleLink href="/riemann-hypothesis/the-state-of-play">The State of Play</ModuleLink> for the proofs of 2026.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
