import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HuffmanTreeBuilder } from '@/components/InformationTheory/SourceCoding/HuffmanTreeBuilder';
import { CompressionCompareDemo } from '@/components/InformationTheory/SourceCoding/CompressionCompareDemo';
import { KraftInequalityDemo } from '@/components/InformationTheory/SourceCoding/KraftInequalityDemo';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Source Coding & Huffman | Information Theory | MathAtlas',
  description:
    "Shannon's source coding theorem, Huffman codes, and the Kraft inequality. Optimal compression in three demos.",
};

export default function SourceCodingPage() {
  return (
    <InformationTheoryPageLayout slug="source-coding">
      <PageHeader title="Source Coding & Huffman" theme="orange">
        <p>
          How few bits can you spend per symbol without losing anything? The entropy, and
          <strong>Huffman coding</strong> gets within one bit of it by giving common symbols short
          codes.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Huffman Tree Builder"
          description="Pick a distribution or set your own with the sliders, then step through the merges of the two least likely nodes. Try Powers of 1/2, where Huffman matches the entropy exactly."
          theme="orange"
        />
        <HuffmanTreeBuilder />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            A source coder turns symbols into bits. The question Shannon answered
            in 1948 — and the question every compression algorithm since has
            inherited — is: how few bits, on average, can you possibly use?
            The answer is exactly the entropy of the source. The
            <strong> source-coding theorem</strong> states that the average code
            length L of any uniquely-decodable code satisfies
            L ≥ H(X). And constructive matches the bound: <strong>Huffman
            coding</strong> achieves L within one bit of H(X) for any discrete
            source, and zero bits in the limit when the codeword lengths can be
            chosen as exact log probabilities.
          </p>
          <p>
            The recipe is intuitive. Common symbols deserve short codes; rare
            symbols can afford long ones. Huffman&apos;s algorithm just keeps
            merging the two least-probable nodes into a new parent until a single
            binary tree remains. Reading the tree top-down — left as 0, right as
            1 — gives a prefix-free codebook, the optimal one. The
            <strong> Kraft inequality</strong> Σ 2<sup>−ℓᵢ</sup> ≤ 1 turns out to be the
            combinatorial budget that all prefix codes must respect: each
            codeword of length ℓ consumes 2<sup>−ℓ</sup> of a unit pie. Equality means
            the tree is full and no budget is wasted.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Huffman&apos;s algorithm:</strong> repeatedly merge the
              two lowest-probability nodes into a new parent; recurse on the
              resulting forest. The final tree is the optimal prefix code for
              the given distribution. Cost: O(n log n).
            </li>
            <li>
              <strong>Prefix code:</strong> a code in which no codeword is the
              prefix of another. Equivalent to placing codewords at the leaves
              of a binary tree, which is why every prefix code can be drawn
              and decoded by walking from the root.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Compression Compared"
          description="The same text coded three ways: fixed-length, Huffman, and the entropy bound. Huffman lands between them, never below entropy and less than one bit above it."
          theme="orange"
        />
        <CompressionCompareDemo />
        <DeepDive title="The source-coding theorem" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Source-coding theorem (Shannon, 1948):</strong> for any
              uniquely-decodable code over a source X with entropy H(X) bits,
              the average codeword length L = Σ pᵢ ℓᵢ satisfies
              L ≥ H(X). Conversely, there exists a prefix code with
              L &lt; H(X) + 1. Block-coding the source closes the remaining
              gap to zero in the limit.
            </li>
            <li>
              <strong>Optimality gap L − H:</strong> always less than 1 bit for
              Huffman, and exactly zero when every probability is a power of
              ½ (so the optimal length ℓᵢ = −log₂ pᵢ is an integer). Real
              compressors close the gap further with arithmetic coding and
              block coding.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="The Kraft Inequality"
          description={<MathText>{'Click nodes to claim them as codewords; a codeword of length ℓ uses 2^(−ℓ) of the budget and blocks its ancestors and descendants. The sum reaches 1 only when the tree is full.'}</MathText>}
          theme="orange"
        />
        <KraftInequalityDemo />
        <DeepDive title="The Kraft inequality" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Kraft inequality:</strong> Σ 2<sup>−ℓᵢ</sup> ≤ 1. Necessary and
              sufficient for codeword lengths {'{ℓᵢ}'} to admit a prefix code.
              Equality means the binary tree is full — no leaf is wasted.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>No lossless code can average fewer bits per symbol than the entropy H(X).</li>
          <li>Huffman coding builds the optimal prefix code by merging the two least likely nodes.</li>
          <li>Huffman stays within one bit of H(X), and matches it when every probability is a power of ½.</li>
          <li>Every prefix code obeys the Kraft inequality Σ 2<sup>−ℓᵢ</sup> ≤ 1.</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
