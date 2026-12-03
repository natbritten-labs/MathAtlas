import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { FunctionExplorer } from '@/components/ComplexAnalysis/FunctionExplorer';
import { ElementaryFunctionsGallery } from '@/components/ComplexAnalysis/ElementaryFunctionsGallery';
import { PolynomialRootFinder } from '@/components/ComplexAnalysis/PolynomialRootFinder';
import { BranchCutDemo } from '@/components/ComplexAnalysis/BranchCutDemo';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Complex Functions | Complex Analysis',
  description:
    'Explore elementary complex functions with stunning domain coloring visualizations. See the phase and magnitude of complex functions.',
};

export default function ComplexFunctionsPage() {
  return (
    <ComplexPageLayout slug="functions">
      {/* Introduction */}
      <PageHeader title="Visualizing Complex Functions" theme="orange">
        <p>
          A complex function turns one plane into another, too many dimensions for an ordinary
          graph. <strong>Domain coloring</strong> paints each input point by its output instead.
        </p>
      </PageHeader>

      {/* Demo 1: Function Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 1: Function Explorer with Domain Coloring"
          theme="orange"
          description={
            <p className="mb-0">
              Choose a function and read its colors: hue shows the phase (argument), brightness the
              magnitude. Zeros appear black, poles appear white.
            </p>
          }
        />
        <FunctionExplorer />
        <DeepDive title="Visualizing Complex Functions" accentColor="orange">
          <p>
            Complex functions map the complex plane to itself: f: ℂ → ℂ. Unlike real functions that
            we can graph as curves, complex functions need a different visualization technique.
          </p>
          <p>
            Enter <strong>domain coloring</strong>: we encode the output using color! The{' '}
            <strong>hue</strong> represents the phase (argument) and the <strong>brightness</strong>{' '}
            represents the magnitude. This creates stunning visualizations that reveal the structure
            of complex functions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Elementary Functions Gallery */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 2: Elementary Functions Gallery"
          theme="orange"
          description={
            <p className="mb-0">
              Click any function to open it up. Compare where exp, sine, log, and the powers put
              their zeros and poles, and where their colors repeat.
            </p>
          }
        />
        <ElementaryFunctionsGallery />
      </section>

      {/* Demo 3: Polynomial Root Finder */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 3: Polynomial Root Finder"
          theme="orange"
          description={
            <p className="mb-0">
              Choose a polynomial and count the black points. A degree-n polynomial always has exactly
              n roots in the complex plane, counting multiplicity.
            </p>
          }
        />
        <PolynomialRootFinder />
      </section>

      {/* Demo 4: Branch Cuts & Multi-valued Functions */}
      <section className="space-y-4">
        <SectionHeader
          title="Demo 4: Branch Cuts & Multi-valued Functions"
          theme="green"
          description={
            <p className="mb-0">
              Choose log(z), √z, or the cube root and find the line where the colors jump. That seam
              is the <strong>branch cut</strong> that makes the function single-valued.
            </p>
          }
        />
        <BranchCutDemo />
      </section>

      {/* Summary */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Domain coloring shows phase as hue and magnitude as brightness</li>
          <li>Zeros show up black and poles show up white</li>
          <li>A degree-n polynomial has exactly n complex roots</li>
          <li>Branch cuts make multi-valued functions like log(z) single-valued</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
