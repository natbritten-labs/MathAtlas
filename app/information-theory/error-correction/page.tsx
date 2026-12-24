import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HammingCodeDemo } from '@/components/InformationTheory/ErrorCorrection/HammingCodeDemo';
import { DecodingSpheresVisualization } from '@/components/InformationTheory/ErrorCorrection/DecodingSpheresVisualization';
import { ReedSolomonDemo } from '@/components/InformationTheory/ErrorCorrection/ReedSolomonDemo';

export const metadata: Metadata = {
  title: 'Error-Correcting Codes | Information Theory | MathAtlas',
  description:
    'Hamming codes, decoding spheres, and Reed-Solomon. How redundancy lets receivers detect and correct errors introduced by noisy channels.',
};

export default function ErrorCorrectionPage() {
  return (
    <InformationTheoryPageLayout slug="error-correction">
      <PageHeader title="Error-Correcting Codes" theme="amber">
        <p>
          Error-correcting codes add a little redundancy so a receiver can repair symbols that
          flip in transit. They protect CDs, QR codes, and the pictures Voyager sends home.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Hamming(7,4) and the Three Parity Circles"
          description="Toggle the four data bits to re-encode, then click any bit on the diagram to flip it. The failing parity circles name the flipped bit; flip two bits and the decoder is fooled."
          theme="amber"
        />
        <HammingCodeDemo />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            Shannon&apos;s noisy channel coding theorem promises that reliable
            communication is possible up to channel capacity — but it does not
            tell you <em>how</em>. Error-correcting codes are the constructive
            answer. They take k information symbols, append redundancy, and
            transmit n &gt; k symbols. A clever receiver can then recover the
            original message even when some of those symbols flip mid-flight.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Syndrome:</strong> the result of the parity-check
              equations applied to the received word. A zero syndrome means
              no detected error; for Hamming(7,4) the syndrome read in binary
              is exactly the bit position of a single error.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Decoding Spheres"
          description="Switch between codes and watch the decoding spheres around each codeword. Minimum distance 3 leaves room to correct one error; distance 1 or 2 does not."
          theme="amber"
        />
        <DecodingSpheresVisualization />
        <DeepDive title="Hamming space" accentColor="amber">
          <p>
            The geometry behind every code is the same. Each codeword sits at
            the center of a <strong>decoding sphere</strong> in Hamming space —
            the set of all received words it is closer to than any other codeword.
            A code with minimum distance d has spheres of radius ⌊(d−1)/2⌋, so
            it can <strong>detect d−1 errors and correct ⌊(d−1)/2⌋</strong>.
            Hamming(7,4) has d = 3 and corrects one bit error per block;
            Reed-Solomon codes work over larger alphabets and correct symbol
            errors, which is why they protect CDs, QR codes, and the data
            packets sent home by the Voyager probes.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Block code (n, k, d):</strong> a set of M = q<sup>k</sup> codewords
              of length n over an alphabet of size q, with minimum pairwise
              Hamming distance d. The rate is k/n; the redundancy is n − k.
            </li>
            <li>
              <strong>Hamming distance:</strong> the number of positions in
              which two equal-length words differ. The minimum distance d
              determines what the code can do: detect any pattern of up to
              d − 1 errors, or correct up to ⌊(d − 1)/2⌋.
            </li>
            <li>
              <strong>Decoding spheres:</strong> the ball of radius t = ⌊(d−1)/2⌋
              around each codeword. Spheres around distinct codewords are
              disjoint, so a received word inside any sphere decodes uniquely
              to its center.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Reed-Solomon over GF(11)"
          description="Set n, k, and the number of symbol errors. Up to ⌊(n−k)/2⌋ errors the polynomial comes back; push past that and the decoder picks the wrong one."
          theme="amber"
        />
        <ReedSolomonDemo />
        <DeepDive title="Reed-Solomon and the Singleton bound" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Singleton bound:</strong> for any (n, k, d) code,
              k + d ≤ n + 1. Codes that meet this bound are called MDS
              (maximum distance separable). Reed-Solomon codes are MDS.
            </li>
            <li>
              <strong>Reed-Solomon:</strong> evaluations of a degree-&lt;k
              polynomial at n distinct points in a finite field. Any k
              uncorrupted evaluations recover the polynomial via Lagrange
              interpolation, corrupting more than ⌊(n−k)/2⌋ defeats it.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>Codewords sit far apart in Hamming space, and decoding picks the nearest one.</li>
          <li>A code with minimum distance d detects d − 1 errors and corrects ⌊(d − 1)/2⌋.</li>
          <li>Hamming(7,4) corrects any single-bit error; the syndrome names the bit to flip.</li>
          <li>Reed-Solomon codes meet the Singleton bound k + d ≤ n + 1.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/error-correcting-codes">Error-Correcting Codes</ModuleLink>, where
          these ideas repair scratched QR codes, compact discs and pictures from space.
        </p>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
