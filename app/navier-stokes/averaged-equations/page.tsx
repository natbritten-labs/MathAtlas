import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { DyadicCascade } from '@/components/NavierStokes/Averaged/DyadicCascade';
import { SameEnergyDifferentFate } from '@/components/NavierStokes/Averaged/SameEnergyDifferentFate';
import { FrictionThreshold } from '@/components/NavierStokes/Averaged/FrictionThreshold';

export const metadata: Metadata = {
  title: 'Averaged Equations | The Navier–Stokes Problem | MathAtlas',
  description:
    'Watch a cascade cross infinitely many scales in finite time, wire two models with the same energy account and opposite fates, and find how much friction it takes to stop a collapse.',
};

export default function AveragedEquationsPage() {
  return (
    <NavierStokesPageLayout slug="averaged-equations">
      <PageHeader title="Averaged Equations" theme="violet">
        <p>
          In 2014 Terence Tao changed the Navier–Stokes equations slightly, keeping the energy identity and every standard estimate on the size of the terms. Then he proved
          that the altered equations blow up. So an attempt to prove smoothness that uses only those facts cannot work. The mechanism behind his proof is a cascade, and a
          small version of it runs here.
        </p>
      </PageHeader>

      <DemoSection
        title="Infinitely Many Steps in Finite Time"
        intro="Each scale holds one number: how strongly its eddies move. Energy passes only to the next scale down, where everything happens faster."
        demo={<DyadicCascade />}
        minHeight={860}
      >
        <Formula>
          da<sub>n</sub>/dt = λ<sup>n−1</sup>a<sub>n−1</sub>² − λ<sup>n</sup>a<sub>n</sub>a<sub>n+1</sub> − νλ<sup>2αn</sup>a<sub>n</sub>
        </Formula>
        <Prose>
          Nets Katz and Nataša Pavlović studied this dyadic model in 2005 as a stand-in for the Euler and Navier–Stokes equations. Crossing a scale takes a fixed fraction
          of the time of the crossing before, so the waits add up like a geometric series to a finite total. At that moment energy reaches scales of size zero. In a fluid
          that would be a singularity.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Same Energy Account, Different Fate"
        intro="Two ways to wire the same ladder of scales. Both conserve energy exactly when there is no friction. Compare what happens at small scales."
        demo={<SameEnergyDifferentFate />}
        minHeight={820}
      >
        <Theorem name="Kiselev and Zlatoš, 2005" accent="violet">
          Without friction, every non-zero solution of wiring A that starts with a<sub>n</sub> ≥ 0 blows up in finite time. Wiring B, with smooth enough starting values, has a
          smooth solution for all time.
        </Theorem>
        <Proof label="Why energy is conserved by both" accent="violet">
          Multiply the equation for a<sub>n</sub> by a<sub>n</sub> and add over all scales. In A the gain of scale n + 1 is λ<sup>n</sup>a<sub>n</sub>²a<sub>n+1</sub>, exactly
          the loss of scale n. In B both are λ<sup>n</sup>a<sub>n</sub>a<sub>n+1</sub>². The terms cancel in pairs, whatever the values of a.
        </Proof>
        <Prose>
          Tao’s theorem makes this point about Navier–Stokes itself. He replaced the nonlinear term B(u, u) by an average of rotated, rescaled and filtered copies of it. The
          average keeps the cancellation that gives the <LessonLink slug="energy-and-dissipation">energy identity</LessonLink> and obeys the same estimates, and some
          averages blow up from smooth starts. A proof of smoothness has to use something about the true equations that the average loses.
        </Prose>
        <DeepDive title="Circuits made of water" accentColor="violet">
          <p>
            The dyadic model on its own is not enough when friction has its proper three-dimensional strength. The cascade smears over several scales at once, and friction
            wins at small ones. Tao avoided this by putting a small circuit at each scale, built from what he called quadratic logic gates: pumps, amplifiers and rotors. The
            circuit holds the energy back, then passes nearly all of it to the next scale in one abrupt step.
          </p>
          <p>
            He compared the result to a von Neumann machine, one that builds a smaller copy of itself and switches off. If such gates could be made from ideal fluid, with
            vortices as the parts, they might be assembled into a real singularity. He offered this as a possible programme, and did not claim that it could be carried out.
          </p>
          <p>
            In May 2026 Stan Palasek posted a shell model closer to the true equations, with forcing that fades quickly at small scales, which also blows up
            (arXiv:2605.13827, not yet refereed).
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="How Much Friction Stops It?"
        intro="Friction that grows faster at small scales is better at stopping the cascade. Thirteen runs per ladder show where it starts to win."
        demo={<FrictionThreshold />}
        minHeight={700}
      >
        <Prose>
          Alexey Cheskidov proved in 2008 that the model can blow up when α is below 1/3 and that it stays smooth when α is ½ or more. David Barbato, Francesco Morandin and
          Marco Romito then proved smoothness at α = 2/5, the value that matches the scaling of three-dimensional Navier–Stokes. So this caricature of the problem is
          solved, and its solutions are smooth. Both outcomes are possible for equations that look much alike, and Tao’s circuits tip the same scaling the other way.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'A cascade whose steps shorten geometrically crosses infinitely many scales in a finite time.',
          'Two models can share an energy identity and the sizes of their terms, and still one blows up while the other stays smooth.',
          'Tao proved that an averaged Navier–Stokes equation blows up, so energy methods alone cannot prove smoothness.',
          'In the dyadic model, friction that matches the three-dimensional scaling is strong enough to win.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="scaling-and-criticality" /> for why energy is too weak in three dimensions, <LessonLink slug="turbulence" /> for cascades that run steadily, and{' '}
            <LessonLink slug="the-state-of-the-problem" /> for what has been claimed since.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
