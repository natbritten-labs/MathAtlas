import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SolidLiquidGas } from '@/components/Thermo/Phases/SolidLiquidGas';
import { TheEdgeOfBoiling } from '@/components/Thermo/Phases/TheEdgeOfBoiling';
import { WhereTwoPhasesBalance } from '@/components/Thermo/Phases/WhereTwoPhasesBalance';

export const metadata: Metadata = {
  title: 'Phase Changes | Thermodynamics | MathAtlas',
  description:
    'Cool a gas of sticky particles and it becomes a liquid, then a crystal. Melt and boil it, find the pressure where two phases balance, walk round the critical point, and see why a liquid can wait past its boiling point.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function PhaseChangesPage() {
  return (
    <ThermoPageLayout slug="phase-changes">
      <PageHeader title="Phase Changes" theme="rose">
        <p>
          Give the particles of a gas a little stickiness and cooling does something sudden. They gather into drops, and
          then lock into a crystal.
        </p>
        <p>Nothing about any one particle changes: the change belongs to the crowd.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Solid, Liquid, Gas"
          theme="rose"
          description={
            <p>
              Drag the temperature up and down, and drag the amber wall to squeeze. In the other tabs, warm a crystal until it melts and boils, switch
              the stickiness off, and draw a drop of any shape.
            </p>
          }
        />
        <SolidLiquidGas />
        <DeepDive title="What the Crowd Does" accentColor="rose">
          <p>
            Two neutral atoms pull on one another weakly when they are a little apart and push hard when they touch. John Lennard-Jones
            studied formulas of this shape for gases from 1924, and the one now bearing that name is
          </p>
          <p className={FORMULA}>
            u(r) = 4ε [(σ/r)<sup>12</sup> − (σ/r)<sup>6</sup>]
          </p>
          <p>
            The sixth power is the real attraction of atoms whose electron clouds slosh in step; the twelfth is a convenient steep
            wall. For argon ε/k is about 120 K and σ about 0.34 nm, and with those two numbers a computer’s argon freezes, boils and
            flows much as the real one does. The pull is short: each particle feels only its near neighbours. Everything else in the demo is
            what many such pulls do together.
          </p>
          <p>
            Cold, the crowd gains most by packing: in the plane, six neighbours each, about 3ε per particle in all. Warm, it gains more by
            spreading out, because there are vastly more ways to be spread out. Melting and boiling are the points where the two bargains change places (see also:{' '}
            <Link href="/thermodynamics/free-energy" className={LINK}>
              Free Energy
            </Link>
            ). At such a point heat goes in and the temperature does not rise. The heat, L per particle, breaks bonds, and it buys an
            entropy L/T. It was Joseph Black, around 1760, who saw that melting ice swallows heat without warming, and called the heat latent. With only a few hundred particles the
            jump is rounded off; it is sharp only in the limit of a great many.
          </p>
          <p>
            Two dimensions have a peculiarity. David Mermin proved in 1968 that a flat crystal cannot keep its places in perfect step over
            long distances at any temperature above zero: long, soft waves add up, and the particles drift, though slowly, off the grid. The directions of the bonds can
            still agree across the whole sample, and that is the order measured here. Following Kosterlitz and Thouless, Halperin, Nelson and Young argued around 1979
            that a flat crystal may melt in two gentle steps, with a “hexatic” phase between that keeps its directions and has lost its places.
            Which road a given flat system takes has been debated ever since, depends on the forces, and needs far more particles than these to tell. So the numbers here are honest for
            this flat world and should not be read as argon’s.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where Two Phases Balance"
          theme="rose"
          description={
            <p>
              Drag the level line until it cuts off equal areas, and you have the vapour pressure. Then squeeze a cylinder, drag a point across the map of water, and
              go from liquid to gas without boiling.
            </p>
          }
        />
        <WhereTwoPhasesBalance />
        <DeepDive title="Van der Waals, Maxwell and the Map" accentColor="rose">
          <p>
            In 1869 Thomas Andrews reported that carbon dioxide above 31 °C cannot be turned to liquid by any pressure, and that
            near that point it flickers and clouds over: the critical point. Johannes van der Waals’s thesis of 1873 explained it with two
            corrections to the ideal gas. Molecules take up room, so the volume free to move in is v − b; and they attract, which lowers
            the pressure by a/v<sup>2</sup>.
          </p>
          <p className={FORMULA}>
            (p + a/v<sup>2</sup>)(v − b) = RT, &nbsp;&nbsp; critical at v = 3b, &nbsp; RT = 8a/27b, &nbsp; p = a/27b<sup>2</sup>
          </p>
          <p>
            Measured in critical units the constants disappear and every fluid obeys one curve, the law of corresponding states, which is roughly true of
            real ones. It won van der Waals the Nobel Prize for physics in 1910. Below the critical temperature the curve has a loop that no fluid follows. James Clerk Maxwell argued in 1875 that the level line must cut off equal areas, or an
            engine running round the two ways at one temperature would give work from a single bath. The same condition says that the Gibbs free energies of the two phases, G = U − TS +
            pV, are equal, since at fixed temperature dG = V dp. At any other pressure one of them is lower and wins.
          </p>
          <p>
            Follow the balance as the temperature changes and both free energies must change alike. That gives the slope of any line on the map:
          </p>
          <p className={FORMULA}>dp/dT = L / (T Δv)</p>
          <p>
            due to Émile Clapeyron in 1834 and Rudolf Clausius in 1850. Steam takes up far more room than water, so the boiling line is gentle; ice and water differ little, so
            the melting line is nearly vertical; and ice takes up more room than water, so it leans back, by 0.0075 K for each atmosphere. That is far too little for skates. Where
            three lines meet, three free energies are equal at once, which fixes both temperature and pressure: 273.16 K and 611.657 Pa for water. Josiah Willard Gibbs put the count generally: with
            C substances and P phases in balance there are F = C − P + 2 quantities left to choose.
          </p>
          <p>
            The boiling line ends, at 647.096 K and 22.064 MPa for water, because the two fluids become one. Van der Waals’s picture is right about that and wrong about how: it makes each bit of fluid feel only the
            average of the rest, and near the critical point the averages swing wildly over all sizes, which is what clouds the tube. See also:{' '}
            <Link href="/thermodynamics/critical-points" className={LINK}>
              Critical Points and Universality
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Edge of Boiling"
          theme="rose"
          description={
            <p>
              Watch clusters try to grow, drag the top of the hill, and see the wait explode. Then give them a speck of dust, cool real water far below zero, and quench
              a mixture so deep that it need not wait.
            </p>
          }
        />
        <TheEdgeOfBoiling />
        <DeepDive title="Getting Started" accentColor="rose">
          <p>
            To freeze, some of the water must freeze first, and a small piece is mostly surface. Gibbs, in the 1870s, weighed the two: a ball of radius r gains Δg for each unit of volume and
            pays γ for each unit of area.
          </p>
          <p className={FORMULA}>
            ΔG(r) = −(4/3)πr<sup>3</sup>Δg + 4πr<sup>2</sup>γ, &nbsp;&nbsp; r* = 2γ/Δg, &nbsp;&nbsp; ΔG* = 16πγ<sup>3</sup>/3Δg<sup>2</sup>
          </p>
          <p>
            Below r* it shrinks, above it grows. A push twice as strong cuts the barrier to a quarter, and the barrier stands in an exponent: the rate of successful nuclei goes as e
            <sup>−ΔG*/kT</sup>. Max Volmer and Alfred Weber took this step in 1926, and Richard Becker and Werner Döring in 1935 worked it out as a random walk in size, as in the
            first tab. That is why there is a sudden limit rather than a gradual one: over a few degrees the wait goes from the age of the universe to a moment. On a surface that the new phase
            wets at angle θ only a cap is needed, and the barrier falls to (2 + cos θ)(1 − cos θ)<sup>2</sup>/4 of itself.
          </p>
          <p>
            How good is it? The theory treats a speck of a hundred molecules as a ball of bulk ice with a bulk surface tension, which is a bold thing to do. It usually gets the limiting
            temperature within a few degrees after one constant has been fitted, and it can be wrong about the rate by many powers of ten, because a small error in γ is cubed and
            multiplied by a large exponent. The sliders let you do the damage yourself.
          </p>
          <p>
            Quench deep enough and the barrier is gone. Past the spinodal the uniform mixture is like a pencil on its point, and John Cahn and John Hilliard’s equation of 1958–61 describes how it
            comes apart. The tangle then coarsens. Ilya Lifshitz and Vitaly Slyozov, and Carl Wagner independently, showed in 1961 that when material can only diffuse from sharply curved pieces to flatter ones the
            size of the pieces grows as t<sup>1/3</sup>: salad dressing left standing, alloys kept hot, ice cream kept too long. And if a liquid is cooled so fast, or is so sluggish, that its nuclei never
            get over the hill in the time allowed, it goes on as a liquid, thicker and thicker, until it no longer flows. That is a glass: a liquid that never got there.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-1 pl-5">
          <li>A little attraction between particles is enough to make liquid and crystal; without it there is no liquid at any temperature.</li>
          <li>At a phase change heat goes in and the temperature stays: the latent heat pulls particles apart and buys entropy.</li>
          <li>Two phases live together where their free energies are equal, and the line of boiling ends at a critical point one can walk round.</li>
          <li>A new phase has to start small, against its own surface: hence supercooling, superheating, and the use of dust.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
