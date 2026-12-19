import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ThinLensDemo } from '@/components/WavesAndOptics/Lenses/ThinLensDemo';
import { CurvedMirrorDemo } from '@/components/WavesAndOptics/Lenses/CurvedMirrorDemo';
import { AberrationDemo } from '@/components/WavesAndOptics/Lenses/AberrationDemo';

export const metadata: Metadata = {
  title: 'Lenses and Mirrors | Waves and Optics | MathAtlas',
  description:
    'Drag an object past a lens and watch its image form, flip and turn virtual. Then curved mirrors, and the blurs that exact ray tracing reveals and the thin-lens equation hides.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function LensesPage() {
  return (
    <WavesAndOpticsPageLayout slug="lenses-and-mirrors">
      <PageHeader title="Lenses and Mirrors" theme="fuchsia">
        <p>
          Light from one point of a flower spreads out in every direction. A lens gathers some of it and brings it back to a point, and does the same for every other point of the flower at once. The result is an image: a copy of
          the flower made of light, which a camera’s sensor or the back of your eye can catch.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="How a Lens Makes an Image" theme="fuchsia" description={<p>Drag the pink arrow, closer and farther, up and down. Watch where the rays from its tip cross.</p>} />
        <ClientOnly minHeight={720}>
          <ThinLensDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="thin-lens equation"
          accent="fuchsia"
          statement={<>A thin lens of focal length f forms the image of an object at distance u at a distance v with 1/u + 1/v = 1/f, magnified by −v/u.</>}
        >
          <p>
            Two rays from the tip, at height h, are enough. The one through the middle of the lens goes straight on, so at distance v it is at height −hv/u. The one parallel to the axis is bent through the far focus, so at distance v it
            is at height h(1 − v/f).
          </p>
          <p>They cross where −v/u = 1 − v/f. Dividing by v gives 1/f = 1/u + 1/v, and the height there is −(v/u)h.</p>
        </TheoremProof>
        <p className={PROSE}>
          A negative v means that the rays spread after the lens as if from a point on the near side. Nothing is there: put a screen at a virtual image and it stays dark. But an eye looking through the lens sees it, because the eye’s own
          lens gathers the spreading rays. That is how a magnifying glass works.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Curved Mirrors" theme="fuchsia" description={<p>Send parallel light into a hollow mirror, round or parabolic. Then bring the lamp close.</p>} />
        <ClientOnly minHeight={720}>
          <CurvedMirrorDemo />
        </ClientOnly>
        <p className={PROSE}>
          Near its middle, a round mirror of radius R acts like a lens with focal length R/2, and 1/u + 1/v = 2/R. A mirror has one great advantage: the law of reflection does not mention colour, so all colours focus together. Isaac Newton
          built a reflecting telescope in 1668 for that reason, and every large telescope since the early twentieth century has used mirrors. The Hubble telescope’s mirror was ground very precisely to slightly the wrong shape, too flat at the
          edge by about two thousandths of a millimetre, and its first pictures in 1990 were blurred by exactly the kind of error shown here. Astronauts fitted correcting optics in 1993.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What the Equation Leaves Out"
          theme="fuchsia"
          description={<p>A real glass lens, traced ray by ray. Widen the beam, change the shape of the glass, and switch to three colours.</p>}
        />
        <ClientOnly minHeight={860}>
          <AberrationDemo />
        </ClientOnly>
        <p className={PROSE}>
          The thin-lens equation replaces sin θ by θ. For rays near the axis that is an excellent approximation, and for others it is not, so the outer rays miss the focus. A second error comes from the glass, whose index depends on
          wavelength. Lens designers fight both by combining several lenses of different shapes and glasses, choosing them so that the errors cancel. A phone camera has six or seven, some of them with faces that are not spherical at all.
        </p>
        <DeepDive title="The lensmaker’s equation" accentColor="fuchsia">
          <p>
            A surface of radius R between air and glass of index n bends a ray at height y, near the axis, by an angle (n − 1)y/(nR) inside the glass. Adding the bending at two surfaces with radii R<sub>1</sub> and R<sub>2</sub>, a small distance apart, a ray is
            turned in total by y/f, where
          </p>
          <Formula>1/f = (n − 1)(1/R<sub>1</sub> − 1/R<sub>2</sub>).</Formula>
          <p>
            A radius is positive if the centre of the sphere is on the far side. For a lens with two equal bulging faces, R<sub>2</sub> = −R<sub>1</sub> and 1/f = 2(n − 1)/R<sub>1</sub>. Since n is about 0.7% larger for blue light than for red, n − 1 is about 2% larger, and
            so the focal length for blue is about 2% shorter.
          </p>
          <p>The demo does not use this formula to trace rays. It applies Snell’s law at each face, and the formula, with a correction for the thickness of the glass, predicts where the rays near the axis meet.</p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A lens sends all the light from one point to one other point, with 1/u + 1/v = 1/f.</li>
          <li>Real images can be caught on a screen; virtual images are only where rays seem to come from.</li>
          <li>A round mirror has f = R/2 near its axis, and a parabolic one focuses parallel light perfectly at any width.</li>
          <li>Real lenses blur because outer rays and different colours focus at different distances.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/dispersion-and-colour" className={LINK}>
            Dispersion and Colour
          </Link>{' '}
          for why glass treats colours differently,{' '}
          <Link href="/waves-and-optics/diffraction" className={LINK}>
            Diffraction
          </Link>{' '}
          for the blur that no design can remove, and <ModuleLink href="/geometry">Geometry</ModuleLink> for parabolas and their focus.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
