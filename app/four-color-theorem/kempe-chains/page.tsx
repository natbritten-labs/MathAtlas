'use client';

import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { KempeChainVisualizer } from '@/components/FourColorTheorem/KempeChains/KempeChainVisualizer';
import { KempeProofWalkthrough } from '@/components/FourColorTheorem/KempeChains/KempeProofWalkthrough';
import { FiveColorTheoremProof } from '@/components/FourColorTheorem/KempeChains/FiveColorTheoremProof';
import { DeepDive } from '@/components/shared/DeepDive';

export default function KempeChainsPage() {
  return (
    <FourColorTheoremPageLayout slug="kempe-chains">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Kempe Chains &amp; Early Proof Attempts
        </h2>
        <p className="text-foreground/80">
          Follow a connected run of just two colors and swap them: the coloring stays
          valid. That trick nearly proved the theorem in 1879.
        </p>
      </section>

      {/* Demo 1: Kempe Chain Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Exploring Kempe Chains
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a pair of colors, click a vertex of one of them to light up its chain,
          then press Swap Colors. Notice the coloring stays valid and a color can free up
          next to the chain.
        </p>
        <KempeChainVisualizer />
        <DeepDive title="Exploring Kempe Chains" accentColor="blue">
          <p>
            Kempe chains are the central technique in both the failed and successful
            approaches to the four color theorem. Named after Alfred Kempe, who
            introduced them in his celebrated 1879 proof attempt, these structures
            capture a simple but powerful idea: if you have a valid coloring and you
            swap two colors along a connected component, the coloring remains valid.
          </p>
          <p>
            Kempe&apos;s proof was widely accepted for eleven years before Percy Heawood
            discovered a subtle flaw in the argument for vertices of degree five. Yet
            the technique itself was not at fault -- Kempe chains remain indispensable
            in every known proof of the four color theorem, including the 1976
            computer-assisted proof by Appel and Haken.
          </p>
          <p>
            <strong>Key insight:</strong> A Kempe chain for colors c1 and c2 starting at
            vertex v is the maximal connected subgraph of vertices colored c1 or c2 that
            contains v. Swapping colors along a chain always preserves the validity of
            the coloring.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Kempe's Proof Attempt */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Kempe&apos;s Proof Attempt
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Next Step to follow Kempe&apos;s argument. It works up to degree 4; watch
          how at degree 5 the two chain swaps get in each other&apos;s way.
        </p>
        <KempeProofWalkthrough />
        <DeepDive title="Kempe&apos;s Proof Attempt" accentColor="blue">
          <p>
            In 1879, Alfred Kempe published what he believed was a complete proof of the
            four color theorem. His inductive argument worked beautifully for vertices
            of degree at most 4, but the case of degree 5 contained a subtle error.
          </p>
          <p>
            <strong>Key insight:</strong> Kempe&apos;s proof worked perfectly for
            vertices of degree 4 but failed for degree 5 because two Kempe chain swaps
            can interfere with each other. Heawood found this flaw in 1890 -- eleven
            years later.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Five Color Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Five Color Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the five-color proof with Next. This time a single chain swap
          always frees a color for the last vertex.
        </p>
        <FiveColorTheoremProof />
        <DeepDive title="The Five Color Theorem" accentColor="blue">
          <p>
            While Kempe&apos;s four-color proof was flawed, Heawood salvaged enough of
            the argument to prove the five color theorem: every planar graph can be
            properly colored with at most five colors. The key difference is that with
            five colors, a single Kempe chain swap always suffices -- no interference is
            possible.
          </p>
          <p>
            <strong>Key insight:</strong> With five colors instead of four, the Kempe
            chain argument works cleanly because a degree-5 vertex has 5 neighbors using
            at most 5 colors, and a single chain swap always frees up a color.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>A Kempe chain</strong> is a connected two-colored patch; swapping
            its colors keeps the coloring valid
          </li>
          <li>
            <strong>Kempe&apos;s 1879 proof</strong> stood for 11 years before Heawood
            found the degree-5 flaw
          </li>
          <li>
            <strong>Five colors always suffice,</strong> by a clean Kempe chain argument
          </li>
          <li>
            <strong>Kempe chains remain essential</strong> in every later proof,
            including Appel-Haken
          </li>
        </ul>
      </section>
    </FourColorTheoremPageLayout>
  );
}
