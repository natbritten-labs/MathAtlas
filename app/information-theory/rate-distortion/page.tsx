import type { Metadata } from 'next';
import { InformationTheoryPageLayout } from '@/components/InformationTheory/InformationTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GaussianRateDistortionCurve } from '@/components/InformationTheory/RateDistortion/GaussianRateDistortionCurve';
import { VectorQuantizationDemo } from '@/components/InformationTheory/RateDistortion/VectorQuantizationDemo';
import { JPEGStyleDemo } from '@/components/InformationTheory/RateDistortion/JPEGStyleDemo';

export const metadata: Metadata = {
  title: 'Rate-Distortion Theory | Information Theory | MathAtlas',
  description:
    'R(D) — the minimum bits per symbol needed to reconstruct a source within average distortion D. The math behind every JPEG, MP3, and modern codec.',
};

export default function RateDistortionPage() {
  return (
    <InformationTheoryPageLayout slug="rate-distortion">
      <PageHeader title="Rate-Distortion Theory" theme="amber">
        <p>
          Lossy compression trades a little accuracy for far fewer bits. <strong>Rate-distortion
          theory</strong> finds the best possible trade: the fewest bits per sample for a given
          amount of error.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="The Gaussian R(D) Curve"
          description="Drag the operating point along the curve. The rate shoots up as distortion nears zero and reaches zero at D = σ², where you just send the mean."
          theme="amber"
        />
        <GaussianRateDistortionCurve />
        <DeepDive title="The math objects" accentColor="amber">
          <p>
            Lossless coding answers the question &ldquo;how few bits do I need to
            recover the source <em>exactly</em>?&rdquo; The answer is the entropy
            H(X). Most of the world, though, does not need exact recovery. A
            photograph that&apos;s a fraction of a percent off pixel-by-pixel is
            still the same photograph; an audio signal off by a tenth of a decibel
            is still the same song. Lossy compression — JPEG, MP3, MPEG, every
            modern codec — trades a small, controlled amount of fidelity for a
            large reduction in bits.
          </p>
          <p>
            Rate-distortion theory is the mathematics of that trade-off. You fix a
            distortion measure d(x, x̂) — typically squared error — and a
            tolerable average distortion D. The <strong>rate-distortion function</strong>
            {' '}is the smallest rate R achievable at that distortion:
          </p>
          <p className="font-mono text-sm not-prose">
            R(D) = min<sub>q(x̂|x) : E[d(X,X̂)] ≤ D</sub> &nbsp;I(X; X̂)
          </p>
          <p>
            The minimum is over all conditional distributions q(x̂ | x) that meet
            the distortion budget; the objective is the mutual information between
            source and reconstruction. Lossless source coding is exactly the
            special case D = 0, where R(0) recovers H(X). For a Gaussian source
            N(0, σ²) under squared-error distortion the answer collapses to a
            single line:
          </p>
          <p className="font-mono text-sm not-prose">
            R(D) = ½ log₂(σ² / D), &nbsp;0 &lt; D ≤ σ²; &nbsp;R(D) = 0, &nbsp;D &gt; σ².
          </p>
          <p>
            That single formula is enough to derive the half-bit rule of thumb
            every codec engineer carries around: doubling your tolerable
            distortion saves you exactly half a bit per sample.
          </p>
          <ul className="space-y-3">
            <li>
              <strong>Distortion measure d(x, x̂):</strong> a non-negative
              function on source × reconstruction pairs. Squared error
              (x − x̂)² is the canonical choice; Hamming distance is the
              workhorse for discrete sources.
            </li>
            <li>
              <strong>Rate-distortion function R(D):</strong> the infimum of
              rates achievable at average distortion ≤ D. Always non-increasing
              and convex; tends to H(X) as D → 0 (discrete sources) or to ∞
              (continuous sources); hits 0 at some finite D<sub>max</sub>.
            </li>
            <li>
              <strong>Test channel q(x̂ | x):</strong> the conditional
              distribution that achieves the minimum. For a Gaussian source the
              optimal channel is itself Gaussian and easiest to write backwards:
              x = x̂ + N(0, D), with x̂ ~ N(0, σ²−D). The minimum is reached at
              the boundary where E[d(X, X̂)] = D exactly.
            </li>
            <li>
              <strong>Lossless coding as a special case:</strong> setting D = 0
              recovers Shannon&apos;s source-coding theorem, R(0) = H(X). Every
              entropy bound you have already met is a rate-distortion bound at
              zero distortion.
            </li>
            <li>
              <strong>Operational meaning:</strong> Shannon&apos;s
              rate-distortion theorem says that for any δ &gt; 0 and any rate
              R &gt; R(D), there exists a code (operating on long blocks of
              source symbols) that achieves average distortion ≤ D + δ. Below
              R(D), no code can. R(D) is both the best possible rate and an
              achievable one.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Vector Quantization"
          description="Pick a source and a number of centres k, and let Lloyd's algorithm (k-means) place them. Sending a centre's index costs log₂ k bits, so each k gives one point on an empirical R(D) curve."
          theme="amber"
        />
        <VectorQuantizationDemo />
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Transform Coding (Tiny JPEG)"
          description="Lower the quality to keep fewer DCT coefficients in each 8×8 block. Watch the rate fall, the distortion rise, and the error map show where detail is lost."
          theme="amber"
        />
        <JPEGStyleDemo />
        <DeepDive title="Practical codecs" accentColor="amber">
          <ul className="space-y-3">
            <li>
              <strong>Practical codecs:</strong> JPEG, MP3, AAC, MPEG, H.264,
              and friends are all approximations to R(D) for the relevant
              source. They diverge from the theoretical optimum in two ways —
              their distortion measure is perceptual, not squared error, and
              they use a bounded number of operations per symbol — but the
              shape of the trade-off is the same.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>R(D) is the fewest bits per symbol that reconstruct the source within distortion D.</li>
          <li>For a Gaussian source, R(D) = ½ log₂(σ²/D): doubling the distortion saves half a bit.</li>
          <li>Lossless coding is the D = 0 case: R(0) = H(X).</li>
          <li>JPEG and MP3 approximate R(D) by keeping a few low-frequency coefficients.</li>
        </ul>
      </SummaryCard>
    </InformationTheoryPageLayout>
  );
}
