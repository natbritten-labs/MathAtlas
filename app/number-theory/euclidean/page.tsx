import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { EuclideanAlgorithmStepper } from '@/components/NumberTheory/EuclideanAlgorithmStepper';
import { BezoutIdentityFinder } from '@/components/NumberTheory/BezoutIdentityFinder';
import { GCDLCMRelationship } from '@/components/NumberTheory/GCDLCMRelationship';
import { GCDGridVisualization } from '@/components/NumberTheory/GCDGridVisualization';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'GCD, LCM & the Euclidean Algorithm | Number Theory',
  description:
    'Master the oldest algorithm in mathematics: computing GCD through repeated division, Bézout\'s identity, and the relationship between GCD and LCM.',
};

export default function EuclideanPage() {
  return (
    <NumberTheoryPageLayout slug="euclidean">
      {/* Introduction */}
      <PageHeader title="The Oldest Algorithm" theme="amber">
        <p>
          Euclid&apos;s 2,300-year-old recipe for the greatest common divisor is still in daily
          use. Watch it tile rectangles, solve equations, and count points on a grid.
        </p>
      </PageHeader>

      {/* Demo 1: Euclidean Algorithm Stepper */}
      <section className="space-y-4">
        <SectionHeader
          title="Euclidean Algorithm Visualizer"
          theme="amber"
          description={
            <p className="mb-0">
              Pick two numbers and step through the divisions. The rectangle fills with squares,
              and the smallest square that fits is the GCD.
            </p>
          }
        />
        <EuclideanAlgorithmStepper />
        <DeepDive title="Euclidean Algorithm Visualizer" accentColor="amber">
          <p>
            The <strong>Euclidean algorithm</strong>, described by Euclid around 300 BC, is the oldest
            known algorithm still in widespread use. It computes the <strong>greatest common divisor</strong> (GCD)
            of two integers through repeated division &mdash; and it has a beautiful geometric interpretation.
          </p>
          <p>
            Beyond computing GCD, the <strong>extended Euclidean algorithm</strong> finds integers x and y
            satisfying <strong>ax + by = gcd(a, b)</strong> (B&eacute;zout&apos;s identity). This result
            is foundational for modular arithmetic, cryptography, and Diophantine equations.
          </p>
          <p>
            Watch the algorithm in action: at each step, divide the larger number by the smaller,
            keep the remainder, and repeat. The geometric interpretation shows this as tiling
            a rectangle with squares &mdash; the GCD is the side length of the smallest square
            that tiles the original rectangle.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Bézout's Identity */}
      <section className="space-y-4">
        <SectionHeader
          title="Bézout's Identity Finder"
          theme="amber"
          description={
            <p className="mb-0">
              Step through the forward pass to the GCD, then watch back-substitution find x and y
              with <strong>ax + by = gcd(a, b)</strong>.
            </p>
          }
        />
        <BezoutIdentityFinder />
        <DeepDive title="Bézout's Identity Finder" accentColor="amber">
          <p>
            The extended Euclidean algorithm goes further: it finds integers x and y such
            that <strong>ax + by = gcd(a, b)</strong>. Watch the forward pass compute the GCD,
            then the back-substitution recover the B&eacute;zout coefficients.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: GCD-LCM Relationship */}
      <section className="space-y-4">
        <SectionHeader
          title="GCD and LCM Relationship"
          theme="amber"
          description={
            <p className="mb-0">
              Slide the two numbers and compare their prime factors: GCD keeps the smaller power
              of each prime, LCM the larger.
            </p>
          }
        />
        <GCDLCMRelationship />
        <DeepDive title="GCD and LCM Relationship" accentColor="amber">
          <p>
            The GCD and LCM are two sides of the same coin. Through prime factorizations,
            GCD takes the <em>minimum</em> exponent of each prime while LCM takes
            the <em>maximum</em>. Together they satisfy the beautiful identity:{' '}
            <strong>gcd(a,b) &times; lcm(a,b) = a &times; b</strong>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: GCD Grid */}
      <section className="space-y-4">
        <SectionHeader
          title="GCD as Lattice Points"
          theme="yellow"
          description={
            <p className="mb-0">
              Drag the endpoint of the segment from (0,0). Count the grid points it passes
              through: always <strong>gcd(a,b) + 1</strong>.
            </p>
          }
        />
        <GCDGridVisualization />
        <DeepDive title="GCD as Lattice Points" accentColor="amber">
          <p>
            Here&apos;s a surprising geometric fact: draw a line segment from (0,0) to (a,b)
            on an integer grid. The number of lattice points on the segment (including
            endpoints) is exactly <strong>gcd(a,b) + 1</strong>. Drag the endpoint to explore!
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>The Euclidean algorithm and its geometric rectangle-tiling interpretation</li>
          <li>B&eacute;zout&apos;s identity and the extended Euclidean algorithm</li>
          <li>The deep connection between GCD and LCM through prime factorizations</li>
          <li>The geometric meaning of GCD as lattice point counting</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
