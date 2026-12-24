import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheMapOfMechanics } from '@/components/Mechanics/Limits/TheMapOfMechanics';
import { TooFast } from '@/components/Mechanics/Limits/TooFast';
import { TooSmall } from '@/components/Mechanics/Limits/TooSmall';

export const metadata: Metadata = {
  title: 'Where Classical Mechanics Ends | Classical Mechanics | MathAtlas',
  description:
    'Push a particle towards the speed of light, fire others one at a time at two slits, and place everything from a proton to a galaxy on one map. See where Newton’s laws fail, by how much, and how the newer theories turn back into them.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function WhereItEndsPage() {
  return (
    <MechanicsPageLayout slug="where-it-ends">
      <PageHeader title="Where Classical Mechanics Ends" theme="orange">
        <p>
          Everything in this module is wrong, slightly. Newton’s mechanics fails for things moving near the speed of light,
          for things as small as atoms and for gravity as strong as a black hole’s. Yet engineers use it to land
          spacecraft on comets.
        </p>
        <p>
          The newer theories do not overthrow it. They contain it, and they say exactly how big its errors are.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Too Fast"
          theme="orange"
          description={
            <p>
              Push two particles equally hard and watch one refuse to pass the speed of light, then drag the speed from a car
              to a collider and read off Newton’s error. The other panels check it with a train, a GPS clock and an orbit.
            </p>
          }
        />
        <TooFast />
        <DeepDive title="The Newtonian Limit" accentColor="orange">
          <p>
            In special relativity, which Einstein published in 1905, force is still the rate of change of momentum. What
            changes is the momentum: p = γmv, with γ = 1/√(1 − v<sup>2</sup>/c<sup>2</sup>). A constant force adds momentum
            at a constant rate for ever, so p = Ft has no limit, and solving for the speed gives
          </p>
          <p className={FORMULA}>v = (Ft/m) / √(1 + (Ft/mc)<sup>2</sup>) &lt; c</p>
          <p>
            The energy is E = γmc<sup>2</sup>. Expand it for small speeds and Newton’s kinetic energy appears as the first
            correction to a constant:
          </p>
          <p className={FORMULA}>
            E = mc<sup>2</sup> + ½mv<sup>2</sup> + ⅜mv<sup>4</sup>/c<sup>2</sup> + …
          </p>
          <p>
            The second term is ½mv<sup>2</sup> and the third is smaller by the factor ¾v<sup>2</sup>/c<sup>2</sup>, which is
            the error plotted in the demo. One small number controls the whole correspondence. For a car it is below
            10<sup>−14</sup>, so Newton was not careless; he had no way of knowing. Velocities combine as (u + v)/(1 + uv/c
            <sup>2</sup>), and the same factor decides when the 1 in the denominator is all that matters. See also:{' '}
            <Link href="/relativity/lorentz" className={LINK}>
              Relativity
            </Link>
            .
          </p>
          <p>
            For gravity the small number is GM/rc<sup>2</sup>. A clock deep in gravity runs slow by that fraction, and a
            moving one by ½v<sup>2</sup>/c<sup>2</sup>; for a GPS satellite the two are a few parts in 10<sup>10</sup>, which
            a good atomic clock notices within minutes. In 1859 Urbain Le Verrier reported that Mercury’s perihelion
            advances more than the pull of the other planets can explain, and proposed unseen matter inside its orbit. A
            planet, Vulcan, was looked for and never found. In 1915 general relativity gave the missing 43 arcseconds a century
            with nothing to adjust. What had looked like a missing planet was a missing term in the law. See also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>{' '}
            and{' '}
            <Link href="/relativity/curved-spacetime" className={LINK}>
              Curved Spacetime
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Too Small"
          theme="orange"
          description={
            <p>
              Fire electrons at two slits one at a time, then go up through atoms and molecules to a tennis ball and watch the
              fringes shrink away. In the last panel, make a quantum wave heavier until it turns into Newton’s particle.
            </p>
          }
        />
        <TooSmall />
        <DeepDive title="Planck’s Constant, and How the Classical World Returns" accentColor="orange">
          <p>
            Quantum mechanics has a scale built in: Planck’s constant, h = 6.626 × 10<sup>−34</sup> J·s. A particle of
            momentum p has a wavelength h/p; an oscillator of frequency f has energies (n + ½)hf; and position and momentum
            cannot both be sharper than Δx·Δp ≥ ħ/2, where ħ = h/2π. Each of these fades from view when the action of the motion
            (roughly momentum times distance) is enormous compared with ħ. A tennis ball crossing a court carries more than 10
            <sup>35</sup> units of it.
          </p>
          <p>
            The evidence came in steps. Clinton Davisson and Lester Germer saw electrons diffract from a nickel crystal in
            1927. In 1989 Akira Tonomura and colleagues recorded an interference pattern building up from electrons that
            arrived one at a time. In 1999 Markus Arndt, Anton Zeilinger and colleagues in Vienna diffracted C
            <sub>60</sub> molecules. As of January 2026 the heaviest objects shown to interfere are sodium clusters of more than
            7,000 atoms, over 170,000 atomic mass units, again in Vienna. There is no known size at which quantum mechanics
            stops. See also:{' '}
            <Link href="/quantum-mechanics/the-classical-world" className={LINK}>
              The Classical World
            </Link>
            .
          </p>
          <p>
            Niels Bohr made it a principle that for large quantum numbers the new theory must agree with the old: the
            correspondence principle. Paul Ehrenfest’s theorem of 1927 makes one part of it exact. For any wave, the average
            position and momentum obey
          </p>
          <p className={FORMULA}>
            d⟨x⟩/dt = ⟨p⟩/m, &nbsp;&nbsp; d⟨p⟩/dt = ⟨F(x)⟩
          </p>
          <p>
            That is Newton’s law for averages, with one catch: the average of the force is not the force at the average
            place, unless the force is proportional to distance or the packet is narrow. The fourth panel shows both cases.
            It also leaves something out. A large object’s wave could in principle be spread over a room. The modern account of why
            that is never seen is <em>decoherence</em>: air and light continually carry off information about where the object is,
            which destroys the interference between its possible places. That explains the disappearance of fringes; what it
            says about why one outcome happens is still argued over.
          </p>
          <p>
            The loop closes with{' '}
            <Link href="/classical-mechanics/least-action" className={LINK}>
              The Principle of Least Action
            </Link>
            . In Richard Feynman’s form, quantum mechanics adds up a contribution from every path, each with a phase equal to
            its action divided by ħ. When the action is huge, neighbouring paths have wildly different phases and cancel, except
            near the path where the action is stationary. That path is the classical one. See also:{' '}
            <Link href="/quantum-field-theory/the-path-integral" className={LINK}>
              The Path Integral
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Map of Mechanics"
          theme="orange"
          description={
            <p>
              Tap any object to see which theory it needs, then tighten the accuracy and watch the classical region shrink. The
              other panels list which ideas survived, and what classical mechanics still cannot answer.
            </p>
          }
        />
        <TheMapOfMechanics />
        <DeepDive title="Wrong but Correct" accentColor="orange">
          <p>
            Theories of motion are nested. Let the speed of light go to infinity and special relativity becomes Newton’s
            mechanics; let ħ go to zero, with care, and quantum mechanics does. Neither constant can actually be changed, so what
            this means is that v/c, GM/rc<sup>2</sup> and ħ divided by the action are small for the motion at hand. Within
            that domain the old theory is not a rough sketch. It is accurate to a stated number of digits, and the new theory
            is what states it.
          </p>
          <p>
            So Newton’s mechanics is wrong, in that its picture of time, of force and of what a particle is has been
            replaced. And it is correct, in that no experiment has ever contradicted it, nor ever will, where its errors are below
            what the experiment can see. The map shows why both can be true: <em>where</em> the boundary lies depends on how
            accurate you need to be.
          </p>
          <p>
            That is why engineers rightly keep using it. The Rosetta spacecraft was launched in March 2004, and on 12 November
            2014, after a journey of ten years, its lander Philae touched down on the comet 67P/Churyumov–Gerasimenko. Such
            flights are computed with Newton’s laws, and where navigators need relativity it enters as small
            correction terms added to Newton’s equations. Solving for the pull of a thruster or the push of
            sunlight matters far more.
          </p>
          <p>
            From here the atlas goes on in every direction. See also:{' '}
            <Link href="/relativity" className={LINK}>
              Relativity
            </Link>
            ,{' '}
            <Link href="/quantum-mechanics" className={LINK}>
              Quantum Mechanics
            </Link>
            ,{' '}
            <Link href="/electromagnetism" className={LINK}>
              Electromagnetism
            </Link>
            ,{' '}
            <Link href="/fluids" className={LINK}>
              Fluids
            </Link>{' '}
            and{' '}
            <Link href="/quantum-field-theory" className={LINK}>
              Quantum Field Theory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>
            Newton’s error from speed is about ¾v<sup>2</sup>/c<sup>2</sup> in kinetic energy: 10<sup>−14</sup> for a car, 1% at
            0.115c, and everything near c.
          </li>
          <li>
            Every particle has a wavelength h/mv; when it is negligible beside everything else, quantum mechanics predicts what
            Newton did.
          </li>
          <li>
            Where classical mechanics ends depends on the accuracy you need, and the newer theories say how large its errors
            are.
          </li>
          <li>
            Definite paths, universal time and instant forces gave way; symmetry, conservation, the action principle and phase
            space survived.
          </li>
        </ul>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
