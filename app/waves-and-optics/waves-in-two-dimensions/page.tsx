import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RippleTankDemo } from '@/components/WavesAndOptics/Ripples/RippleTankDemo';
import { HuygensDemo } from '@/components/WavesAndOptics/Ripples/HuygensDemo';
import { FocusDemo } from '@/components/WavesAndOptics/Ripples/FocusDemo';

export const metadata: Metadata = {
  title: 'Waves in Two Dimensions | Waves and Optics | MathAtlas',
  description:
    'A ripple tank you draw in: drop pebbles, build walls, and watch waves reflect and bend round corners. Huygens’ wavelets build each new wavefront, and an elliptical wall gathers every ripple at one point.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function TwoDimensionsPage() {
  return (
    <WavesAndOpticsPageLayout slug="waves-in-two-dimensions">
      <PageHeader title="Waves in Two Dimensions" theme="fuchsia">
        <p>
          Give a wave a surface to spread over and it can do things a wave on a string cannot: fan out, go round corners, and be steered by the shape of a wall. The tank below is simulated point by
          point. Nothing tells the ripples to reflect or bend; they do it because each bit of water is pulled by its neighbours.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Ripple Tank"
          theme="fuchsia"
          description={<p>Touch the water to drop a pebble, or switch to walls and draw. The red dipper bobs steadily and sends out rings.</p>}
        />
        <ClientOnly minHeight={760}>
          <RippleTankDemo />
        </ClientOnly>
        <p className={PROSE}>
          The equation is the one for a string with a second direction added, u<sub>tt</sub> = c²(u<sub>xx</sub> + u<sub>yy</sub>): a point speeds up towards the average height of its neighbours. On the grid that average is taken over the
          four nearest cells. The time step has a stricter limit than on a string. Information can now cross a cell along its diagonal, and the scheme is stable only while cΔt/Δx ≤ 1/√2.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Huygens’ Wavelets"
          theme="fuchsia"
          description={<p>Treat every point of a wavefront as a small source. Move time forward, change the number of wavelets, and see what their common edge looks like.</p>}
        />
        <ClientOnly minHeight={620}>
          <HuygensDemo />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          name="the law of reflection, from wavelets"
          accent="fuchsia"
          statement={<>A straight wave meeting a straight wall leaves it at the angle at which it arrived.</>}
        >
          <p>
            Let the front touch the wall first at A and a time T later at B, so the far end of the front travels a distance cT in that time. The wavelet from A has then also grown to radius cT. The new
            front is the tangent from B to that circle, touching it at D.
          </p>
          <p>
            Let C be the point where the far end of the front was when the near end was at A. Triangles ACB and ADB both have a right angle (at C and D), share the side AB, and have CB = AD = cT. They are
            congruent, so the front makes the same angle with the wall after as before.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          Christiaan Huygens published this idea in his Treatise on Light in 1690, and used it to derive reflection, refraction and the strange double refraction of Iceland spar. He had no notion of
          wavelength. In 1818 Augustin Fresnel added one, by letting the wavelets interfere, and that turned a drawing rule into a way to calculate{' '}
          <Link href="/waves-and-optics/diffraction" className={LINK}>
            diffraction
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Walls That Focus" theme="fuchsia" description={<p>Drop a pebble at one focus of an ellipse and watch the other. Then send a straight wave into a parabola.</p>} />
        <ClientOnly minHeight={720}>
          <FocusDemo />
        </ClientOnly>
        <p className={PROSE}>
          An ellipse is the set of points whose distances to two foci add up to a fixed total, 2a. So every route from one focus to the wall and on to the other is equally long, and ripples that set out
          together arrive together. The same happens with sound in rooms with elliptical ceilings, where a whisper at one spot is heard clearly at another far away. Doctors use it too: a lithotripter makes
          a shock wave at one focus of a half-ellipsoid reflector and places the patient’s kidney stone at the other.
        </p>
        <DeepDive title="Why ripples leave a wake but sound does not" accentColor="fuchsia">
          <p>
            Look closely at a pebble’s ring in the tank. Behind the crest the water does not go straight back to rest; it trails off slowly. In three dimensions a short bang arrives as a short bang and is
            gone. The difference is real, and belongs to the wave equation itself.
          </p>
          <p>
            The sound of a bang at a point, heard at a distance r in three dimensions, is exactly the original pulse, delayed by r/c and divided by r. To get waves in two dimensions, imagine the source
            as an endless line in three, with bangs all along it at once. The nearest part of the line is heard first, at time r/c, and farther parts go on arriving for ever after. For a sudden impulse,
            the height at time t is proportional to
          </p>
          <Formula>1/√(c²t² − r²) for t &gt; r/c,</Formula>
          <p>which fades but never quite ends. This is why conversation is possible in our world and would be a blur in Flatland.</p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>In two dimensions the wave equation is u<sub>tt</sub> = c²(u<sub>xx</sub> + u<sub>yy</sub>); reflection, spreading and bending all follow from it.</li>
          <li>Every point of a wavefront acts as a source, and the next front is the common edge of the wavelets.</li>
          <li>Waves spread through a gap, and the more so the smaller the gap is next to the wavelength.</li>
          <li>Walls focus when the routes by way of them are all equally long: ellipses for a point source, parabolas for a straight wave.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/interference" className={LINK}>
            Interference
          </Link>{' '}
          for two sources at once, <ModuleLink href="/partial-differential-equations/teaching-a-computer">Teaching a Computer</ModuleLink> for solving equations on a grid, and <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for what
          real water does.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
