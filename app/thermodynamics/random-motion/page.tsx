import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FrictionAndFluctuation } from '@/components/Thermo/Brownian/FrictionAndFluctuation';
import { SpreadingOut } from '@/components/Thermo/Brownian/SpreadingOut';
import { TheJigglingGrain } from '@/components/Thermo/Brownian/TheJigglingGrain';

export const metadata: Metadata = {
  title: 'Random Motion | Thermodynamics | MathAtlas',
  description:
    'A grain of dust in water never stops jiggling. Simulate the collisions, measure Avogadro’s number with a microscope, watch random walks add up to diffusion, and see why friction and fluctuation are one thing.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function RandomMotionPage() {
  return (
    <ThermoPageLayout slug="random-motion">
      <PageHeader title="Random Motion" theme="rose">
        <p>
          In 1827 the botanist Robert Brown watched grains from pollen jitter in water and could not make them stop. In
          1905 Albert Einstein saw that the jitter counts the atoms.
        </p>
        <p>
          The blows that keep a grain moving are also what slows it down, and from that one fact come diffusion, friction
          and a way to weigh a molecule’s pull.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Jiggling Grain"
          theme="rose"
          description={
            <p>
              Watch the grain, then hide the discs that jostle it, and drag to flick it. In the other tabs, look at its path more and
              more often, and measure how many atoms there are in a mole.
            </p>
          }
        />
        <TheJigglingGrain />
        <DeepDive title="How a Jitter Counts Atoms" accentColor="rose">
          <p>
            Brown was looking at particles from inside pollen grains and supposed at first that they were alive. So Brown tried
            dust: soot, glass, metals, rocks, even a chip of the Sphinx. Everything ground finely enough did the same,
            and it never stopped. For most of the century the motion was put down to currents, evaporation or light.
          </p>
          <p>
            A grain in water is hit by molecules more than a million million million times a second, and the blows nearly cancel. Einstein’s point
            in 1905 was that what is left over can be predicted without following a single one. By equipartition a grain has
            on average as much kinetic energy as any molecule, but its velocity lasts so short a time, a tenth of a microsecond
            for a one-micrometre grain in water, that nobody then could hope to see it. What one can see is how far it gets. Its
            steps have no memory, so their squares add, and along each axis
          </p>
          <p className={FORMULA}>
            ⟨Δx<sup>2</sup>⟩ = 2Dt, &nbsp;&nbsp; D = kT/6πηa
          </p>
          <p>
            for a ball of radius a in a liquid of viscosity η. The first formula holds in any number of dimensions (so the mean
            squared distance is 4Dt in the plane and 6Dt in space); the second, the Stokes–Einstein relation, contains k = R/N.
            R was known from gases and everything else could be measured with a clock, a ruler and a thermometer, so the
            jitter gives N. Marian Smoluchowski reached the same law by another route in 1906, and Paul Langevin in 1908 gave
            the derivation now most used: Newton’s law with a drag −ζv and a random force, whose solution
          </p>
          <p className={FORMULA}>
            ⟨Δx<sup>2</sup>⟩ = 2D [t − τ(1 − e<sup>−t/τ</sup>)], &nbsp;&nbsp; τ = m/ζ, &nbsp;&nbsp; D = kT/ζ
          </p>
          <p>
            begins as (kT/m)t<sup>2</sup>, a grain coasting at its thermal speed, and turns into 2Dt. Seen more and more
            often, the zigzag lengthens as 1/√Δt, which is why measured “speeds” of grains had never made sense. In 2010 a
            group at the University of Texas (Li, Kheifets, Medellin and Raizen) followed a glass bead in air, held by
            light, quickly enough to see the coasting itself.
          </p>
          <p>
            Jean Perrin and students did the counting in 1908–09. They sorted grains of gamboge, a resin, until they had thousands of one size, followed them
            at intervals of 30 seconds, and found N between 6 and 7 × 10<sup>23</sup> by this and several quite different methods. That the
            methods agreed is what persuaded the sceptics: Wilhelm Ostwald, who had held that atoms were a convenient fiction, gave in.
            Perrin had the Nobel Prize for physics in 1926. See also:{' '}
            <Link href="/thermodynamics/a-gas-in-a-box" className={LINK}>
              A Gas in a Box
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Spreading Out"
          theme="rose"
          description={
            <p>
              Paint thousands of wandering molecules and watch them spread as the diffusion equation says. Then drag a distance
              and see how long diffusion takes to cross it.
            </p>
          }
        />
        <SpreadingOut />
        <DeepDive title="From Random Steps to a Law" accentColor="rose">
          <p>
            Take two neighbouring slices of water, with more dye in the first. In a short time the same share of each
            slice steps across the boundary between them, so more crosses from the fuller. The net flow is proportional to the difference,
            which is what Adolf Fick wrote down in 1855, following Joseph Fourier’s law for heat:
          </p>
          <p className={FORMULA}>flux = −D × slope of the concentration</p>
          <p>
            Whatever flows in and does not flow out piles up, so the concentration c obeys ∂c/∂t = D ∂<sup>2</sup>c/∂x
            <sup>2</sup>. It is Fourier’s heat equation of 1822, and from a point it gives a bell curve of variance 2Dt. No molecule is pushed. Each
            goes either way alike, and the crowd as a whole runs downhill. See also:{' '}
            <Link href="/fourier/heat-equation" className={LINK}>
              The Heat Equation
            </Link>
            .
          </p>
          <p>
            Because distance grows only as the square root of time, ten times as far takes a hundred times as long: across a cell in tens of
            milliseconds, across a metre in years. A body much bigger than a millimetre must therefore move its oxygen by pumping, and does; only the last
            fraction of a millimetre, from capillary to cell, is left to diffusion. A lone molecule looking for a target
            has another difficulty. George Pólya proved in 1921 that a walk on a line or a square lattice is certain to come
            home, and that on a cubic lattice it does so with probability only 0.3405. See also:{' '}
            <Link href="/probability/random-walks" className={LINK}>
              Random Walks
            </Link>
            .
          </p>
          <p>
            Now add a steady force F, such as a weight. A grain with mobility μ drifts at speed μF, and if the drift has piled
            grains up against a floor, diffusion carries them back. Balance asks for cμF = D × slope of c, so c must be an exponential with
            exponent μFx/D. But in equilibrium Boltzmann says it is Fx/kT. The two agree only if
          </p>
          <p className={FORMULA}>D = μkT</p>
          <p>
            which is Einstein’s relation. It is how D = kT/6πηa was found: from Stokes’ drag, put in at the place where Boltzmann’s
            law says diffusion must hold its own. Osmotic pressure is the push of the same wandering: for a dilute solution it is
            that of a gas of the dissolved molecules, as Jacobus van ’t Hoff found in the 1880s. See also:{' '}
            <Link href="/thermodynamics/the-boltzmann-distribution" className={LINK}>
              The Boltzmann Distribution
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Friction and Fluctuation"
          theme="rose"
          description={
            <p>
              Drag on the grain to pull it through the gas, and watch the survey compare pulled grains with ones left alone. Then kick it, trap it
              with light, listen to a resistor, and make a ratchet run.
            </p>
          }
        />
        <FrictionAndFluctuation />
        <DeepDive title="The Fluctuation–Dissipation Theorem" accentColor="rose">
          <p>
            A grain at rest is hit equally from all sides, on average, but not exactly: that is the fluctuation. A
            grain on the move meets more and harder blows in front than behind: that is friction. They are the same blows. If
            friction alone acted, the grain would stop, and be colder than its surroundings; if the kicks alone acted, it
            would gain energy for ever. To stay at temperature T the two must be in proportion, and kT is the proportion: D/μ
            = kT, whatever the size of the grain, the density of the gas or the law of the collisions. Where you know the friction you
            know the noise.
          </p>
          <p>
            The velocity’s memory says the same. The correlation ⟨v(0)v(t)⟩ falls as (kT/m)e<sup>−t/τ</sup>, its area is D
            (one of the Green–Kubo formulas), and a small push dies away along the same curve: a system does not know whether it was
            pushed or got there by chance. Lars Onsager made that a principle in 1931. For a spring of stiffness κ, such as an optical trap, the motion has spread kT/κ
            and a spectrum
          </p>
          <p className={FORMULA}>
            S(f) = 4kTζ / [κ<sup>2</sup> + (2πfζ)<sup>2</sup>], &nbsp;&nbsp; corner at f = κ/2πζ
          </p>
          <p>
            from either of which the trap can be calibrated. In a resistor the jostled things are electrons and the friction is the
            resistance. John Johnson measured the noise in 1928, Harry Nyquist derived it the same year, and it gave another value of k:
          </p>
          <p className={FORMULA}>
            ⟨V<sup>2</sup>⟩ = 4kTRΔf
          </p>
          <p>
            Herbert Callen and Theodore Welton proved the general theorem in 1951, quantum mechanics included: anything
            that can soak up energy must also fluctuate. So it sets a floor under measurement. A lighter mirror, a smaller coil, a more
            sensitive amplifier is also a better listener to its own warmth, and the remedies are to cool it or to make what
            holds it as free from friction as possible.
          </p>
          <p>
            Could one live on the fluctuations? Smoluchowski argued in 1912 that a trapdoor or ratchet small enough to be moved by molecules is shaken by its own
            warmth too, and Richard Feynman later worked the case through: at one temperature it goes nowhere. The static sawtooth
            shows this. The flashing one does run, because something outside puts energy in at every flash. Molecular motors are
            in that position. Kinesin walks in steps of 8 nm against loads of several piconewtons, and burns one ATP, about 20 kT, for each. See also:{' '}
            <Link href="/thermodynamics/maxwells-demon" className={LINK}>
              Maxwell’s Demon
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-1 pl-5">
          <li>A grain never stops because the molecules never do: its average kinetic energy is the same as theirs.</li>
          <li>How far it wanders, 2Dt along each axis with D = kT/6πηa, tells how many atoms there are in a mole.</li>
          <li>Many random steps make a smooth law: flux is −D times the slope, and ten times as far takes a hundred times as long.</li>
          <li>Friction and fluctuation are the same collisions: D = μkT, and whatever drags must also jiggle.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
