import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { FluidFlowDemo } from '@/components/ComplexAnalysis/FluidFlowDemo';
import { PotentialFieldDemo } from '@/components/ComplexAnalysis/PotentialFieldDemo';
import { ApplicationsShowcase } from '@/components/ComplexAnalysis/ApplicationsShowcase';
import {
  PageHeader,
  SummaryCard,
  InfoCard,
  GridCard,
  HighlightBox,
  FormulaBox,
} from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MATH } from '@/lib/complex/math-symbols';

export default function ApplicationsPage() {
  return (
    <ComplexPageLayout slug="applications">
      {/* Introduction */}
      <PageHeader title="Real-World Applications" theme="green">
        <p>
          Analytic functions solve Laplace&apos;s equation for free, so they describe steady
          flows, electric fields, and heat. Here they draw streamlines and field lines for you.
        </p>
      </PageHeader>

      {/* Demo 1: Fluid Flow */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            1. Fluid Flow Around Obstacles
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a flow pattern and toggle the streamlines (blue) and equipotential lines (pink).
            Wherever they meet, they cross at right angles.
          </p>
        </div>
        <FluidFlowDemo />
        <DeepDive title="Why Complex Analysis Works So Well" accentColor="orange">
          <p>
            Complex analysis isn&apos;t just beautiful mathematics - it&apos;s an essential tool
            across physics, engineering, and applied sciences. From designing aircraft wings to
            analyzing electrical circuits, complex methods solve problems that would be intractable
            with real analysis alone.
          </p>
          <HighlightBox theme="green" variant="strong">
            <div className="text-center text-foreground mb-2">
              <strong>Why Complex Analysis Works So Well:</strong>
            </div>
            <ul className="list-disc list-inside space-y-2">
              <li>
                Analytic functions automatically satisfy Laplace&apos;s equation ({MATH.LAPLACIAN}
                {MATH.PHI} = 0)
              </li>
              <li>Conformal mappings preserve angles and solve PDEs in complex domains</li>
              <li>Residue theorem evaluates real integrals that resist other methods</li>
              <li>Complex potentials elegantly encode both scalar and vector fields</li>
            </ul>
          </HighlightBox>
          <p>
            In this section, we explore three major application areas: fluid dynamics,
            electrostatics, and a showcase of diverse real-world uses across multiple fields.
          </p>
        </DeepDive>
        <DeepDive title="The Complex Potential" accentColor="orange">
          <p>
            In 2D incompressible, irrotational fluid flow, the <strong>complex potential</strong>{' '}
            {MATH.OMEGA_UPPER}(z) = {MATH.PHI}(x,y) + i{MATH.PSI}(x,y) elegantly combines:
          </p>
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <GridCard title={`Velocity Potential ${MATH.PHI}`} theme="blue">
              Real part of {MATH.OMEGA_UPPER}. Gradient gives velocity:{' '}
              <strong>
                v{MATH.VECTOR_ARROW} = {MATH.NABLA}
                {MATH.PHI}
              </strong>
              <br />
              Level curves {MATH.PHI} = constant are equipotential lines.
            </GridCard>
            <GridCard title={`Stream Function ${MATH.PSI}`} theme="teal">
              Imaginary part of {MATH.OMEGA_UPPER}. Level curves {MATH.PSI} = constant are
              streamlines (flow paths).
              <br />
              Orthogonal to equipotential lines!
            </GridCard>
          </div>
          <p>
            Because {MATH.OMEGA_UPPER} is analytic, {MATH.PHI} and {MATH.PSI} automatically satisfy
            Laplace&apos;s equation and the Cauchy-Riemann equations ensure the level curves are
            orthogonal.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Electrostatic Potential Fields */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            2. Electrostatic Potential Fields
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Drag the charges, add your own, and change their size and sign. Field lines and
            equipotentials redraw as you move, and always cross at right angles.
          </p>
        </div>
        <PotentialFieldDemo />
        <DeepDive title="The Complex Potential of Line Charges" accentColor="orange">
          <p>
            In two dimensions a &quot;point charge&quot; is really a long straight wire seen end-on.
            Its potential grows like log r rather than 1/r, which is exactly what a complex
            logarithm provides:
          </p>
          <InfoCard title="Complex potential:" theme="purple" variant="strong">
            <FormulaBox className="my-2">
              {MATH.OMEGA_UPPER}(z) = {MATH.SUM} q<sub>k</sub> log(z − z<sub>k</sub>) = {MATH.PHI} + i
              {MATH.PSI}
            </FormulaBox>
            <div className="text-sm mt-3 space-y-2">
              <p>
                <strong>Real part</strong>: {MATH.PHI} = {MATH.SUM} q<sub>k</sub> log|z − z<sub>k</sub>|.
                In units where 1/(2{MATH.PI}ε₀) = 1, the electric potential is V = −{MATH.PHI}, so
                the equipotentials are the level curves of {MATH.PHI}.
              </p>
              <p>
                <strong>Imaginary part</strong>: {MATH.PSI} = {MATH.SUM} q<sub>k</sub> arg(z − z
                <sub>k</sub>). Its level curves are the field lines.
              </p>
            </div>
          </InfoCard>
          <p>
            The field is E = conj({MATH.OMEGA_UPPER}′(z)) = {MATH.SUM} q<sub>k</sub>(z − z<sub>k</sub>)/|z − z
            <sub>k</sub>|², pointing away from positive charges. Because {MATH.OMEGA_UPPER} is
            analytic, the Cauchy–Riemann equations make the two families of curves cross at right
            angles, and superposition is just addition of potentials.
          </p>
          <p>
            <strong>Why the lines never jump:</strong> arg(z − z<sub>k</sub>) is only defined up to
            multiples of 2{MATH.PI}, so {MATH.PSI} jumps by 2{MATH.PI}q<sub>k</sub> across any branch
            cut. The demo unwraps the angles inside each grid cell before tracing, and keeps the
            charges whole numbers so that a charge q sends out exactly 12|q| field lines. Gauss&apos;s
            law is then visible by counting: the net number of lines leaving a closed curve is
            12 times the charge inside, and when the total charge Q is not zero, 12|Q| lines run off to
            infinity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Real-World Applications Showcase */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            3. Applications Across Science & Engineering
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a field, from signal processing to number theory, and see how it uses complex
            analysis, with key formulas and real examples.
          </p>
        </div>
        <ApplicationsShowcase />
        <DeepDive title="The Power of Complex Methods" accentColor="orange">
          <p>
            Complex analysis appears in surprising places across mathematics, physics, and
            engineering. Here are just a few of the many fields that rely on complex methods:
          </p>
          <p>
            <strong>Unified Framework:</strong> Complex analysis provides a single elegant
            framework for problems in fluid dynamics, electromagnetism, heat flow, and more.
          </p>
          <p>
            <strong>Conformal Mapping Magic:</strong> Transform complicated domains into simple
            ones, solve there, then transform back. This solves PDEs that would be impossible
            otherwise!
          </p>
          <p>
            <strong>Residue Calculus:</strong> The residue theorem evaluates integrals in physics
            (Feynman diagrams), signal processing (Fourier transforms), and probability theory.
          </p>
          <p>
            <strong>Control Theory:</strong> Transfer functions H(s) in the complex s-plane
            determine system stability. Poles in right half-plane = unstable system!
          </p>
          <p>
            <strong>Quantum Mechanics:</strong> Wave functions {MATH.PSI}(x,t) are
            complex-valued. Probability = |{MATH.PSI}|². Complex analysis is fundamental to quantum
            theory.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <SummaryCard title="The Power of Complex Methods" theme="rose">
        <ul className="space-y-1 list-disc list-inside">
          <li>Analytic functions satisfy Laplace&apos;s equation automatically</li>
          <li>One complex potential gives both streamlines and equipotential lines</li>
          <li>Conformal maps carry solutions from simple domains to hard ones</li>
          <li>Control theory, signal processing, and quantum mechanics all run on complex numbers</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
