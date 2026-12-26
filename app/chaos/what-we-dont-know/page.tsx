import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { CalmWindowsDemo } from '@/components/Chaos/Open/CalmWindowsDemo';
import { SeenAndProvedDemo } from '@/components/Chaos/Open/SeenAndProvedDemo';

export const metadata: Metadata = {
  title: 'What We Don’t Know | Chaos | MathAtlas',
  description:
    'Compare what computers see with what has been proved, hunt for calm windows beside Hénon’s famous numbers, and see what was claimed in 2026.',
};

const STATUS = [
  {
    title: 'The chaotic sea of the standard map has area, if the kicks are strong enough',
    status: 'Lean proof, re-checked independently (MathVet), not yet refereed',
    text: 'A preprint from OpenAI of 23 September 2026 says that the average exponent is positive for every sufficiently large K. MathVet, an outside reviewer run by Tejpal Virk, ran the Lean proof again and judged that it proves the full statement (8 October 2026). Its reading was done with AI help and does not replace a referee. The result does not say how large K must be.',
  },
  {
    title: 'An explicit strength of the kicks',
    status: 'Preprint, not yet refereed',
    text: 'On 6 November 2026 Siniša Slijepčević posted a paper, written with the help of AI (arXiv 2611.09361), with an explicit bound. It is far beyond anything that a computer could show: the logarithm of K has to be at least 2 to the power 50,000.',
  },
  {
    title: 'Slow drift past the islands in systems with many parts (Arnold diffusion)',
    status: 'Claimed',
    text: 'Vladimir Arnold asked in the 1960s whether orbits of typical, nearly regular systems with three or more degrees of freedom can wander far in the long run. A preprint of 22 December 2026 (arXiv 2612.36634) claims it in general. We know of no independent check.',
  },
  {
    title: 'Every system is close to a simple one or to one with a tangle (a conjecture of Jacob Palis)',
    status: 'Claimed',
    text: 'A preprint of 16 December 2026 by Fan Yang and Jiagang Yang (arXiv 2612.26711) claims a strong form of it, in which two systems are close if their rules and the first derivatives of those rules are close. The authors say that the proof was proposed by a language model under their guidance. We know of no independent check.',
  },
  {
    title: 'Hénon’s attractor at 1.4 and 0.3',
    status: 'Open',
    text: 'We found no proof, and no claim of one, that a typical start is chaotic for ever at these numbers.',
  },
  {
    title: 'The solar system',
    status: 'Open in the strict sense',
    text: 'Computed futures agree that the inner planets are chaotic and that Mercury has a chance of about one in a hundred of going badly astray in five billion years. That is strong evidence from many runs, but it is not a proof.',
  },
] as const;

export default function WhatWeDontKnowPage() {
  return (
    <ChaosPageLayout slug="what-we-dont-know">
      <PageHeader title="What We Don’t Know" theme="fuchsia">
        <p>Any computer can show you chaos. Proving that it is there is another matter. For some of the most famous pictures in the subject, nobody can rule out that they show a very long calm orbit after all.</p>
      </PageHeader>

      <DemoSection title="Seen, but Not Proved" try="Move K from 1 to 20 and compare the dots with the dashed line. Look for islands near 6.5." demo={<SeenAndProvedDemo />} minHeight={1150}>
        <Prose>
          The kicked rotor, or standard map, is about the simplest chaotic system that loses no energy. On a computer, a chaotic sea fills most of its picture for every strong kick. The question is whether that sea has any area. It could be, in principle, that it is a dust of measure zero, and that almost every start sits on an island too small to see.
        </Prose>
        <Formula>
          Is the average exponent of the standard map above 0?
        </Formula>
        <Prose>
          It has been an open problem for decades. Pierre Berger and Dmitry Turaev proved that maps with a positive average exist as close as you like to any map with an island of the usual kind. That leaves out the map itself. In 2026 came claims about very strong kicks, listed below. For any K that the slider can reach, nothing is known.
        </Prose>
      </DemoSection>

      <DemoSection title="Calm Windows" try="Go through the four buttons, then zoom into a purple stretch of your own choice." demo={<CalmWindowsDemo />} minHeight={1050}>
        <Prose>
          Michel Hénon chose the numbers 1.4 and 0.3 in 1976, and millions of pictures have been made with them. Is that shape a strange attractor? Michael Benedicks and Lennart Carleson proved in 1991 that strange attractors exist for a set of dials with positive length, when the second number is very small. But 0.3 is not that small.
        </Prose>
        <Prose>
          Beside 1.4 there are settings at which the orbit ends in a cycle after all. In 2015 Zbigniew Galias and Warwick Tucker looked for such windows with computer-assisted proofs and found many extremely close to Hénon’s own numbers. Whether 1.4 itself lies in one is still unknown.
        </Prose>
        <DeepDive title="What is certain" accentColor="fuchsia">
          <p>Some pictures have been proved right. In 2002 Warwick Tucker published a proof, with a computer that kept track of every rounding error, that Lorenz’s equations with Lorenz’s own numbers do have a strange attractor. It had been one of the eighteen problems that Stephen Smale set for this century.</p>
          <p>Hénon’s map at its famous numbers does contain a horseshoe, so it has infinitely many cycles and orbits that follow any script. That kind of chaos is certain. What is not known is whether a typical start sees chaos for ever or only for a very long time.</p>
        </DeepDive>
      </DemoSection>

      <section className="space-y-4" id="status-in-2026">
        <h2 className="text-xl font-semibold text-module">Where Things Stood on 25 December 2026</h2>
        <Prose>Several old questions about chaos received answers in 2026, many with the help of artificial intelligence. They are not all equally certain. Here is each one with what is known about its checking.</Prose>
        <ul className="space-y-4">
          {STATUS.map((s) => (
            <li key={s.title} className="rounded-lg border bg-card p-4">
              <p className="font-semibold">{s.title}</p>
              <p className="mt-1 text-sm font-medium text-module">{s.status}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>To see chaos on a screen and to prove it are very different. The gap has been open for decades.</li>
          <li>Settings that look chaotic can have calm ones as near to them as anyone has looked.</li>
          <li>Claims from 2026 stand at different stages of checking. A new result is not yet an established one.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/order-inside-chaos" className={LINK}>Order Inside Chaos</Link> for the islands, <Link href="/chaos/what-stays-predictable" className={LINK}>What Stays Predictable</Link> for how far computed pictures can be trusted, and <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink> for what it means that a proof was checked in Lean.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
