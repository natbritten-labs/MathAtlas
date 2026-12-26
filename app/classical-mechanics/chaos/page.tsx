import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { MechanicsPageLayout } from '@/components/Mechanics/MechanicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AHairApart } from '@/components/Mechanics/Chaos/AHairApart';
import { SlicingTheMotion } from '@/components/Mechanics/Chaos/SlicingTheMotion';
import { TheThreeBodyProblem } from '@/components/Mechanics/Chaos/TheThreeBodyProblem';

export const metadata: Metadata = {
  title: 'Chaos | Classical Mechanics | MathAtlas',
  description:
    'Perfectly lawful motion can still be unpredictable. Release two double pendulums a billionth of a degree apart, slice a motion to see order and chaos side by side, and throw three stars together.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function ChaosPage() {
  return (
    <MechanicsPageLayout slug="chaos">
      <PageHeader title="Chaos" theme="orange">
        <p>
          Nothing in this module so far has been random. The laws fix the future exactly from the present. And yet for
          some perfectly simple machines, of which two rods and two hinges are enough, the future cannot be predicted in
          practice.
        </p>
        <p>
          The smallest uncertainty about the present doubles, and doubles again, until it is the size of the machine.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Hair Apart"
          theme="orange"
          description={
            <p>
              Drag a bob and let go. A second, lime pendulum starts beside the first with one angle changed by a hair:
              compare a small swing with a large one, shrink the hair to a billionth of a degree, then reverse time.
            </p>
          }
        />
        <AHairApart />
        <DeepDive title="Determinism Without Predictability" accentColor="orange">
          <p>
            With angles θ<sub>1</sub> and θ<sub>2</sub> measured from straight down, equal masses m and equal rods l, the
            Lagrangian of the double pendulum fits on two lines:
          </p>
          <p className={FORMULA}>
            L = ml<sup>2</sup>(θ̇<sub>1</sub>
            <sup>2</sup> + ½θ̇<sub>2</sub>
            <sup>2</sup> + θ̇<sub>1</sub>θ̇<sub>2</sub> cos(θ<sub>1</sub> − θ<sub>2</sub>)) + mgl(2 cos θ<sub>1</sub> + cos θ
            <sub>2</sub>)
          </p>
          <p>
            For small swings the equations become linear, and every motion is a sum of two normal modes with ω
            <sup>2</sup> = (2 ∓ √2)g/l. See also:{' '}
            <Link href="/classical-mechanics/oscillations" className={LINK}>
              Oscillations and Resonance
            </Link>{' '}
            and{' '}
            <Link href="/classical-mechanics/least-action" className={LINK}>
              The Principle of Least Action
            </Link>
            . For large ones there is no such formula, and the motion is sensitive to its start: a small separation grows on
            average as d(t) ≈ d<sub>0</sub>e<sup>λt</sup>, where λ is the <em>Lyapunov exponent</em>. To estimate it, the
            demo follows a companion 10<sup>−8</sup> away, notes how far it has strayed every tenth of a second, and pulls
            it back along the same direction before it can stray far. The average of the logarithms of those growth factors,
            per second, is λ.
          </p>
          <p>
            If a forecast is spoiled when the error reaches Δ, it lasts for a time T ≈ (1/λ) ln(Δ/d<sub>0</sub>). The
            logarithm is the whole difficulty. Ten times the accuracy buys the fixed extra time ln 10/λ, and doubling T
            means squaring Δ/d<sub>0</sub>. The same arithmetic applies to the computer. Rounding in the sixteenth digit is
            a hair of its own, which is why the reversed motion fails to come home after a while, and why the picture beyond
            the red line is a typical motion of the pendulum and not the true future of its start. None of this involves
            losing energy. A system with friction would be easier to predict, since it comes to rest.
          </p>
          <p>
            In 1814 Pierre-Simon Laplace imagined an intelligence that knew every force and every position at one moment,
            and for which nothing would be uncertain. In a chaotic world such a demon would need infinite precision: any
            finite number of decimal places runs out. Henri Poincaré met the phenomenon in the three-body problem in 1889
            and 1890. Edward Lorenz ran into it in 1961, when he restarted a computer model of the weather from printed
            numbers rounded to three decimal places, and published it in 1963 as “Deterministic Nonperiodic Flow”. The
            “butterfly effect” comes from the title of a talk he gave in 1972. The growth of small errors in the atmosphere is
            the reason that detailed weather forecasts are limited to about two weeks. See also:{' '}
            <Link href="/fractals/lorenz" className={LINK}>
              Lorenz Attractor
            </Link>{' '}
            in Fractals and{' '}
            <Link href="/diff-equations/lorenz" className={LINK}>
              Chaos &amp; the Lorenz Attractor
            </Link>{' '}
            in Differential Equations.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Slicing the Motion"
          theme="orange"
          description={
            <p>
              Instead of following a motion, mark one dot each time it passes a checkpoint. Click to drop starting points
              and turn up the kick: a regular motion draws a curve, a chaotic one sprinkles an area.
            </p>
          }
        />
        <SlicingTheMotion />
        <DeepDive title="Islands, Seas and the KAM Theorem" accentColor="orange">
          <p>
            Marking a motion only when it crosses a chosen surface turns a continuous flow into a map from one dot to the
            next, a <em>Poincaré section</em>. For a system with two coordinates at a fixed energy the section is a plane,
            and the map preserves area in it, provided the axes are a coordinate and the momentum that goes with it. That
            follows from the conservation of phase-space volume. See also:{' '}
            <Link href="/classical-mechanics/phase-space" className={LINK}>
              Phase Space and Hamilton’s Equations
            </Link>
            .
          </p>
          <p>
            Some systems have as many independent conserved quantities as coordinates. They are called{' '}
            <em>integrable</em>: the pendulum, the two-body problem, and the rotor at K = 0. Each motion of an integrable
            system that stays in a bounded region is confined to a doughnut-shaped surface in phase space, an <em>invariant torus</em>, and goes round it at
            fixed frequencies. Sliced, a torus is a curve. What happens when such a system is slightly disturbed was answered
            by Andrei Kolmogorov in 1954, Vladimir Arnold in 1963 and Jürgen Moser in 1962, the <em>KAM theorem</em>: if the
            disturbance is small and smooth enough, most of the tori survive, slightly bent. The ones that break are those
            whose frequencies are in, or very near, a simple ratio. That is part of the reason the Solar System, a set of
            two-body problems that gently disturb one another, is not obviously chaotic.
          </p>
          <p>
            At a resonance the disturbance keeps arriving at the same phase, so its small effects add up. A broken torus
            leaves behind a chain of islands with unstable points between them, and round each unstable point a thin layer
            of chaos. The islands have island chains of their own, at every scale. Boris Chirikov’s rule of thumb, begun in
            1959 and reviewed in 1979, is that chaos becomes widespread when neighbouring resonances grow wide enough to
            overlap. In the standard map a spanning curve is a barrier, because a map of the plane that preserves area
            cannot carry a point across one. The last of them, whose frequency is related to the golden ratio, breaks near K = 0.971635, a
            value found by John Greene in 1979.
          </p>
          <p>
            Once no barrier is left, momentum wanders like a random walk although nothing is random. If the angles at
            successive kicks were independent, the mean of p<sup>2</sup> would grow by ½K<sup>2</sup> each time. Correlations
            between kicks make the true rate rise and fall about that as K changes. The double pendulum shows the same
            passage from order to chaos as its energy rises. At extremely high energy it becomes regular again, since gravity
            then hardly matters, and without gravity the pendulum’s angular momentum is conserved as well as its energy.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Three-Body Problem"
          theme="orange"
          description={
            <p>
              Watch three masses to the end of their dance, then drag them into place and throw them yourself. Try the rare
              arrangements that last, nudge each one, and fly a probe past the Lagrange points.
            </p>
          }
        />
        <TheThreeBodyProblem />
        <DeepDive title="Poincaré’s Mistake and the Future of the Solar System" accentColor="orange">
          <p>
            Two bodies move on conic sections, exactly and for ever. See also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            . With three, the conserved quantities run out before the unknowns do. In the 1880s a prize was announced in
            honour of the sixtieth birthday of King Oscar II of Sweden, which fell in 1889, and Poincaré won it with a memoir
            on the three-body problem. While it was being printed he found a serious error in it. The corrected version, published in 1890,
            contains something he had at first ruled out: the curves leaving and approaching an unstable periodic motion can cross, and if they
            cross once they cross infinitely often, in what is now called a <em>homoclinic tangle</em>. It is often taken as the birth
            of chaos theory. In 1912 Karl Sundman did find a series in powers of the cube root of the time that solves almost every three-body
            problem, but it converges so slowly that it is of no practical use.
          </p>
          <p>
            The exceptions in the demo are exact or nearly so. Leonhard Euler found the turning straight line in 1767 and
            Joseph-Louis Lagrange the turning triangle in 1772. Gabriel Gascheau showed in 1843 that the triangle is stable
            to small disturbances only if (m<sub>1</sub>m<sub>2</sub> + m<sub>2</sub>m<sub>3</sub> + m<sub>3</sub>m
            <sub>1</sub>)/(m<sub>1</sub> + m<sub>2</sub> + m<sub>3</sub>)<sup>2</sup> is less than 1/27, which for a light
            third body means a mass ratio of about 25 or more between the other two. The Sun and Jupiter pass easily: thousands of
            Trojan asteroids keep 60° ahead of Jupiter and 60° behind. The Earth and the Moon pass too, at 81 to 1, though there the pull of
            the Sun complicates matters. The figure-eight’s stability is delicate: it survives only for masses very nearly
            equal and nudges that are small.
          </p>
          <p>
            When the third body is too light to matter and the other two move on circles, the energy of the probe in the
            turning frame is conserved. It is usually given as the Jacobi constant, C = 2U − v<sup>2</sup>, with
          </p>
          <p className={FORMULA}>
            U = ½(x<sup>2</sup> + y<sup>2</sup>) + (1 − μ)/r<sub>1</sub> + μ/r<sub>2</sub>
          </p>
          <p>
            Since v<sup>2</sup> cannot be negative, the probe can never enter a place where 2U is less than C. The walls meet at
            the Lagrange points, where U is level and the forces, centrifugal included, balance. For a light second body L<sub>1</sub> and L
            <sub>2</sub> lie about (μ/3)<sup>1/3</sup> of the separation on either side of it: for the Sun and the Earth, 1.5
            million km. Both are unstable, with errors growing more than tenfold in a couple of months, so a spacecraft there has to correct its
            course now and then.
          </p>
          <p>
            The planets themselves are chaotic, gently. In 1988 Gerald Sussman and Jack Wisdom found it in the motion of Pluto, and in 1989 Jacques
            Laskar found that errors in the positions of the inner planets multiply by e about every five million years;
            Sussman and Wisdom confirmed a similar figure for the whole system in 1992. So nobody can say where the Earth will be in its
            orbit a hundred million years from now. Its orbit is another matter: simulations find large changes
            to be very unlikely over billions of years. In a set run by Laskar and Mickaël Gastineau in 2009, Mercury’s orbit became strongly
            elongated within five billion years in about one run in a hundred. See also:{' '}
            <Link href="/billiards/chaos-in-the-stadium" className={LINK}>
              Chaos in the Stadium
            </Link>{' '}
            in Mathematical Billiards.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Chaos is lawful motion whose small differences grow exponentially, at a rate called the Lyapunov exponent.</li>
          <li>Each extra decimal place of accuracy buys only a fixed extra time of forecast, ln 10 divided by that exponent.</li>
          <li>Order and chaos live side by side: in a Poincaré section regular motions draw curves and chaotic ones fill areas.</li>
          <li>Three bodies under gravity have no general formula, though a few special motions and some firm limits can be found.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/chaos/poincares-discovery">Poincaré’s Discovery</ModuleLink> for the tangle, and{' '}
          <ModuleLink href="/chaos/the-solar-system">Is the Solar System Stable?</ModuleLink> for the planets.
        </p>
      </SummaryCard>
    </MechanicsPageLayout>
  );
}
