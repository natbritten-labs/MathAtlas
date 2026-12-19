import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MaxwellDemo } from '@/components/WavesAndOptics/Light/MaxwellDemo';
import { FizeauDemo } from '@/components/WavesAndOptics/Light/FizeauDemo';
import { WavePacketDemo } from '@/components/WavesAndOptics/Light/WavePacketDemo';
import { SPEED_OF_LIGHT, SPEED_OF_LIGHT_HISTORY } from '@/lib/waves/data/speed-of-light';

export const metadata: Metadata = {
  title: 'Light Is a Wave | Waves and Optics | MathAtlas',
  description:
    'Maxwell found the speed of light in two constants of electricity and magnetism. Step his equations on a grid, spin Fizeau’s toothed wheel, and pull a wave packet apart to see group and phase velocity differ.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function LightPage() {
  return (
    <WavesAndOpticsPageLayout slug="light-is-a-wave">
      <PageHeader title="Light Is a Wave" theme="fuchsia">
        <p>
          A wave of what? For most of the nineteenth century nobody knew. Then James Clerk Maxwell wrote down the laws of electricity and magnetism, found that they allowed waves, and worked out their speed from measurements made with
          batteries and magnets. It was the speed of light.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Maxwell’s Waves"
          theme="fuchsia"
          description={<p>A pulse of electric and magnetic field crosses empty space and enters a material. Change the material, and compare the measured speeds with the prediction.</p>}
        />
        <ClientOnly minHeight={720}>
          <MaxwellDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Maxwell, 1865"
          accent="fuchsia"
          statement={
            <>
              In empty space, electric and magnetic fields that vary along x satisfy the wave equation, E<sub>tt</sub> = c²E<sub>xx</sub>, with c = 1/√(ε<sub>0</sub>μ<sub>0</sub>).
            </>
          }
        >
          <p>
            With no charges or currents, and E and B at right angles to each other and to x, two of Maxwell’s equations become E<sub>x</sub> = −B<sub>t</sub> (a changing magnetic field makes an electric one) and −B<sub>x</sub> = ε<sub>0</sub>μ<sub>0</sub>E<sub>t</sub> (a changing electric
            field makes a magnetic one).
          </p>
          <p>
            Differentiate the first by x and the second by t: E<sub>xx</sub> = −B<sub>tx</sub> = ε<sub>0</sub>μ<sub>0</sub>E<sub>tt</sub>. This is the wave equation, with c² = 1/(ε<sub>0</sub>μ<sub>0</sub>).
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The constants had been measured by Wilhelm Weber and Rudolf Kohlrausch in 1856, by discharging a jar of charge through a coil. Maxwell wrote in 1862 that he could scarcely avoid the inference that light consists of waves in “the same
          medium which is the cause of electric and magnetic phenomena.” Heinrich Hertz made such waves with sparks in the late 1880s, with wavelengths of metres in place of fractions of a micrometre. The fields themselves belong to{' '}
          <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Timing Light with a Wheel" theme="fuchsia" description={<p>Light goes out between two teeth, 8.6 km to a mirror, and back. Speed the wheel up until a tooth gets in the way.</p>} />
        <ClientOnly minHeight={740}>
          <FizeauDemo />
        </ClientOnly>
        <p className={PROSE}>
          The first sign that light takes time came from the sky. In 1676 Ole Rømer noticed that eclipses of Jupiter’s moon Io ran late when the Earth was moving away from Jupiter, and early when it was approaching. Fizeau was the first to time light
          over a path on the ground. Later measurements grew so good that the metre itself became the weak point. Since 1983 the speed of light has been fixed at exactly {SPEED_OF_LIGHT.toLocaleString('en-US')} metres a second, and the metre is defined
          from it.
        </p>
        <div className="overflow-x-auto rounded-xl border bg-card p-4">
          <table className="w-full text-sm">
            <caption className="mb-2 text-left text-xs text-muted-foreground">
              Some measurements of the speed of light, in km/s, and how far each was from today’s value. Values compiled in{' '}
              <a className={LINK} href="https://en.wikipedia.org/wiki/Speed_of_light">
                Wikipedia, “Speed of light”
              </a>{' '}
              (CC BY-SA 4.0), retrieved 18 December 2026.
            </caption>
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Who and how</th>
                <th className="py-1 pr-3 text-right font-medium">km/s</th>
                <th className="py-1 text-right font-medium">Off by</th>
              </tr>
            </thead>
            <tbody>
              {SPEED_OF_LIGHT_HISTORY.map((m) => {
                const off = (100 * (m.value - SPEED_OF_LIGHT / 1000)) / (SPEED_OF_LIGHT / 1000);
                return (
                  <tr key={m.year} className="border-b border-border/40">
                    <td className="py-1 pr-3">
                      {m.year}, {m.who}
                      <span className="block text-xs text-muted-foreground">{m.method}</span>
                    </td>
                    <td className="py-1 pr-3 text-right font-mono tabular-nums">
                      {m.value.toLocaleString('en-US', { maximumFractionDigits: 4 })}
                      {m.uncertainty !== undefined && <span className="block text-xs text-muted-foreground">± {m.uncertainty}</span>}
                    </td>
                    <td className="py-1 text-right font-mono tabular-nums">{Math.abs(off) >= 0.001 ? `${off > 0 ? '+' : '−'}${Math.abs(off).toPrecision(2)}%` : '< 0.001%'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Speeds in One Wave"
          theme="fuchsia"
          description={<p>A burst of waves moves as a group, but its crests may move at another speed. Follow the red dots on the crests and the yellow line on the group.</p>}
        />
        <ClientOnly minHeight={680}>
          <WavePacketDemo />
        </ClientOnly>
        <p className={PROSE}>
          A signal needs a beginning or an end, and so it needs a spread of frequencies. If all of them travel equally fast the signal keeps its shape. In glass they do not, and a sharp pulse sent down a long optical fibre arrives blurred. Engineers
          add stretches of fibre that spread the pulse in the opposite sense, to pull it together again.
        </p>
        <DeepDive title="Why the group moves at dω/dk" accentColor="fuchsia">
          <p>Take two waves with nearly equal wavenumbers k ± δ and frequencies ω ± η. Their sum is</p>
          <Formula>sin((k + δ)x − (ω + η)t) + sin((k − δ)x − (ω − η)t) = 2 cos(δx − ηt) sin(kx − ωt).</Formula>
          <p>
            The sine is the fine ripple, and its crests move at ω/k. The cosine is the envelope, and it moves at η/δ, which tends to dω/dk as the two waves come together. A packet of many waves does the same: they agree in phase where d(kx − ωt)/dk = 0, which is
            at x = (dω/dk)t.
          </p>
          <p>
            For deep water, ω = √(gk), so dω/dk = ½√(g/k), half the crest speed. For light in a plasma, ω² = ω<sub>p</sub>² + c²k², so (ω/k)(dω/dk) = c²: whenever the crests outrun c, the group falls short of it by the same factor.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            Electric and magnetic fields make each other and travel as a wave at 1/√(ε<sub>0</sub>μ<sub>0</sub>), the speed of light.
          </li>
          <li>In a material of relative permittivity ε<sub>r</sub> (and no magnetism), light is slower by n = √ε<sub>r</sub>.</li>
          <li>Fizeau’s wheel gives c = 4NfL from the first speed at which the returning light goes dark.</li>
          <li>Crests move at ω/k and packets at dω/dk; they agree only when every wavelength travels equally fast.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/waves-and-quanta" className={LINK}>
            Waves and Quanta
          </Link>{' '}
          for light’s other face, <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for Maxwell’s equations, and <ModuleLink href="/relativity">Relativity</ModuleLink> for what follows when every observer measures the same c.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
