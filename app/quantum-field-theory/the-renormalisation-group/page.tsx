import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ZoomingOut } from '@/components/QFT/RG/ZoomingOut';
import { FlowsAndFixedPoints } from '@/components/QFT/RG/FlowsAndFixedPoints';
import { RunningCouplings } from '@/components/QFT/RG/RunningCouplings';

export const metadata: Metadata = {
  title: 'The Renormalisation Group | Quantum Field Theory | MathAtlas',
  description:
    'Zoom out and a theory turns into another theory of the same kind with different constants. Block the spins of a simulated magnet and watch it look the same at every scale at its critical point, iterate renormalisation maps to their fixed points, follow the Wilson–Fisher flow that makes different materials behave identically, and run the three gauge couplings of the Standard Model up to the Planck scale.',
};

export default function TheRenormalisationGroupPage() {
  return (
    <QFTPageLayout slug="the-renormalisation-group">
      <PageHeader title="The Renormalisation Group" theme="violet">
        <p>
          Look at a system from further away and its details blur. The strange thing is that the blurred picture obeys
          laws of the same kind as the sharp one, with different constants. Following those constants as you zoom out
          explains why a handful of numbers describes all of low-energy physics, why unrelated materials share the same
          critical exponents, and why the strength of a force depends on the energy at which you measure it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Zooming Out"
          theme="violet"
          description={
            <p>
              Press the Below, At and Above buttons in turn and compare the three panels, each zoomed out three times
              further than the one before. Each temperature leaves a line in the plot underneath: watch them fan out
              from the critical one.
            </p>
          }
        />
        <ZoomingOut />
        <DeepDive title="Block Spins, Fixed Points and the Continuum Limit" accentColor="violet">
          <p>
            Leo Kadanoff proposed in 1966 that a magnet near its critical point can be described at a coarser scale by
            grouping its spins into blocks and treating each block as one spin. The blocked system is again an
            Ising-like system, with new couplings: K′ = R(K), where K stands for the whole list of couplings between
            block spins and R is the renormalisation-group transformation. The demo does the blocking by majority vote
            on 3 × 3 blocks and does not need to know R; it measures one consequence of it, the correlation between
            neighbouring spins at each level.
          </p>
          <p>
            Each step divides every length by 3 when measured in the new lattice spacing, including the correlation
            length ξ, the size of the largest typical patch of aligned spins. Away from the critical temperature ξ is
            finite, so repeated blocking shrinks it to nothing: the picture becomes either fully ordered or fully
            random. At the critical point ξ is infinite, and a third of infinity is still infinity. The critical system
            maps to a critical system, so it sits on a fixed point of R, and looks statistically the same at every
            scale.
          </p>
          <p>
            The square-lattice Ising model is one of the few interacting systems solved exactly. Hendrik Kramers and
            Gregory Wannier located its critical temperature in 1941, T<sub>c</sub> = 2/ln(1 + √2); Lars Onsager
            computed its free energy in 1944, which gives the energy the demo checks against; and the spontaneous
            magnetisation M = (1 − sinh<sup>−4</sup>(2/T))<sup>1/8</sup>, announced by Onsager in 1949, was derived in
            print by Chen-Ning Yang in 1952. The simulation uses the cluster algorithm of Ulli Wolff (1989), which flips
            whole patches at once and so does not slow to a crawl at the critical point as single-spin updates do.
          </p>
          <p>
            This is the same subject as quantum field theory. A lattice field theory has a correlation length of some
            number of lattice spacings, and a particle of mass m is a correlation length 1/m (See also: The Vacuum Is
            Not Empty). Taking the lattice spacing to zero while holding the physical mass fixed means making the
            correlation length an ever larger number of spacings, which is tuning the lattice system to a critical
            point. A continuum quantum field theory is what a lattice system looks like near a fixed point of this
            transformation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Flows and Fixed Points"
          theme="violet"
          description={
            <p>
              Work through the three tabs. Tap a starting coupling and watch it step along the map; in the third tab,
              drop points near the dashed line and see starts with very different couplings leave along one curve.
            </p>
          }
        />
        <FlowsAndFixedPoints />
        <DeepDive title="Relevant and Irrelevant Directions, and Why Universality Holds" accentColor="violet">
          <p>
            For the one-dimensional chain the transformation can be done exactly. Summing over every other spin
            leaves a chain with coupling K′ = ½ ln cosh 2K, equivalently tanh K′ = tanh<sup>2</sup> K. The only fixed
            points are K = 0 and K = ∞, and every finite K flows to zero: there is no ordered phase at any temperature
            above zero, as Ernst Ising found in 1925. In two dimensions summing over spins generates new couplings at
            every step, and some approximation is needed. The Migdal–Kadanoff scheme (Alexander Migdal, 1975;
            Kadanoff, 1976) moves bonds so that the chain calculation can be reused, giving K′ = ½ ln cosh 4K, which
            has an unstable fixed point between the two stable ones. That is the minimal picture of a phase transition:
            two sinks, for the two phases, and a fixed point on the boundary between their basins.
          </p>
          <p>
            Near a fixed point the flow can be linearised, and each direction in the space of couplings either grows
            under zooming out (relevant), shrinks (irrelevant), or does neither at first order (marginal). If the
            scale factor is b and a relevant coupling grows as b<sup>y</sup>, the correlation length diverges as
            |T − T<sub>c</sub>|<sup>−ν</sup> with ν = 1/y. The exponent is a property of the fixed point and not of the
            material. Every system whose couplings lie in the basin of the same fixed point has the same exponents, and
            this is universality: the liquid–gas critical point and the uniaxial magnet share exponents because they
            flow to the same fixed point, although one is made of molecules and the other of spins.
          </p>
          <p>
            Kenneth Wilson turned Kadanoff’s picture into a method of calculation in 1971, for which he received the
            Nobel Prize in 1982. With Michael Fisher in 1972 he noticed that the fixed point of φ<sup>4</sup> theory
            that governs the Ising class sits at weak coupling when the dimension is just below four, so that exponents
            can be expanded in ε = 4 − d. The third tab draws the first-order equations: for a one-component field ν =
            ½ + ε/12, which is 0.583 at ε = 1. The series is asymptotic; carried to high order and resummed it agrees
            with the conformal-bootstrap value 0.62997 for three dimensions. In two dimensions the exact value is 1.
          </p>
          <p>
            The number of relevant directions at a fixed point is the number of parameters that must be tuned to reach
            it. This is why the theories that describe particle physics have few parameters. Whatever happens at very
            short distances, by the time one has zoomed out to accessible energies every irrelevant coupling has shrunk
            away, and only the relevant and marginal ones, the masses and the renormalisable couplings, remain (See
            also: Infinities and Renormalisation). A renormalisable theory is what any theory looks like from far
            enough away.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Running Couplings"
          theme="violet"
          description={
            <p>
              Move across the top chart to read the three couplings at any energy, then switch on the superpartners and
              watch the triangle close. Below, slide the number of quark flavours past 16 and see the strong coupling
              change direction.
            </p>
          }
        />
        <RunningCouplings />
        <DeepDive title="Beta Functions, Asymptotic Freedom and What Unification Would Mean" accentColor="violet">
          <p>
            In particle physics zooming out means lowering the energy of the experiment, and the flowing couplings are
            the strengths of the forces. The rate of change of a coupling with the logarithm of the energy is its beta
            function. At one loop, for a gauge coupling, d(1/α)/d ln μ = −b/2π with b a number fixed by the particle
            content, so the inverse coupling is a straight line in ln μ. Ernst Stueckelberg and André Petermann
            introduced the idea in 1953, Murray Gell-Mann and Francis Low applied it to electrodynamics in 1954, and
            the equation that carries it into every correlation function is named after Curtis Callan and Kurt
            Symanzik (1970).
          </p>
          <p>
            In electrodynamics the vacuum screens a charge, like a dielectric, so the charge seen from far away is
            smaller than the charge seen close up: α grows from 1/137.036 at low energy to about 1/128 at the Z mass,
            both measured. In 1973 David Gross and Frank Wilczek, and independently David Politzer, found that in a
            non-abelian gauge theory the gluons do the opposite, anti-screening, and win as long as there are not too
            many quarks: b<sub>0</sub> = 11 − 2n<sub>f</sub>/3 for the colour group SU(3). The strong coupling
            therefore falls towards zero at high energy, which is asymptotic freedom (Nobel Prize 2004). Among
            renormalisable theories in four dimensions, non-abelian gauge theories are the only ones known to behave
            this way; Sidney Coleman and Gross showed in 1973 that no theory without them can.
          </p>
          <p>
            Run the strong coupling downwards and it grows until perturbation theory fails, at a scale Λ of a few
            hundred MeV when the calculation is done properly. A theory whose only input was a dimensionless coupling
            has produced a mass scale, and it is this scale, not the small masses of the up and down quarks, that sets
            the mass of the proton. What happens below Λ, confinement, cannot be seen in this formula (See also:
            Confinement on a Lattice; and the Particle Physics module for pictures of screening and flux tubes).
          </p>
          <p>
            A coupling that grows without limit towards high energy, as in electrodynamics or φ<sup>4</sup> theory at
            one loop, signals that the theory is at best an effective description below some scale (See also: What Is a
            Quantum Field Theory?). The near-meeting of the three gauge couplings is suggestive of a single force at
            very high energy, an idea called grand unification. It is unconfirmed: the proton decay it generally
            predicts has not been observed, superpartners have not been found, and the chart is a one-loop
            extrapolation over fourteen orders of magnitude in energy on the assumption that nothing else intervenes.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Zooming out maps a system to one of the same kind with new couplings; a critical point is a fixed point of
            that map, where the system looks the same at every scale.
          </li>
          <li>
            Near a fixed point a few directions grow (relevant) and the rest shrink (irrelevant); the growth rates give
            the critical exponents.
          </li>
          <li>
            Systems that flow to the same fixed point share exponents whatever they are made of, and low-energy physics
            needs only as many parameters as there are relevant and marginal couplings.
          </li>
          <li>
            The strengths of the forces run with energy: the strong coupling falls (asymptotic freedom) and sets the
            proton’s mass scale, and the three gauge couplings nearly, but not quite, meet.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
