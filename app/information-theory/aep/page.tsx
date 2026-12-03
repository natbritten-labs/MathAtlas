import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TypicalSetExplorer } from '@/components/InformationTheory/AEP/TypicalSetExplorer';
import { TypicalVsAtypical } from '@/components/InformationTheory/AEP/TypicalVsAtypical';
import { CompressibilityDemo } from '@/components/InformationTheory/AEP/CompressibilityDemo';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Asymptotic Equipartition Property | Information Theory | MathAtlas',
  description:
    'The AEP: long sequences from an i.i.d. source are almost certainly typical, with per-symbol log-probability close to H(X). The mathematical foundation of compression.',
};

export default function AEPPage() {
  return (
    <InformationTheoryPageLayout slug="aep">
      <PageHeader title="The Asymptotic Equipartition Property" theme="amber">
        <p>
          In a long run of coin flips, almost every sequence you could actually see has about
          the same probability. That fact, the <strong>Asymptotic Equipartition Property</strong>,
          is why compression works.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Watch the Histogram Concentrate"
          description="Pick a source and raise n. The histogram of −(1/n) log P over 600 sampled sequences tightens around H(X), and the shaded band marks the ε-typical sequences."
          theme="amber"
        />
        <TypicalSetExplorer />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            Take an i.i.d. source X with entropy H(X) and look at a very long
            sample sequence X₁, X₂, …, X<sub>n</sub>. The Asymptotic Equipartition
            Property — the AEP — says that almost every such sequence has
            essentially the same probability: roughly 2<sup>−nH(X)</sup>. Equivalently,
            the per-symbol log-probability concentrates on H(X):
          </p>
          <p>
            <strong>−(1/n) log P(X₁…X<sub>n</sub>) → H(X)</strong> almost surely as n → ∞.
            This is just the law of large numbers applied to the random variable
            −log p(X), whose expected value is exactly the entropy.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>The empirical entropy rate:</strong> for a sequence
              x = (x₁, …, x<sub>n</sub>) drawn i.i.d. from a source with distribution p,
              the per-symbol log-probability is −(1/n) log P(x) =
              −(1/n) Σ log p(x<sub>i</sub>). Its expected value is H(X), and the law
              of large numbers makes it converge to H(X) in probability.
            </li>
            <li>
              <strong>The typical set T<sub>ε</sub><sup>n</sup>:</strong> all sequences x with
              |−(1/n) log P(x) − H(X)| ≤ ε. By construction every typical
              sequence has probability between 2<sup>−n(H+ε)</sup> and 2<sup>−n(H−ε)</sup> —
              they are all roughly equiprobable, hence the name.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Typical vs Atypical Sequences"
          description={<MathText>{'Push the bias p away from 1/2 and compare 2^n with ≈ 2^(nH(p)). The typical set shrinks to a sliver of all sequences, yet it still carries almost all the probability.'}</MathText>}
          theme="amber"
        />
        <TypicalVsAtypical />
        <DeepDive title="The typical set" accentColor="amber">
          <p>
            The consequence is dramatic. Out of the 2<sup>n</sup> possible binary
            sequences of length n, almost all of the probability mass sits on a
            much smaller subset — the <strong>typical set</strong> T<sub>ε</sub><sup>n</sup> of
            size ≈ 2<sup>nH(X)</sup>. When the source is biased, that subset is a tiny
            sliver of the full cube. This is the mathematical reason compression
            works: long messages from a structured source live on a vanishingly
            small fraction of the possible sequence space, and we only need
            enough bits to address that small fraction.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Two AEP guarantees (Cover &amp; Thomas, Theorem 3.1.2):</strong>
              {' '}for every ε &gt; 0 and large enough n, P(X<sup>n</sup> ∈ T<sub>ε</sub><sup>n</sup>) ≥ 1 − ε,
              and (1 − ε) · 2<sup>n(H − ε)</sup> ≤ |T<sub>ε</sub><sup>n</sup>| ≤ 2<sup>n(H + ε)</sup>. Almost
              all of the probability sits on a set of size approximately
              2<sup>nH</sup>.
            </li>
            <li>
              <strong>Why &ldquo;equipartition&rdquo;:</strong> within the
              typical set, sequences differ in probability only by factors of
              2<sup>±nε</sup>, which becomes negligible compared to the absolute
              probability 2<sup>−nH</sup>. For practical purposes the typical set is
              uniform.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Achievable Compression Rate"
          description="Set the bias p and grow n. Typical sequences get about n(H + ε) bits, atypical ones get n, and the per-symbol rate converges to H(p)."
          theme="amber"
        />
        <CompressibilityDemo />
        <DeepDive title="Source coding consequence" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Source coding consequence:</strong> any rate R &gt; H(X)
              is achievable — assign one short codeword to each typical
              sequence (about ⌈n(H + ε)⌉ bits suffice to address them all)
              and accept a vanishingly small failure probability on the
              atypical tail. No rate below H is achievable. This is Shannon&apos;s
              first theorem.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>−(1/n) log P(X₁…X<sub>n</sub>) converges to H(X) as n grows.</li>
          <li>Almost all the probability sits on the typical set, of size ≈ 2<sup>nH(X)</sup>.</li>
          <li>Every typical sequence has probability ≈ 2<sup>−nH(X)</sup>: that is the &ldquo;equipartition&rdquo;.</li>
          <li>Coding only the typical sequences compresses the source to H(X) bits per symbol.</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
