import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BlowupAnimator } from '@/components/AlgebraicGeometry/SingularitiesBlowups/BlowupAnimator';

export const metadata: Metadata = {
  title: 'Singularities & Blow-ups | Algebraic Geometry | MathAtlas',
  description:
    'Explore singular points, the blow-up construction, exceptional divisors, and resolution of singularities.',
};

export default function SingularitiesBlowupsPage() {
  return (
    <AlgebraicGeometryPageLayout slug="singularities-blowups">
      <PageHeader title="Singularities & Blow-ups" theme="violet">
        <p>
          Where a curve crosses itself or comes to a sharp point, it has a <strong>singularity</strong>.
          A <strong>blow-up</strong> pulls the crossing strands apart.
        </p>
      </PageHeader>

      {/* Demo: Blow-up Animator */}
      <section className="space-y-4">
        <SectionHeader
          title="Blow-up of a Nodal Cubic"
          theme="violet"
          description={
            <p>
              Drag the slider or press Animate blow-up to resolve the node of y&sup2; = x&sup2;(x+1). Watch the
              orange exceptional divisor inflate and the two crossing branches separate until, at t = 1,
              the curve no longer crosses itself.
            </p>
          }
        />
        <BlowupAnimator />
        <DeepDive title="The Blow-up Construction" accentColor="violet">
          <p>
            A <strong>singularity</strong> of an algebraic variety is a point where the variety
            fails to be smooth — where the tangent space has the wrong dimension, or equivalently,
            where all partial derivatives of the defining equations vanish simultaneously. Nodes,
            cusps, and self-intersections are all singularities, and they are ubiquitous: the
            intersection of two curves is often singular, and projections of smooth varieties
            typically introduce singularities.
          </p>
          <p>
            The blow-up of k<sup>2</sup> at the origin replaces (0, 0) with a copy of
            P<sup>1</sup>, the projective line. Formally, the blow-up is the subvariety
            Bl<sub>0</sub>(k<sup>2</sup>) &sub; k<sup>2</sup> &times; P<sup>1</sup> defined
            by xv = yu, where [u : v] are homogeneous coordinates on P<sup>1</sup>. Away from
            the origin, the projection &pi; : Bl<sub>0</sub>(k<sup>2</sup>) &rarr; k<sup>2</sup>{' '}
            is an isomorphism. Over the origin, &pi;<sup>-1</sup>(0, 0) = P<sup>1</sup> — the
            exceptional divisor E.
          </p>
          <p>
            Each point of E corresponds to a direction (slope) of approach to the origin. If
            two branches of a curve pass through the origin with different tangent directions,
            their strict transforms in the blow-up are separated — they pass through different
            points of E. This is why blow-ups resolve singularities: they &quot;pull apart&quot;
            branches that were tangled together at the singular point.
          </p>
        </DeepDive>
        <DeepDive title="Resolution of Singularities" accentColor="violet">
          <p>
            The <strong>blow-up</strong> is the fundamental tool for resolving singularities. It
            replaces a singular point with a copy of projective space — the <strong>exceptional
            divisor</strong> — whose points parameterize the directions approaching the
            singularity. The strict transform of the original variety in the blown-up space may
            be smoother, and iterating this process always terminates in a smooth variety
            (in characteristic zero), by Hironaka&apos;s celebrated 1964 theorem.
          </p>
          <p>
            A <strong>resolution of singularities</strong> of a variety X is a proper birational
            morphism &pi; : X&#771; &rarr; X where X&#771; is smooth. In dimension 1 (curves),
            resolution is straightforward — normalize the curve. In dimension 2 (surfaces),
            repeated blow-ups at singular points always work. In arbitrary dimension over fields
            of characteristic zero, Hironaka (1964) proved that resolution is always possible,
            earning him the Fields Medal.
          </p>
          <p>
            The resolution problem in positive characteristic remains one of the major open
            problems in algebraic geometry. For threefolds in characteristic p &gt; 5,
            resolution was established by Abhyankar and later refined by Cossart and Piltant.
            The general case — arbitrary dimension in arbitrary characteristic — is still
            unsolved and is the subject of active research.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A singularity is a point where every partial derivative vanishes.</li>
          <li>A blow-up replaces the point with the directions approaching it.</li>
          <li>Branches that crossed arrive from different directions and come apart.</li>
          <li>In characteristic zero, finitely many blow-ups resolve every singularity (Hironaka).</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
