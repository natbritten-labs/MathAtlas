import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PressureWaveDemo } from '@/components/WavesAndOptics/Sound/PressureWaveDemo';
import { BeatsDemo } from '@/components/WavesAndOptics/Sound/BeatsDemo';
import { DopplerDemo } from '@/components/WavesAndOptics/Sound/DopplerDemo';
import { SPEEDS_OF_SOUND } from '@/lib/waves/data/speed-of-sound';

export const metadata: Metadata = {
  title: 'Sound | Waves and Optics | MathAtlas',
  description:
    'Sound is a wave of pressure. Change its pitch and level and hear it, listen to two close tones beat, and drive a siren faster and faster until its wavefronts pile into a Mach cone.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function SoundPage() {
  return (
    <WavesAndOpticsPageLayout slug="sound">
      <PageHeader title="Sound" theme="fuchsia">
        <p>
          Push on air and it squeezes; squeezed air pushes on the air next to it. The squeeze travels, at about 340 metres a second, and when it reaches an eardrum we call it sound.
          The changes are tiny. A conversation moves the air by less than a thousandth of a millimetre. Every sound in this lesson plays only when you press a button.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Wave of Pressure"
          theme="fuchsia"
          description={<p>Pick a pitch, a level and a temperature. Watch the air crowd and thin out, read the true size of the motion, and play the tone if you like.</p>}
        />
        <ClientOnly minHeight={700}>
          <PressureWaveDemo />
        </ClientOnly>
        <p className={PROSE}>
          On a string the motion is across the direction of travel. In air it is along it, because a gas resists being squeezed but not being sheared. Pitch is frequency: double it and
          the note goes up an octave. Loudness follows the size of the pressure swing, on a scale of ratios, because hearing copes with pressures that differ a millionfold. Level in
          decibels is 20 log<sub>10</sub>(p/p<sub>0</sub>), with p<sub>0</sub> = 20 micropascals, roughly the quietest sound a young person can hear.
        </p>
        <div className="overflow-x-auto rounded-xl border bg-card p-4">
          <table className="w-full text-sm">
            <caption className="mb-2 text-left text-xs text-muted-foreground">
              Measured speeds of sound, and the wavelength of a 440 Hz note in each material. Values compiled in{' '}
              <a className={LINK} href="https://en.wikipedia.org/wiki/Speed_of_sound">
                Wikipedia, “Speed of sound”
              </a>{' '}
              (CC BY-SA 4.0), retrieved 18 December 2026.
            </caption>
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Material</th>
                <th className="py-1 pr-3 text-right font-medium">m/s</th>
                <th className="py-1 text-right font-medium">Wavelength</th>
              </tr>
            </thead>
            <tbody>
              {SPEEDS_OF_SOUND.map((s) => (
                <tr key={s.medium} className="border-b border-border/40">
                  <td className="py-1 pr-3">
                    {s.medium}
                    <span className="block text-xs text-muted-foreground">{s.note}</span>
                  </td>
                  <td className="py-1 pr-3 text-right font-mono tabular-nums">{s.speed.toLocaleString('en-US')}</td>
                  <td className="py-1 text-right font-mono tabular-nums">{(s.speed / 440).toFixed(2)} m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DeepDive title="Why sound travels at 340 m/s: Newton’s answer and Laplace’s correction" accentColor="fuchsia">
          <p>
            The speed of a wave is the square root of stiffness over density, √(K/ρ), where K is how much extra pressure a given fractional squeeze produces. In the Principia of 1687 Newton took
            the squeezed air to stay at the same temperature, so that pressure is proportional to density and K = p. That gives about 280 m/s at 0 °C, roughly 15 per cent too slow.
          </p>
          <p>
            Laplace saw what was missing. A sound wave squeezes air too quickly for heat to escape, so the squeezed air also warms up and pushes back harder: K = γp, where γ = 1.4 for air. With the
            ideal gas law, p/ρ = RT/M, so
          </p>
          <Formula>c = √(γRT/M) ≈ 331.3 √(1 + θ/273.15) m/s,</Formula>
          <p>
            where θ is the temperature in degrees Celsius. Pressure has dropped out, so the speed depends on temperature and not on altitude as such. The formula gives 331 m/s at 0 °C and 343 m/s at
            20 °C, as measured.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Beats" theme="fuchsia" description={<p>Play two pure tones together and slide one away from the other. Listen for the throb, and compare its rate with the picture.</p>} />
        <ClientOnly minHeight={640}>
          <BeatsDemo />
        </ClientOnly>
        <p className={PROSE}>
          Adding two sines gives sin 2πf<sub>1</sub>t + sin 2πf<sub>2</sub>t = 2 cos(π(f<sub>1</sub> − f<sub>2</sub>)t) sin(π(f<sub>1</sub> + f<sub>2</sub>)t). The second factor is a tone at the average frequency, and the first is a slow swell. The ear hears a
          swell whether the cosine is positive or negative, so the loudness peaks |f<sub>1</sub> − f<sub>2</sub>| times a second. Piano tuners count these beats to set intervals far more finely than they could
          judge pitch by ear.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Doppler Effect and the Sonic Boom"
          theme="fuchsia"
          description={<p>Drive a siren past a listener. Drag the listener anywhere, then raise the speed past that of sound.</p>}
        />
        <ClientOnly minHeight={760}>
          <DopplerDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Doppler shift and Mach cone"
          accent="fuchsia"
          statement={
            <>
              A source of frequency f moving at speed v towards a listener at rest is heard at f′ = f/(1 − v/c). If v &gt; c, its crests share a cone behind it whose half-angle α has sin α = c/v.
            </>
          }
        >
          <p>
            Between one crest and the next, a time 1/f, the first crest travels c/f and the source follows it by v/f. The gap between crests is therefore λ′ = (c − v)/f, and they pass a still
            listener at speed c, so f′ = c/λ′ = f/(1 − v/c). A source moving away has v negative.
          </p>
          <p>
            For v &gt; c, look at a crest that left a time t ago. The source is now vt ahead of where it was, and the crest is a sphere of radius ct around that point. The tangent from the source to the
            sphere makes an angle α with the path where sin α = ct/vt = c/v. This does not depend on t, so one cone touches every sphere.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          Christian Doppler proposed the effect in 1842, for the colours of double stars. In 1845 Buys Ballot tested it for sound near Utrecht, with trumpeters playing on a moving train and
          musicians beside the track judging the note. The pile-up at Mach 1 is a real pressure jump, a shock wave, and a supersonic aircraft drags its cone along the ground the whole way, so
          the boom is heard all along the route and not only where the aircraft passed Mach 1. Light has a Doppler effect too, but with no air to move through, only the relative speed counts;
          that version belongs to <ModuleLink href="/relativity">Relativity</ModuleLink>.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Sound is a travelling squeeze. Frequency sets the pitch, the pressure swing sets the level, and 20 dB more means ten times the swing.</li>
          <li>Its speed in a gas is √(γRT/M): it depends on temperature, not on pressure, pitch or loudness.</li>
          <li>Two tones f<sub>1</sub> and f<sub>2</sub> beat |f<sub>1</sub> − f<sub>2</sub>| times a second.</li>
          <li>A moving source squeezes its crests ahead and stretches them behind; past the speed of sound they form a cone with sin α = 1/M.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/waves-in-two-dimensions" className={LINK}>
            Waves in Two Dimensions
          </Link>{' '}
          for waves you can steer with walls, <ModuleLink href="/fourier">Fourier</ModuleLink> for the harmonics inside a note, and{' '}
          <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for why squeezed air warms up.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
