import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FluctuationsOfEverySize } from '@/components/Thermo/Critical/FluctuationsOfEverySize';
import { GrowingToTheEdge } from '@/components/Thermo/Critical/GrowingToTheEdge';
import { SameNumbersDifferentStuff } from '@/components/Thermo/Critical/SameNumbersDifferentStuff';

export const metadata: Metadata = {
  title: 'Critical Points and Universality | Thermodynamics | MathAtlas',
  description:
    'At its critical point a magnet, a fluid and a forest fire look alike. Zoom out on fluctuations of every size, measure the exponents, and find different systems sharing the same numbers.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

const TABLE: { name: string; values: string[] }[] = [
  { name: 'Ising, plane (exact)', values: ['0 (log)', '1/8', '7/4', '15', '1', '1/4'] },
  { name: 'three colours, plane', values: ['1/3', '1/9', '13/9', '14', '5/6', '4/15'] },
  { name: 'percolation, plane', values: ['−2/3', '5/36', '43/18', '91/5', '4/3', '5/24'] },
  { name: 'Ising and fluids, space', values: ['0.1101', '0.3264', '1.2371', '4.790', '0.62997', '0.03630'] },
  { name: 'mean field', values: ['0', '1/2', '1', '3', '1/2', '0'] },
];

export default function CriticalPointsPage() {
  return (
    <ThermoPageLayout slug="critical-points">
      <PageHeader title="Critical Points and Universality" theme="rose">
        <p>
          Heat water in a sealed flask, filled just so, to 374 °C, and at one point it turns milky: patches of liquid and vapour of every size at
          once. A magnet does the same at its critical point, and so does a forest just dense enough to burn.
        </p>
        <p>Near such points the details stop mattering.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Fluctuations of Every Size"
          theme="rose"
          description={
            <p>
              Compare the four magnifications at the critical temperature, then just above and just below it. In the other tabs, measure how far
              spins agree, and shine light through.
            </p>
          }
        />
        <FluctuationsOfEverySize />
        <DeepDive title="No Scale at All" accentColor="rose">
          <p>
            Two spins a distance r apart agree more often than chance. Away from the critical point the excess dies away as e<sup>−r/ξ</sup>, and the
            correlation length ξ is the size of the largest patches. On the square lattice Lars Onsager’s solution gives it exactly: above T<sub>c</sub>,
            along a row,
          </p>
          <p className={FORMULA}>
            1/ξ = −ln tanh(J/kT) − 2J/kT, &nbsp; so that &nbsp; ξ ∝ 1/(T − T<sub>c</sub>) near T<sub>c</sub>: &nbsp; ν = 1
          </p>
          <p>
            At T<sub>c</sub> it is infinite and the decay is a power, ⟨s<sub>0</sub>s<sub>r</sub>⟩ ≈ 0.703 r<sup>−1/4</sup> (the dashed line in the
            second tab is worked out, at every temperature, as a determinant with r rows). An exponential has a length in it and a power has none: double
            r and r<sup>−1/4</sup> falls by the same factor wherever you start. That is what <em>scale invariance</em> means, and it is why zooming out
            changes nothing. In the plane it goes further, and critical systems look the same under every map that keeps angles, which is called conformal
            invariance.
          </p>
          <p>
            Leo Kadanoff argued in 1966 from blocks of spins like the ones in the pictures: near T<sub>c</sub> blocks behave like spins at a slightly
            different temperature, so each zoom moves T further from T<sub>c</sub>, and the exponents say how fast. Kenneth Wilson turned this in 1971
            into a method of calculation, the renormalisation group, and won the Nobel Prize for physics in 1982. Zooming out forgets details one after another, and
            systems that differ only in what is forgotten end up the same. See also:{' '}
            <Link href="/quantum-field-theory/the-renormalisation-group" className={LINK}>
              The Renormalisation Group
            </Link>
            , where the blocking is followed step by step.
          </p>
          <p>
            Light is scattered most by patches about the size of its wave, which is why a clear fluid becomes milky as ξ grows past some hundreds of
            nanometres. Marian Smoluchowski in 1908 and Albert Einstein in 1910 explained this <em>critical opalescence</em> by fluctuations of density. The brightness at wave number q goes as q<sup>−2+η</sup> at the critical point, with
            η = 1/4 in the plane and 0.036 in space. See also:{' '}
            <Link href="/thermodynamics/phase-changes" className={LINK}>
              Phase Changes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Same Numbers, Different Stuff"
          theme="rose"
          description={
            <p>
              Lay a line through the points and read off an exponent, then rename the magnet a fluid. In the other tabs, drag the dot until
              four curves become one, and find out which changes to a model move the exponent.
            </p>
          }
        />
        <SameNumbersDifferentStuff />
        <DeepDive title="Universality" accentColor="rose">
          <p>
            Near a critical point everything goes as a power of t = |T − T<sub>c</sub>|/T<sub>c</sub>, and each power has a name. The heat
            capacity grows as t<sup>−α</sup>, the order (a magnetisation, or the difference between two densities) as t<sup>β</sup>, the
            susceptibility or compressibility as t<sup>−γ</sup>, the correlation length as t<sup>−ν</sup>. At T<sub>c</sub> itself the order answers a field as
            h<sup>1/δ</sup>, and correlations fall as r<sup>−(d−2+η)</sup> in d dimensions.
          </p>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-1 pr-3 font-medium" />
                  {['α', 'β', 'γ', 'δ', 'ν', 'η'].map((s) => (
                    <th key={s} className="py-1 pr-3 font-medium">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TABLE.map((row) => (
                  <tr key={row.name} className="border-b border-border/50">
                    <td className="py-1 pr-3">{row.name}</td>
                    {row.values.map((v, i) => (
                      <td key={i} className="py-1 pr-3 font-mono">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            They are not independent. If there is a single length that matters, ξ, then any two fix the rest:
          </p>
          <p className={FORMULA}>
            α + 2β + γ = 2, &nbsp;&nbsp; γ = β(δ − 1), &nbsp;&nbsp; γ = ν(2 − η), &nbsp;&nbsp; 2 − α = dν
          </p>
          <p>
            Every row of the table obeys all four (mean field obeys the last in four dimensions, above which it is right). The first was proved as an
            inequality by G. S. Rushbrooke in 1963, and Benjamin Widom in 1965 showed how all the thermodynamic ones follow from one assumption about the shape of the curves: that they collapse.
            The three-dimensional values come from ν and η, found by the conformal bootstrap, which asks only that the theory at the critical point be
            consistent. No one has solved the model.
          </p>
          <p>
            Edward Guggenheim in 1945 plotted the densities of eight fluids in units of their critical points. They fell on one curve, with exponent
            near 1/3; van der Waals’s equation, like every theory that replaces neighbours by their average, gives 1/2. Alongside it stood one solved
            model, Onsager’s, with 1/8. The resolution is that exponents are sorted into classes by the number of dimensions, the symmetry of what
            orders, and whether forces are short, and by nothing else. A fluid near its critical point belongs with a magnet whose spins point only up or down: both
            choose between two. Helium becoming superfluid chooses an angle, and is in a different class. The critical temperature is no part of this: 2.269 on the square lattice, 4/ln 3 =
            3.641 on the triangular one. See also:{' '}
            <Link href="/thermodynamics/the-ising-model" className={LINK}>
              The Ising Model
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Growing to the Edge"
          theme="rose"
          description={
            <p>
              Thicken the forest until one cluster crosses it, and light it on either side of that density. In the other tabs, watch the edge sharpen,
              magnify its clusters, start outbreaks, and drop sand.
            </p>
          }
        />
        <GrowingToTheEdge />
        <DeepDive title="Percolation, Branching and Sand" accentColor="rose">
          <p>
            Simon Broadbent and John Hammersley posed the question in 1957: fill a porous stone with random channels, and does water get through?
            Below p<sub>c</sub> never, in an endless stone; above it always. Harry Kesten proved in 1980 that for the bonds of a square lattice p<sub>c</sub> is
            exactly ½. For its sites 0.592746 is known only from simulation. The same question describes a jelly setting, when its molecules join into one
            that spans the pot, and a bed of coffee grounds with or without a way through for the water.
          </p>
          <p>
            There is no energy here and no temperature, and yet there are exponents. At p<sub>c</sub> in the plane the number of clusters with s sites falls as
            s<sup>−187/91</sup>, the largest has about L<sup>91/48</sup> sites, and above p<sub>c</sub> an endless cluster holds a share (p − p<sub>c</sub>)<sup>5/36</sup>. The
            dimension and the exponents are tied by 91/48 = 2 − β/ν. These fractions were found by physicists around 1980. Stanislav Smirnov proved in
            2001 that critical percolation on the triangular lattice is conformally invariant, and with Wendelin Werner that its exponents
            are the predicted ones, using the random curves Oded Schramm had introduced in 2000 to describe the edges of such clusters. For the square lattice there is still no
            proof. See also:{' '}
            <Link href="/fractals/fractal-geometry" className={LINK}>
              Fractal Geometry
            </Link>
            .
          </p>
          <p>
            A branching process is percolation with no loops. If each case makes a Poisson number of others with mean R, the chance of exactly n cases in all is
          </p>
          <p className={FORMULA}>
            e<sup>−Rn</sup> (Rn)<sup>n−1</sup> / n!, &nbsp;&nbsp; which at R = 1 tends to &nbsp; n<sup>−3/2</sup>/√(2π)
          </p>
          <p>
            (Émile Borel, 1942). The 3/2 is the mean-field value, the same for an outbreak, a chain reaction in uranium or a family name: what
            happens when nothing that grows ever meets itself.
          </p>
          <p>
            In all of these someone has to turn a knob to the critical value. In 1987 Per Bak, Chao Tang and Kurt Wiesenfeld proposed a pile that turns its own.
            Grains are added slowly, and can only leave over the edge, so the pile steepens until they do. Deepak Dhar showed in 1990 that the order of toppling makes no difference to the pile
            that is left, and that this makes much of the model exactly solvable, including the mean avalanche in the demo. They suggested that <em>self-organised
            criticality</em> is why power laws are so common in nature, in earthquakes, solar flares and forest fires. That is disputed. Many reported power laws are not
            clean, many clean ones have other explanations, and the model itself stops being critical as soon as grains can be lost on the way. A straight
            line on a log–log chart is the beginning of an argument. See also:{' '}
            <ModuleLink href="/cellular-automata/sandpiles">Sandpiles</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-1 pl-5">
          <li>At a critical point there are fluctuations of every size, so the picture is the same at every magnification.</li>
          <li>Without a length to set the scale, everything goes as a power, and the powers can be measured.</li>
          <li>The powers depend on dimension, symmetry and the reach of forces, not on what the system is made of.</li>
          <li>Connection alone is enough: a forest, an outbreak and a sandpile have critical points with no temperature at all.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
