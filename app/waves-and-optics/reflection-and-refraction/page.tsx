import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { LifeguardDemo } from '@/components/WavesAndOptics/Refraction/LifeguardDemo';
import { SnellDemo } from '@/components/WavesAndOptics/Refraction/SnellDemo';
import { FibreDemo } from '@/components/WavesAndOptics/Refraction/FibreDemo';

export const metadata: Metadata = {
  title: 'Reflection and Refraction | Waves and Optics | MathAtlas',
  description:
    'A lifeguard who wants to reach a swimmer fastest follows Snell’s law, and so does light. Bend a ray into glass, find the critical angle, and trap light in an optical fibre.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function RefractionPage() {
  return (
    <WavesAndOpticsPageLayout slug="reflection-and-refraction">
      <PageHeader title="Reflection and Refraction" theme="fuchsia">
        <p>
          A straw looks broken where it enters the water, because light changes direction as it crosses the surface. How much it turns follows one rule, and the rule has a surprising reading: of all the paths it could take, light
          takes the quickest.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Lifeguard’s Problem"
          theme="fuchsia"
          description={<p>You run faster than you swim. Drag the point where you enter the water to reach the swimmer as soon as possible.</p>}
        />
        <ClientOnly minHeight={860}>
          <LifeguardDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Snell’s law, from least time (Fermat, 1662)"
          accent="fuchsia"
          statement={
            <>
              Crossing from a material where light travels at speed v<sub>1</sub> to one where it travels at v<sub>2</sub>, the quickest path satisfies sin θ<sub>1</sub>/v<sub>1</sub> = sin θ<sub>2</sub>/v<sub>2</sub>, with both angles measured from the perpendicular. With n = c/v, this is n<sub>1</sub> sin
              θ<sub>1</sub> = n<sub>2</sub> sin θ<sub>2</sub>.
            </>
          }
        >
          <p>
            Let the start be a height a above the surface and the end a depth b below it, L further along. Crossing at distance x takes time T(x) = √(a² + x²)/v<sub>1</sub> + √(b² + (L − x)²)/v<sub>2</sub>. At the quickest crossing the derivative is zero:
          </p>
          <Formula>
            x / (v<sub>1</sub>√(a² + x²)) − (L − x) / (v<sub>2</sub>√(b² + (L − x)²)) = 0.
          </Formula>
          <p>The two fractions are sin θ<sub>1</sub>/v<sub>1</sub> and sin θ<sub>2</sub>/v<sub>2</sub>. The second derivative of T is positive everywhere, so this is the only minimum.</p>
        </TheoremProof>
        <p className={PROSE}>
          How does light know which way is quickest? It does not need to. A wave goes everywhere. Near the quickest path, neighbouring paths take almost the same time, so their waves arrive in step and add up. Around any other path
          the times change quickly from one path to the next, and the waves cancel. The straight ray is what survives. The same reasoning with particles and action instead of time leads to{' '}
          <ModuleLink href="/quantum-field-theory/the-path-integral">the path integral</ModuleLink> of quantum mechanics.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="At the Surface"
          theme="fuchsia"
          description={<p>Drag the red handle to aim the ray. Choose the two materials, then swap them and look for the angle at which no light gets out.</p>}
        />
        <ClientOnly minHeight={880}>
          <SnellDemo />
        </ClientOnly>
        <p className={PROSE}>
          The rule carries the name of Willebrord Snell, who found it in 1621 but did not publish it. Descartes printed it in 1637. Ibn Sahl, working in Baghdad, had used an equivalent rule to design lenses around the year 984. The
          bent ray is never the whole story: some light always reflects. Head on, a pane of glass returns about 4% at each face, which is why a window by night shows you your own room.
        </p>
        <DeepDive title="How much is reflected: Fresnel’s equations" accentColor="fuchsia">
          <p>
            Matching the electric and magnetic fields on the two sides of the surface fixes the height of the reflected wave. The answer depends on how the light is polarised. For fields across the plane of the picture (s) and in it
            (p), the reflected shares of the energy are
          </p>
          <Formula>
            R<sub>s</sub> = ((n<sub>1</sub> cos θ<sub>1</sub> − n<sub>2</sub> cos θ<sub>2</sub>) / (n<sub>1</sub> cos θ<sub>1</sub> + n<sub>2</sub> cos θ<sub>2</sub>))²,
          </Formula>
          <Formula>
            R<sub>p</sub> = ((n<sub>2</sub> cos θ<sub>1</sub> − n<sub>1</sub> cos θ<sub>2</sub>) / (n<sub>2</sub> cos θ<sub>1</sub> + n<sub>1</sub> cos θ<sub>2</sub>))².
          </Formula>
          <p>
            At θ<sub>1</sub> = 0 both reduce to ((n<sub>1</sub> − n<sub>2</sub>)/(n<sub>1</sub> + n<sub>2</sub>))², the same formula as for two strings tied together. R<sub>p</sub> has a zero at{' '}
            <Link href="/waves-and-optics/polarisation" className={LINK}>
              Brewster’s angle
            </Link>
            . Beyond the critical angle both are 1.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Light in a Pipe" theme="fuchsia" description={<p>Aim a ray into the end of an optical fibre. Find the steepest angle that stays trapped, then bend the fibre.</p>} />
        <ClientOnly minHeight={780}>
          <FibreDemo />
        </ClientOnly>
        <p className={PROSE}>
          Light inside the core strikes the wall at a shallow slant and is totally reflected, again and again. What limits the distance is the clarity of the glass. In 1966 Charles Kao and George Hockham argued that
          the losses in glass fibres came from impurities and could be removed, and Kao shared the 2009 Nobel Prize for it. Today’s fibres lose about 4% of the light per kilometre, and carry most of the world’s long-distance data.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Light between two points takes a path of least time (strictly, of stationary time), and Snell’s law n<sub>1</sub> sin θ<sub>1</sub> = n<sub>2</sub> sin θ<sub>2</sub> follows.</li>
          <li>Entering a slower material, light bends towards the perpendicular; leaving it, away.</li>
          <li>Going from a slower to a faster material beyond the critical angle, arcsin(n<sub>2</sub>/n<sub>1</sub>), all the light is reflected.</li>
          <li>An optical fibre traps rays by total reflection, as long as they enter near the axis and the bends are gentle.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/lenses-and-mirrors" className={LINK}>
            Lenses and Mirrors
          </Link>{' '}
          for putting curved surfaces to work, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for least action, and <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for finding minima.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
