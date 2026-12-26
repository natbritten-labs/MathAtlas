import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ScalingFit } from '@/components/LanguageModels/Scale/ScalingFit';
import { ComputeBudget } from '@/components/LanguageModels/Scale/ComputeBudget';
import { EmergenceMirage } from '@/components/LanguageModels/Scale/EmergenceMirage';

export const metadata: Metadata = {
  title: 'Bigger and Bigger | How Language Models Work | MathAtlas',
  description:
    'Fit a scaling law to six real training runs and predict a seventh before revealing it, split a compute budget between model size and data with the Chinchilla law and its refit, and see how a measure can make smooth progress look sudden.',
};

export default function BiggerAndBiggerPage() {
  return (
    <LanguageModelsPageLayout slug="bigger-and-bigger">
      <Opening title="Bigger and Bigger">
        Between 2018 and 2024 the largest language models grew from about a hundred million numbers to hundreds of billions, and the arithmetic spent training them grew by more than a million times. The bet behind that growth was a
        regularity: as models, data and compute grow, the loss falls along a smooth, predictable curve.
      </Opening>

      <Part
        title="Predict the Big One"
        intro="Six real runs of our model at six widths. Fit a curve to the smaller ones, predict the largest, then reveal it."
        demo={<ScalingFit />}
        minHeight={760}
      >
        <Fact kind="Claim" name="scaling laws (Kaplan and others, 2020)">
          For models trained well enough, held-out loss falls as a power of each resource while the others are not the bottleneck: roughly L(N) = (N<sub>c</sub>/N)<sup>α</sup> for parameters N, and likewise for data and compute, over
          many orders of magnitude. The exponents are small, around 0.05 to 0.1 in their fits, so each tenfold increase buys a fixed, modest improvement.
        </Fact>
        <Prose>
          A power law is a straight line on logarithmic axes, which is what makes extrapolation tempting: fit cheap small runs and read off an expensive big one. Laboratories do this before committing to a large training run. The laws
          describe loss, the average surprise on text, not any particular skill, and nothing guarantees that a line which has held over six orders of magnitude will hold over the seventh.
        </Prose>
      </Part>

      <Part
        title="Big Model or Long Training?"
        intro="A fixed budget of arithmetic can buy a big model trained briefly or a small one trained long. Find the best split."
        demo={<ComputeBudget />}
        minHeight={760}
      >
        <Prose>
          In 2022 Jordan Hoffmann and colleagues at DeepMind trained over four hundred models and concluded that earlier large models had been too big for their data: for a given budget, parameters and training tokens should grow in
          roughly equal proportion. Their 70-billion-parameter Chinchilla, trained on 1.4 trillion tokens, beat the 280-billion-parameter Gopher, which used the same compute. In 2024 Tamay Besiroglu and colleagues at Epoch AI refitted
          the published data and found different constants. Both fits are offered here, which shows how much such a law depends on fitting choices.
        </Prose>
        <Drawer title="Finding the best split">
          <p>
            With D = C/6N, the loss is E + A·N<sup>−α</sup> + B·(C/6N)<sup>−β</sup>. Setting its derivative in N to zero gives αA·N<sup>−α</sup> = βB·(C/6N)<sup>−β</sup>, so the best N grows as C<sup>β/(α+β)</sup> and the best D
            as C<sup>α/(α+β)</sup>. When α and β are close, both grow roughly as the square root of the compute.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Sudden or Smooth?"
        intro="Some abilities seem to appear suddenly at a certain size. Score the same models two ways and see where the suddenness comes from."
        demo={<EmergenceMirage />}
        minHeight={660}
      >
        <Prose>
          Whether large models have emergent abilities, ones absent in smaller models that appear abruptly, is one of the field’s live disputes. Measures that give credit only for a perfect answer can turn steady improvement into an
          apparent jump. But a smooth loss does not settle everything either: what matters for a user is often whether the whole answer is right, and that can genuinely change quickly with size. <Link href="/how-language-models-work/what-nobody-knows-yet" className={LINK}>What
          Nobody Knows Yet</Link> returns to the question of predicting what larger models will do.
        </Prose>
      </Part>

      <Closing
        points={[
          'Held-out loss falls smoothly, as a power law, as parameters, data and compute grow.',
          'A few small runs can predict a larger one; laboratories rely on this before big training runs.',
          'For a fixed compute budget there is a best balance of model size and training tokens; the Chinchilla work moved that balance towards more data.',
          'Fitted constants depend on fitting choices: a 2024 refit of the same data gives a different law.',
          'Sudden-looking jumps in ability can come from all-or-nothing measures; whether some are genuinely sudden is disputed.',
        ]}
      >
        <Link href="/how-language-models-work/training-from-nothing" className={LINK}>Training from Nothing</Link> for one run up close, and <Link href="/how-language-models-work/making-it-fast" className={LINK}>Making It Fast</Link> for what
        size costs once a model is in use.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
