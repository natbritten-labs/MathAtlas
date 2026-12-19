import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CoolingToInstantons } from '@/components/YangMills/Equations/CoolingToInstantons';
import { InstantonViewer } from '@/components/YangMills/Equations/InstantonViewer';
import { UniformFields } from '@/components/YangMills/Equations/UniformFields';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'The Yang–Mills Equations | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'The Yang–Mills action and its critical points. Integrate instantons numerically to whole-number charge and action 8π²/g², find one by cooling a random lattice field, and see chaos in uniform fields.',
};

export default function EquationsPage() {
  return (
    <YangMillsPageLayout slug="the-yang-mills-equations">
      <PageHeader title="The Yang–Mills Equations" theme="orange">
        <p>
          Give every connection a number, the total of its curvature squared. Connections where that number cannot be lowered by any small change solve the Yang–Mills equations. In four
          dimensions some of them are lumps, localised in space and also in time, with an action that is an exact whole multiple of 8π²/g². They are called instantons, and they turned out
          to know a great deal about the shape of four-dimensional spaces.
        </p>
      </PageHeader>

      <Section
        title="Lumps in Four Dimensions"
        intro="Place one, two or three instantons on a line through four-dimensional space. Change their sizes and positions, and watch the integrals under the picture."
        demo={<InstantonViewer />}
        minHeight={860}
      >
        <Formula>
          S = (1/4g²) ∫ F<sup>a</sup><sub>μν</sub>F<sup>a</sup><sub>μν</sub> d⁴x
        </Formula>
        <Formula>
          critical points: D<sub>μ</sub>F<sub>μν</sub> = 0
        </Formula>
        <TheoremProof
          accent="orange"
          name="the instanton bound"
          statement={
            <>
              Every SU(2) connection of finite action on ℝ⁴ has S ≥ (8π²/g²)|Q|, where Q = (1/32π²)∫F<sup>a</sup>F̃<sup>a</sup> is a whole number. Equality holds exactly when F = F̃ or F = −F̃, and those fields
              solve the Yang–Mills equations.
            </>
          }
        >
          <p>
            Let F̃ be the dual of F, which swaps the planes 12 ↔ 34, 13 ↔ 42 and 14 ↔ 23. Duality preserves lengths, so 0 ≤ ∫(F ∓ F̃)² = 2∫F² ∓ 2∫FF̃. Hence ∫F² ≥ |∫FF̃| = 32π²|Q|, and dividing by 4g² gives the bound.
            Equality needs F = ±F̃.
          </p>
          <p>
            The Bianchi identity says D<sub>μ</sub>F̃<sub>μν</sub> = 0 for every connection. If F = ±F̃, the Yang–Mills equations D<sub>μ</sub>F<sub>μν</sub> = 0 follow at once. That Q is a whole number is topology: finite
            action makes the field a pure gauge far away, which gives a map from a large 3-sphere to SU(2), itself a 3-sphere, and Q counts how often it wraps round.
          </p>
        </TheoremProof>
        <Prose>
          Alexander Belavin, Alexander Polyakov, Albert Schwartz and Yuri Tyupkin found the first one in 1975 (<em>Physics Letters B</em> 59, 85). Three years later Michael Atiyah,
          Vladimir Drinfeld, Nigel Hitchin and Yuri Manin described all of them with nothing more than linear algebra (<em>Physics Letters A</em> 65, 185). For their
          role in quantum tunnelling, see{' '}
          <ModuleLink href="/quantum-field-theory/anomalies-and-topology">Quantum Field Theory: Anomalies and Topology</ModuleLink>.
        </Prose>
      </Section>

      <Section
        title="Cooling a Random Field"
        intro="Start from a typical configuration of the quantum theory and let it relax. The orange curve is the action, measured in instantons. Run it a few times."
        demo={<CoolingToInstantons />}
        minHeight={760}
      >
        <Prose>
          Cooling follows the action downhill, as water runs to the bottom of a valley. Valleys are labelled by the charge Q, so a field with Q = 1 cannot drain to the vacuum, at least until a
          lump becomes smaller than the lattice spacing. Michael Teper and others have used cooling since the 1980s to look at the topology of lattice fields.
        </Prose>
        <DeepDive title="Donaldson and four-dimensional space" accentColor="orange">
          <p>
            Karen Uhlenbeck proved in 1982 the analytic facts about connections with small curvature that make spaces of instantons manageable, including how a sequence of instantons can fail
            to converge only by shrinking to a point (<em>Communications in Mathematical Physics</em> 83, 11 and 31). Using them, Simon Donaldson, then a graduate student, studied the space of all
            instantons of charge 1 on a smooth four-dimensional manifold. He used that space, whose edge is a copy of the manifold itself, to prove that if the intersection form of a smooth, simply connected, compact 4-manifold is
            definite, it is the simplest possible one, a sum of squares (<em>Journal of Differential Geometry</em> 18, 279, 1983).
          </p>
          <p>
            Michael Freedman had shown a year earlier that topological 4-manifolds exist with many other definite forms. So those manifolds have no smooth structure at all. Combined with
            Freedman’s work, Donaldson’s theorem implies that ℝ⁴ has smooth structures different from the usual one, which happens in no other dimension. Both received Fields Medals in 1986, and Uhlenbeck the Abel Prize in
            2019. The classical equations have repaid mathematics many times over. The open problem is about the quantum theory.
          </p>
        </DeepDive>
      </Section>

      <Section
        title="Uniform Fields, Unruly Motion"
        intro="Suppose the field is the same at every point of space and only changes in time. Two components are left, and they move like a ball in a valley shaped like a cross. Follow it, and follow a twin that started almost at the same place."
        demo={<UniformFields />}
        minHeight={860}
      >
        <Prose>
          The energy here is ½(ẋ² + ẏ²) + ½g²x²y², which comes from the commutator and is absent from Maxwell’s theory. Sergei Matinyan, George Savvidy and Natalia Ter-Arutyunyan-Savvidy
          found chaotic motion in computer runs published in 1981. The quantum version holds a small surprise: although the valleys run off to infinity and a ball can roll along them for ever, the
          quantum energy levels are discrete, because the valley narrows and squeezing a wave costs energy. Barry Simon proved that in 1983. It is a cartoon of how a theory can lack a classical scale and still
          have a gap, as <Lesson slug="what-a-mass-gap-is" /> explores with models that can be solved.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The Yang–Mills action adds up the square of the curvature, and its critical points solve D<sub>μ</sub>F<sub>μν</sub> = 0.</li>
          <li>The action is at least 8π²/g² times the size of a whole number, the topological charge.</li>
          <li>Instantons are the fields that reach that bound, and they can have any size.</li>
          <li>Cooling a random lattice field often uncovers an instanton.</li>
          <li>Spaces of instantons gave Donaldson his theorem about smooth 4-manifolds.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
