import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { StatusBoard } from '@/components/Goldbach/Status/StatusBoard';
import { WhatWouldFollow } from '@/components/Goldbach/Status/WhatWouldFollow';
import { AskAboutANumber } from '@/components/Goldbach/Status/AskAboutANumber';

export const metadata: Metadata = {
  title: 'Is Goldbach’s Conjecture Proved? Status in December 2026 | Goldbach’s Conjecture | MathAtlas',
  description: 'What is proved, claimed and open about Goldbach’s conjecture, with dates and sources, what GRH does and does not give, and a check for any even number.',
};

export default function WhereItStandsPage() {
  return (
    <GoldbachConjecturePageLayout slug="where-it-stands">
      <Opening title="Where It Stands">
        Goldbach’s conjecture is open. Around it are theorems, computer checks and, since the autumn of 2026, a stream of new claims, many of them with machine-checked files. Here is which is which.
      </Opening>

      <Part
        title="The Board"
        intro={<>Each entry says what is known, what it rests on, and where to read it.</>}
        demo={<StatusBoard />}
        minHeight={1100}
      >
        <Fact kind="Status">
          Nobody has proved that every even number above 2 is a sum of two primes, nor that every large enough one is.
        </Fact>
        <Drawer title="Why isn’t a Lean file the end of the matter?">
          <p>Lean checks that a conclusion follows from the definitions and assumptions written in the file. That is a great deal, and it leaves some questions for people. Is the statement in the file the one you care about? Are any hard facts taken as assumptions? Has someone else run it? A file whose name mentions Goldbach proves only the statement written inside it.</p>
          <p><ModuleLink href="/proof-techniques/proofs-and-computers">Proofs and Computers</ModuleLink> shows a small proof checker at work.</p>
        </Drawer>
      </Part>

      <Part
        title="What Would Follow From What?"
        intro={<>GRH, the generalised Riemann hypothesis, is the assumption that comes up most. Pick an assumption and see what it buys.</>}
        demo={<WhatWouldFollow />}
        minHeight={860}
      >
        <Prose>
          The last line is the one to watch. As far as anyone knows, only the conjecture itself gives it.
        </Prose>
      </Part>

      <Part
        title="Ask About a Number"
        intro={<>Type any even number. The page lists what the theorems say about it, then looks for a split.</>}
        demo={<AskAboutANumber />}
        minHeight={820}
      />

      <Closing
        points={[
          'Two primes for every even number: open. Three primes for every odd number above 5: proved.',
          'GRH gives the three-primes theorem and rarer exceptions. It is not known to give Goldbach’s conjecture.',
          'The circle method lacks a proof that errors cancel for every n. Sieves lack a way to tell odd from even numbers of prime factors.',
          'Any single number can be settled in a moment. The conjecture asks for all of them.',
        ]}
      >
        <Link href="/goldbach-conjecture/why-two-is-harder-than-three" className={LINK}>Why Two Is Harder Than Three</Link> and <Link href="/goldbach-conjecture/the-parity-barrier" className={LINK}>The Parity Barrier</Link> for the two walls, <ModuleLink href="/riemann-hypothesis/the-state-of-play">The State of Play</ModuleLink> for the Riemann hypothesis, and <ModuleLink href="/twin-primes/where-it-stands">Where Twin Primes Stand</ModuleLink> for the sister problem.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
