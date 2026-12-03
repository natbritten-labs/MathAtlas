'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const AdSCylinderVisualizer = dynamic(() => import('@/components/StringTheory/Holography/AdSCylinderVisualizer').then(m => m.AdSCylinderVisualizer), { ssr: false });
import { PoincareDiskSlice } from '@/components/StringTheory/Holography/PoincareDiskSlice';
import { AreaVsVolumeEntropy } from '@/components/StringTheory/Holography/AreaVsVolumeEntropy';
import { RyuTakayanagiExplorer } from '@/components/StringTheory/Holography/RyuTakayanagiExplorer';

export default function HolographyPage() {
  return (
    <StringTheoryPageLayout slug="holography">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Universe on the Boundary
        </h2>
        <p className="text-foreground/80">
          Everything inside a region of space may be written on its boundary,
          like a hologram. String theory makes this exact: gravity inside equals
          a theory without gravity on the edge.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The AdS/CFT Correspondence
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the bright object fall into the bulk while its image on the
          boundary spreads and heats up. Switch to Boundary view: can you tell
          anything fell?
        </p>
        <AdSCylinderVisualizer />
        <DeepDive title="The AdS/CFT Correspondence" accentColor="indigo">
          <p>
            In the 1990s, &apos;t Hooft and Susskind proposed something radical: the{' '}
            <strong>holographic principle</strong>. All the information contained in a
            volume of space can be described by a theory living on that volume&apos;s{' '}
            <strong>boundary</strong> — just as a hologram stores a 3D image on a 2D film.
            The clue came from black holes, whose maximum entropy scales with the{' '}
            <strong>area</strong> of the horizon, not the volume inside. In 1997, Juan
            Maldacena made this precise: string theory — with gravity — in the interior
            (the &quot;bulk&quot;) of anti-de Sitter space is <em>exactly</em> equivalent
            to an ordinary quantum field theory, with no gravity at all, on its boundary.
            It is the closest thing string theory has to a definition of quantum gravity,
            and its best-tested internal consistency check.
          </p>

          <p>
            Maldacena&apos;s duality states that type IIB string theory on{' '}
            <strong>AdS&#8325;&times;S&#8309;</strong> — five-dimensional anti-de Sitter
            space times a five-sphere — is exactly dual to{' '}
            <strong>N = 4 super Yang&ndash;Mills</strong>, a four-dimensional gauge theory
            (a supersymmetric cousin of the strong force) living on the boundary. Nothing
            is lost in translation: every bulk event with gravity has a boundary
            description without it. Crucially, it is a{' '}
            <strong>strong&ndash;weak duality</strong>: when the gauge theory is strongly
            coupled and hopelessly hard, the gravity side is weakly curved and easy —
            which is how it turned impossible gauge-theory problems, like the near-perfect
            fluidity of the <strong>quark&ndash;gluon plasma</strong>, into tractable
            gravity calculations.
          </p>
          <p>
            <strong>Try it:</strong> Watch the bright object fall into the bulk while
            its image on the boundary lattice spreads and thermalizes — one event, two
            equivalent descriptions. Switch to <strong>Boundary view</strong> and ask
            yourself: could you tell there was ever a &quot;falling&quot; object at all?
            The gauge theory only ever sees spreading and heating.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Inside AdS: Infinite Room Near the Edge
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep the radial slider from the rim to the center and watch the
          enclosed area and the energy scale change. Moving inward is zooming
          out.
        </p>
        <PoincareDiskSlice />
        <DeepDive title="Inside AdS: Infinite Room Near the Edge" accentColor="indigo">
          <p>
            A snapshot of anti-de Sitter space is <strong>hyperbolic space</strong>,
            drawn here as a Poincar&eacute; disk tiled by pentagons. Every pentagon has
            the same true size — the apparent shrinking toward the rim means there is
            literally infinite volume packed near the boundary. In the duality this
            radial direction is not just geometry: it is the <strong>energy scale</strong>{' '}
            of the boundary theory. Physics near the rim encodes short-distance,
            high-energy (<strong>UV</strong>) behavior; the deep interior encodes
            long-distance, low-energy (<strong>IR</strong>) behavior. Moving inward is
            literally zooming out.
          </p>
          <p>
            <strong>Try it:</strong> Sweep the radial slider from the rim to the center
            and watch the enclosed hyperbolic area — and the corresponding energy scale
            — change. A renormalization-group flow in the gauge theory is a journey
            along this radial direction in the bulk.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Holography? Entropy Scales with Area
        </h2>
        <p className="text-foreground/80 mb-4">
          Grow the sphere and watch the overcount factor climb: a volume count
          overshoots more and more what space can actually hold.
        </p>
        <AreaVsVolumeEntropy />
        <DeepDive title="Why Holography? Entropy Scales with Area" accentColor="indigo">
          <p>
            Why should anyone believe a 3D world can live on a 2D surface? Count the
            information. If entropy were extensive, the maximum information in a sphere
            would grow with its <strong>volume</strong>, like r&sup3;. But before you can
            fill a region with that much entropy, it collapses into a black hole — and
            the <strong>Bekenstein&ndash;Hawking entropy</strong> of a black hole is
            S = A/4 in Planck units, growing only with the horizon{' '}
            <strong>area</strong>, like r&sup2;. The true information capacity of any
            region is set by its boundary. That mismatch between r&sup3; and r&sup2; is
            the entire case for holography in one chart.
          </p>
          <p>
            <strong>Try it:</strong> Grow the sphere and watch the overcount factor
            climb — the bigger the region, the more wildly a volume-based count
            overshoots what space can actually hold. The area law wins at every radius.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Entanglement Builds Geometry: Ryu&ndash;Takayanagi
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the endpoints of the boundary interval. Wider intervals send the
          shortest curve deeper into the bulk, and its length is the
          entanglement.
        </p>
        <RyuTakayanagiExplorer />
        <DeepDive title="Entanglement Builds Geometry: Ryu&ndash;Takayanagi" accentColor="indigo">
          <p>
            In 2006, Ryu and Takayanagi found a dictionary entry nobody expected. Take
            any interval of the boundary theory and ask how entangled it is with the
            rest. The answer is geometric: the <strong>entanglement entropy</strong>{' '}
            equals the length of the shortest bulk curve anchored to the interval&apos;s
            endpoints, divided by 4G — the same &quot;area over 4&quot; rule as black
            hole entropy, applied to a surface that isn&apos;t a horizon. The lesson,
            sharpened by a decade of work since: <strong>entanglement is the thread
            from which spacetime is woven</strong>. Remove the entanglement between two
            halves of the boundary, and the bulk connecting them literally pinches apart.
          </p>
          <p>
            <strong>Try it:</strong> Drag the endpoints of the boundary interval. A
            wider interval sends its minimal geodesic plunging deeper into the bulk —
            more entanglement probes more geometry. Notice that shrinking the interval
            to a sliver sends the entropy toward zero, and that an interval and its
            complement share one geodesic: S(A) = S(complement of A).
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>AdS/CFT: gravity in anti-de Sitter space equals a gauge theory on its boundary.</li>
          <li>The radial direction is the energy scale; moving inward is zooming out.</li>
          <li>Maximum entropy grows with area, not volume.</li>
          <li>Entanglement on the boundary is geometry in the bulk.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
