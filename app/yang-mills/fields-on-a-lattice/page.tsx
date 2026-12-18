import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LatticeLab } from '@/components/YangMills/Lattice/LatticeLab';
import { OneLink } from '@/components/YangMills/Lattice/OneLink';
import { PlaquetteScan } from '@/components/YangMills/Lattice/PlaquetteScan';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Fields on a Lattice | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'Wilson’s lattice gauge theory, running live in your browser. Simulate SU(2) fields in two, three and four dimensions, redraw a single link, and measure the average plaquette against both expansions.',
};

export default function LatticePage() {
  return (
    <YangMillsPageLayout slug="fields-on-a-lattice">
      <PageHeader title="Fields on a Lattice" theme="orange">
        <p>
          In 1974 Kenneth Wilson replaced spacetime by a grid and put a group element on every link. The sum over histories becomes an ordinary integral over finitely many copies of a compact group, with nothing infinite and no need to choose a gauge. This
          is a definition of the theory at finite spacing, and it can be run on a computer. The fields on this page are being generated in your browser.
        </p>
      </PageHeader>

      <Section
        title="Simulate a Field"
        intro="Two lattices at the same coupling, one started at random and one perfectly smooth. Change β and the dimension."
        demo={<LatticeLab />}
        minHeight={800}
      >
        <Formula>
          weight = exp(−S), S = β Σ<sub>plaquettes</sub> (1 − ½ Tr U<sub>p</sub>), β = 4/g²
        </Formula>
        <TheoremProof
          accent="orange"
          name="Wilson’s action has the right limit"
          statement={
            <>
              For a smooth field on a lattice of spacing a, the action S tends to the Yang–Mills action (1/4g²) ∫ F<sup>a</sup><sub>μν</sub>F<sup>a</sup><sub>μν</sub> d⁴x as a → 0, and it is unchanged by every gauge transformation at every a.
            </>
          }
        >
          <p>
            The holonomy of a small square is U<sub>p</sub> = exp(a²F<sub>μν</sub>) up to higher order. With F = F<sup>a</sup>t<sub>a</sub> and t<sub>a</sub> = −iσ<sub>a</sub>/2, the angle of the rotation satisfies ½ Tr U<sub>p</sub> = cos(a²|F<sub>μν</sub>|/2), so
            1 − ½ Tr U<sub>p</sub> ≈ a⁴|F<sub>μν</sub>|²/8. Multiply by β = 4/g² and sum over the pairs μ &lt; ν: the plaquettes at one site give (a⁴/2g²) Σ<sub>μ&lt;ν</sub> |F<sub>μν</sub>|², which is a⁴ times the Yang–Mills density. Summing over sites gives the integral.
          </p>
          <p>
            A gauge transformation multiplies U<sub>p</sub> by a group element on one side and its inverse on the other. The trace does not change, and so neither does S.
          </p>
        </TheoremProof>
        <Prose>
          The limit for smooth fields is easy. A typical field drawn from this weight is far from smooth, and the limit of the probability distribution is the hard part of the Millennium problem.
        </Prose>
      </Section>

      <Section
        title="Redrawing One Link"
        intro="A simulation is this step, repeated: hold everything else fixed and redraw one link with the right probability. Compare two ways of doing it."
        demo={<OneLink />}
        minHeight={740}
      >
        <Prose>
          A link U appears in 2(d − 1) plaquettes, and each one contributes its other three sides, called a staple. The part of the action that depends on U is −β ½ Tr(UA), where A is the sum of the staples. For SU(2), A = kV with V in the group, so the pull
          is α = βk, and the half-trace a₀ of UV has density proportional to √(1 − a₀²) e<sup>αa₀</sup>. The sampler used on this page is the one of Anthony Kennedy and Brian Pendleton, <em>Physics Letters B</em> 156, 393 (1985).
        </Prose>
      </Section>

      <Section
        title="Scanning the Coupling"
        intro="Measure the average plaquette from strong coupling to weak, in two, three or four dimensions, and set it against what can be calculated by hand."
        demo={<PlaquetteScan />}
        minHeight={740}
      >
        <Prose>
          Creutz’s computer experiments of 1979 and 1980 found that SU(2) in four dimensions passes from strong to weak coupling smoothly, with no sharp transition on the way. This matters because confinement can be proved at strong coupling and the continuum is at weak
          coupling. <Lesson slug="confinement" /> looks at what is carried across.
        </Prose>
        <DeepDive title="What a simulation measures, and what it costs" accentColor="orange">
          <p>
            A run gives averages over a few hundred fields that are not independent, so every number here has an error bar made from blocks of consecutive measurements. Shortening the spacing by two in a fixed box in four dimensions multiplies the number of links
            by sixteen. Successive fields also resemble one another for longer, so the real cost grows faster than that.
          </p>
          <p>
            Three things separate a lattice result from a statement about the continuum: the statistical error, the finite box and the spacing. The published numbers used in these lessons come with studies of all three. The live ones come with the first only.
          </p>
        </DeepDive>
        <Prose>
          For a lattice with the two-element group and its phase transition, see <ModuleLink href="/quantum-field-theory/confinement">Quantum Field Theory: Confinement</ModuleLink>.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Lattice gauge theory puts a group element on each link and weights a field by exp(−S), where S adds up 1 − ½ Tr U<sub>p</sub> over plaquettes.</li>
          <li>The weight is exactly gauge invariant at every spacing, and for smooth fields S tends to the Yang–Mills action.</li>
          <li>For SU(2) one link can be redrawn from its exact distribution, and sweeping over all links samples the whole field.</li>
          <li>In four dimensions the average plaquette goes smoothly from its strong-coupling to its weak-coupling expansion.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
