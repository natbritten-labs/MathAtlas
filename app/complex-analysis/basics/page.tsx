import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { ComplexArithmetic } from '@/components/ComplexAnalysis/ComplexArithmetic';
import { PolarConverter } from '@/components/ComplexAnalysis/PolarConverter';
import { ConjugateModulus } from '@/components/ComplexAnalysis/ConjugateModulus';
import { RootsOfUnity } from '@/components/ComplexAnalysis/RootsOfUnity';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Complex Numbers Basics | Complex Analysis',
  description:
    'Master complex arithmetic, polar form, and the geometry of the complex plane through interactive visualizations.',
};

export default function ComplexBasicsPage() {
  return (
    <ComplexPageLayout slug="basics">
      {/* Introduction */}
      <PageHeader title="Welcome to the Complex Plane!" theme="orange">
        <p>
          Add one new number, <strong>i = √(-1)</strong>, and the number line opens into a plane.
          On that plane, adding is sliding and multiplying is turning.
        </p>
      </PageHeader>

      {/* Demo 1: Complex Arithmetic */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 1: Complex Arithmetic Visualizer"
          theme="orange"
          description={
            <p className="mb-0">
              Choose addition or multiplication and move the sliders for z₁ and z₂. Addition slides
              one arrow onto the other; multiplication rotates and scales.
            </p>
          }
        />
        <ComplexArithmetic />
        <DeepDive title="Welcome to the Complex Plane" accentColor="orange">
          <p>
            Complex numbers extend the real number system by introducing{' '}
            <strong>i = √(-1)</strong>, the imaginary unit. Every complex number can be written as{' '}
            <strong>z = a + bi</strong> where <em>a</em> is the real part and <em>b</em> is the
            imaginary part.
          </p>
          <p>
            Unlike real numbers that live on a line, complex numbers live on a plane - the{' '}
            <strong>complex plane</strong>. This gives them rich geometric structure that makes
            complex analysis incredibly powerful and beautiful.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Polar Converter */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 2: Polar vs. Cartesian Form"
          theme="orange"
          description={
            <p className="mb-0">
              Move the sliders and watch <strong>a + bi</strong> and <strong>r∠θ</strong> change
              together. Euler&apos;s formula links them: <strong>e<sup>iθ</sup> = cos(θ) + i·sin(θ)</strong>
            </p>
          }
        />
        <PolarConverter />
      </section>

      {/* Demo 3: Conjugate & Modulus */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 3: Complex Conjugate & Modulus"
          theme="orange"
          description={
            <p className="mb-0">
              Move z and watch its conjugate z̄ mirror it across the real axis. The product always
              lands on the real number <strong>z · z̄ = |z|²</strong>
            </p>
          }
        />
        <ConjugateModulus />
      </section>

      {/* Demo 4: Roots of Unity */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 4: Roots of Unity"
          theme="green"
          description={
            <p className="mb-0">
              Change <em>n</em> and watch the solutions of <strong>z<sup>n</sup> = 1</strong> spread into a
              regular polygon on the unit circle.
            </p>
          }
        />
        <RootsOfUnity />
      </section>

      {/* Summary */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Adding complex numbers adds arrows; multiplying rotates and scales</li>
          <li>Cartesian a + bi and polar r∠θ name the same point</li>
          <li>The conjugate reflects across the real axis, and z · z̄ = |z|²</li>
          <li>The nth roots of unity form a regular n-gon on the unit circle</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
