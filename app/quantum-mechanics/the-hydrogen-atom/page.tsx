import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { OrbitalDemo } from '@/components/QuantumMechanics/Hydrogen/OrbitalDemo';
import { LevelsDemo } from '@/components/QuantumMechanics/Hydrogen/LevelsDemo';
import { SloshDemo } from '@/components/QuantumMechanics/Hydrogen/SloshDemo';
import { LinesDemo } from '@/components/QuantumMechanics/Hydrogen/LinesDemo';

export const metadata: Metadata = {
  title: 'The Hydrogen Atom | Quantum Mechanics | MathAtlas',
  description:
    'Turn and slice the exact orbitals of hydrogen, watch a mixture of two states sway and shine, and compare ten computed wavelengths with the measured ones.',
};

export default function HydrogenAtomPage() {
  return (
    <QuantumMechanicsPageLayout slug="the-hydrogen-atom">
      <PageHeader title="The Hydrogen Atom" theme="emerald">
        <p>
          One electron, one proton, and the electric pull between them. Schrödinger’s equation can be solved exactly here, and the answer accounts for the colours of hydrogen, its size, and why it does not collapse.
        </p>
      </PageHeader>

      <DemoSection title="Orbitals" try="Choose n, l and m, turn the cloud, and cut it in half." demo={<OrbitalDemo />} minHeight={960}>
        <Prose>
          Three whole numbers name each state. The energy depends on n. The angular momentum is set by l, which runs from 0 to n − 1 and is written s, p, d, f, and its part along an axis by m. The cloud shows where the electron is likely to be found, and its colours show the phase of the wave.
        </Prose>
        <DeepDive title="Real orbitals and turning ones" accentColor="emerald">
          <p>
            States with m and −m have the same energy, so any sum of them is also a state of that energy. Adding them gives standing waves such as p<sub>x</sub> and p<sub>y</sub>, which chemists prefer because they point along bonds. Taken separately they carry the angular momentum ±mħ about the axis, and their clouds are the same all the way round. Neither set is the true one. They describe the same possibilities in two ways, like measuring a map in north and east or in northeast and northwest.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Distance and Energy" try="Hold n and raise l. The cloud moves and the energy stays." demo={<LevelsDemo />} minHeight={860}>
        <Prose>
          Each state is a wave on a sphere, as in <Link className={LINK} href="/quantum-mechanics/angular-momentum">Angular Momentum</Link>, times a wave in the distance r. The second one is a wave in a well, with the electric attraction pulling in and the angular momentum pushing out. Its levels are
        </Prose>
        <Formula>
          E<sub>n</sub> = −13.6 eV / n²
        </Formula>
        <DeepDive title="The levels, derived" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Schrödinger, 1926"
            accent="emerald"
            statement={<>The bound states of an electron near a fixed proton have energies −R/n², where R = me⁴/(32π²ε₀²ħ²) and n = 1, 2, 3, …</>}
          >
            <p>
              Measure lengths in Bohr radii and energies in units of R, and write ψ = (u(r)/r) Y<sub>lm</sub>. The equation becomes u″ = [l(l + 1)/r² − 2/r + κ²] u, where the energy is −κ². Far out u behaves as e<sup>−κr</sup> and near the nucleus as r<sup>l+1</sup>, so put u = r<sup>l+1</sup> e<sup>−κr</sup> Σ c<sub>k</sub>r<sup>k</sup>. Matching powers of r gives
            </p>
            <p className="text-center">c<sub>k+1</sub> = 2 [κ(k + l + 1) − 1] c<sub>k</sub> / [(k + 1)(k + 2l + 2)].</p>
            <p>
              If the series never ended, the ratio of its terms would approach 2κ/k, that of e<sup>2κr</sup>, and u would blow up. So some bracket vanishes: κ(k + l + 1) = 1 for a whole number k ≥ 0. With n = k + l + 1, the energy is −1/n², and l can be anything from 0 to n − 1. ∎
            </p>
          </TheoremProof>
          <p>
            That the energy ignores l is special to a pull that weakens as 1/r². The same law keeps the planets’ ellipses from turning, and both facts come from one hidden symmetry: see <ModuleLink href="/classical-mechanics/symmetry-and-conservation">Symmetry and Conservation</ModuleLink>. In atoms with more electrons it no longer holds, which shapes <Link className={LINK} href="/quantum-mechanics/building-the-periodic-table">the periodic table</Link>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="An Atom That Shines" try="Mix two states and watch the white dot. Then try a pair whose average never moves." demo={<SloshDemo />} minHeight={1000}>
        <Prose>
          Mix two levels and their phases turn at different rates, so the cloud changes shape at the rate of the difference: f = (E₂ − E₁)/h. That is the frequency of the light in the jump between them. The electron’s charge has to sway for the light to be strong, and it does so only when l differs by one. This is why some jumps are seen in a lamp and others are almost absent.
        </Prose>
        <Prose>
          Schrödinger’s equation for the electron alone would let an excited atom stay excited for ever. The jump down happens because light is a quantum system too, never entirely at rest, and the atom is coupled to it. The sum is done in <ModuleLink href="/quantum-field-theory/the-vacuum">quantum field theory</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Ten Lines, No Adjustable Numbers" try="Apply the two corrections and watch the misses shrink." demo={<LinesDemo />} minHeight={780}>
        <Prose>
          The formula uses only the electron’s mass and charge and Planck’s constant, all measured in other ways. At the end of 1931 Harold Urey, Ferdinand Brickwedde and George Murphy used the effect of the moving nucleus to find heavy hydrogen: its lines are shifted by about a quarter of a part in a thousand, because its nucleus is twice as heavy and moves less.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Every bound state of hydrogen has energy −13.6 eV/n², with n² different clouds at each level, leaving spin aside.</li>
          <li>Drawn as a standing wave, a state with number n has n − 1 surfaces where the wave is zero, l of them through the nucleus.</li>
          <li>A single level is still and does not shine. A mixture sways at the frequency of the light between its levels.</li>
          <li>With the motion of the nucleus and the refraction of air included, the computed wavelengths agree with measurement to about one part in 70,000.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/why-classical-physics-failed">Why Classical Physics Failed</Link>, <Link className={LINK} href="/quantum-mechanics/molecules-and-bonds">Molecules and Bonds</Link>.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
