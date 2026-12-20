import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TemperatureDemo } from '@/components/BlackHoles/Hawking/TemperatureDemo';
import { EvaporationDemo } from '@/components/BlackHoles/Hawking/EvaporationDemo';
import { FirstLawDemo } from '@/components/BlackHoles/Hawking/FirstLawDemo';

export const metadata: Metadata = {
  title: 'Hawking Radiation | Black Holes | MathAtlas',
  description:
    'The temperature, entropy and lifetime of a black hole against its mass, a primordial black hole evaporated to its end, and the laws of black-hole mechanics as the laws of thermodynamics.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function HawkingRadiationPage() {
  return (
    <BlackHolesPageLayout slug="hawking-radiation">
      <PageHeader title="Hawking Radiation" theme="teal">
        <p>
          In general relativity a black hole only ever swallows. In 1974 Stephen Hawking showed that quantum theory changes this: a black hole glows like a hot body, with a temperature set by its
          mass, and so it slowly loses that mass. For any black hole we know of the glow is far too faint to see. For a small one it is fierce, and it ends in a flash.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Temperature, Entropy and Lifetime" theme="teal" description={<p>Slide the mass from a small asteroid’s to a giant black hole’s and watch the temperature, entropy and lifetime change.</p>} />
        <ClientOnly minHeight={620}>
          <TemperatureDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Hawking’s temperature, 1974"
          accent="teal"
          statement={
            <>
              A non-spinning, uncharged black hole of mass M radiates like a blackbody at temperature T = ħc³/(8πGMk<sub>B</sub>), about 6 × 10⁻⁸ K for the mass of the Sun.
            </>
          }
        >
          <p>
            In the full derivation, quantum fields on the background of a collapsing star end up, at late times, in a thermal state as seen from far away. A shorter route gives the same number.
            Near the horizon the Schwarzschild metric, with time continued to imaginary values t = −iτ, looks like flat polar coordinates: ds² ≈ dρ² + κ²ρ²dτ²/c², where κ = c⁴/(4GM) is the
            surface gravity. This is smooth only if τ repeats with period 2πc/κ. In quantum statistical mechanics a periodic imaginary time of period ħ/(k<sub>B</sub>T) means a temperature T, so
            k<sub>B</sub>T = ħκ/(2πc) = ħc³/(8πGM).
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The 1/M is the surprise. Heavy holes are cold: one of a solar mass is far colder than the 2.7 K microwave background, so every black hole known today absorbs more than it emits. Only holes
          lighter than about the Moon are hotter than the sky.
        </p>
        <DeepDive title="Where does the radiation come from?" accentColor="teal">
          <p>
            A popular picture has pairs of virtual particles appearing near the horizon, one falling in with negative energy and one escaping. Hawking used it himself as a heuristic, but the
            calculation does not need it. What it does is follow a quantum field’s modes back from far away to the moment the star collapsed. Modes that skim the horizon are squeezed by an enormous
            redshift, and the vacuum before collapse looks, to a distant observer afterwards, like a thermal bath. The spectrum is not exactly a blackbody: the curved space outside the hole reflects
            part of it back, which is why the demos’ lifetimes, which ignore this, are estimates.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Evaporating to the End"
          theme="teal"
          description={<p>Choose the mass a black hole had at birth, early in the Big Bang, and play its life forward to the present and beyond.</p>}
        />
        <ClientOnly minHeight={640}>
          <EvaporationDemo />
        </ClientOnly>
        <Formula>dM/dt = −σT⁴A/c² ∝ −1/M²</Formula>
        <Formula>
          M(t) = M<sub>0</sub>(1 − t/τ)<sup>1/3</sup>, <span className="whitespace-nowrap">τ = 5120πG²M<sub>0</sub>³/(ħc⁴)</span>
        </Formula>
        <p className={PROSE}>
          Stars cannot make black holes this small, since a collapsing core needs a few solar masses to beat neutron pressure, as{' '}
          <Link href="/black-holes/how-black-holes-form" className={LINK}>
            How Black Holes Form
          </Link>{' '}
          shows. Holes of a billion tonnes could only have formed in the first moments of the Big Bang, from regions dense enough to collapse on their own. Yakov Zel’dovich and Igor Novikov
          raised the idea in the 1960s, and Stephen Hawking developed it in 1971: primordial black holes. None has been found. Searches for the final bursts of gamma rays from holes ending now, such as the HAWC observatory’s in 2020, have set upper limits only, and whether primordial black
          holes exist at all, at any mass, is an open question.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Laws of Black-Hole Mechanics"
          theme="teal"
          description={<p>Check the first law with numbers, then put a hole in the microwave background and see which way it drifts.</p>}
        />
        <ClientOnly minHeight={640}>
          <FirstLawDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The first law and black-hole entropy"
          accent="teal"
          statement={
            <>
              For a non-spinning hole, c²dM = T dS with S = k<sub>B</sub>c³A/(4Għ), where A = 16πG²M²/c⁴ is the horizon area. The entropy is a quarter of the area in Planck units.
            </>
          }
        >
          <p>
            S = 4πGM²k<sub>B</sub>/(ħc), so dS/dM = 8πGMk<sub>B</sub>/(ħc). Multiplying by T = ħc³/(8πGMk<sub>B</sub>) gives T dS/dM = c². The heat capacity c²dM/dT = −8πGM²k<sub>B</sub>/(ħc) is
            negative: a black hole that loses energy gets hotter.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          In 1972 Jacob Bekenstein argued that a black hole must carry entropy proportional to its area, or throwing a box of hot gas into one would decrease the entropy of the universe. The next
          year James Bardeen, Brandon Carter and Stephen Hawking proved four laws for black holes that mirror the four laws of thermodynamics, with surface gravity playing temperature and area
          playing entropy. They took the match to be only an analogy, since a classical black hole has no temperature. Hawking’s discovery of the radiation a year later made the analogy exact and
          fixed the constant: one quarter.
        </p>
        <DeepDive title="All four laws" accentColor="teal">
          <ul className="list-disc space-y-1 pl-5">
            <li>Zeroth: the surface gravity is the same everywhere on the horizon of a stationary black hole, as temperature is uniform in equilibrium.</li>
            <li>First: dM = (κ/8π)dA + ΩdJ + ΦdQ in units with G = c = 1, energy conservation with rotational and electrical work terms.</li>
            <li>
              Second: the horizon area never decreases (Hawking’s area theorem, 1971). With quantum effects it can shrink, and what is believed never to decrease is the generalised entropy: the
              black hole’s entropy plus the entropy outside it.
            </li>
            <li>Third: no finite sequence of operations can bring the surface gravity to zero, the extremal limit a spinning or charged hole approaches but cannot reach.</li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>
            A black hole has a temperature ħc³/(8πGMk<sub>B</sub>): lighter holes are hotter, and stellar-mass holes are far colder than the microwave background.
          </li>
          <li>Its entropy is a quarter of its horizon area in Planck units, enormous for any astrophysical hole.</li>
          <li>Evaporation speeds up as the hole shrinks; the lifetime grows as M³, and a hole of a few hundred billion kilograms formed in the Big Bang would be ending about now.</li>
          <li>The four laws of black-hole mechanics are the laws of thermodynamics, with a negative heat capacity that makes a hole in a bath of radiation unstable.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for entropy and blackbody radiation,{' '}
          <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for fields and the vacuum, and{' '}
          <Link href="/black-holes/the-information-paradox" className={LINK}>
            The Information Paradox
          </Link>{' '}
          for what evaporation means for the information that fell in.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
