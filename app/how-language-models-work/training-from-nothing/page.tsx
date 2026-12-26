import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TrainOne } from '@/components/LanguageModels/Training/TrainOne';
import { GradientCheck } from '@/components/LanguageModels/Training/GradientCheck';
import { LearningRateRace } from '@/components/LanguageModels/Training/LearningRateRace';

export const metadata: Metadata = {
  title: 'Training from Nothing | How Language Models Work | MathAtlas',
  description:
    'Train a small transformer from random numbers in your browser and watch it learn letters, then words. Check backpropagation against measured slopes, and race three learning rates.',
};

export default function TrainingFromNothingPage() {
  return (
    <LanguageModelsPageLayout slug="training-from-nothing">
      <Opening title="Training from Nothing">
        Every number in a language model starts random. Training is one loop repeated: show the model some text, measure how surprised it is by each next token, work out which way each number should move to make it less
        surprised, and move them all a little. Here the loop runs in your browser.
      </Opening>

      <Part
        title="Train One While You Watch"
        intro="A small transformer reading characters, trained from scratch on old stories or on text you paste. Watch the samples go from noise to letters to words."
        demo={<TrainOne />}
        minHeight={860}
      >
        <Fact kind="Definition" name="the training loss">
          For a text x<sub>1</sub>, …, x<sub>n</sub> and a model that gives probability p(x<sub>t</sub> | x<sub>1</sub>, …, x<sub>t−1</sub>) to each next token, the loss is the average of −log p(x<sub>t</sub> | x<sub>&lt;t</sub>) over
          the positions: the cross-entropy. Measured with base-2 logarithms it is in bits, the number of yes-or-no questions the model would need, on average, to pin down each next token.
        </Fact>
        <Prose>
          The stages are a lesson in themselves. First the model learns which characters are common, then which follow which, then short words, and only later anything like grammar. Each stage shows up as the loss dropping below one of
          the counting methods drawn on the chart. A real language model follows the same loop with the same loss on trillions of tokens. <ModuleLink href="/machine-learning/language-models">Language Models</ModuleLink> in Machine
          Learning builds the counting models that make the dashed lines.
        </Prose>
      </Part>

      <Part
        title="Checking the Slopes"
        intro="Backpropagation claims to know the slope of the loss for every number in the model at once. Test one number’s slope by nudging it."
        demo={<GradientCheck />}
        minHeight={700}
      >
        <Prose>
          Backpropagation applies the chain rule of calculus backwards through every step of the model, from the loss to each number, reusing the intermediate results of the forward pass. It is exact, but it is also easy to get wrong
          by hand, and a wrong gradient often still lowers the loss, just badly. Comparing with a measured slope catches such mistakes. David Rumelhart, Geoffrey Hinton and Ronald Williams made the method famous for neural networks
          in 1986; <ModuleLink href="/machine-learning/backpropagation">Backpropagation</ModuleLink> in Machine Learning works through it on a small network.
        </Prose>
        <Drawer title="Why there is a best step size">
          <p>
            By Taylor’s theorem, the centred difference (f(θ + h) − f(θ − h)) / 2h equals f′(θ) plus an error proportional to h<sup>2</sup>, so big steps give a bad answer. But each value of f is stored with a relative rounding error
            of about ε, around 10<sup>−16</sup> in 64-bit arithmetic and 10<sup>−7</sup> in 32-bit, and dividing their difference by 2h magnifies that to about ε/h. The total is smallest when h<sup>2</sup> and ε/h are about equal,
            near h ≈ ε<sup>1/3</sup>.
          </p>
        </Drawer>
      </Part>

      <Part
        title="How Big a Step?"
        intro="Three copies of the same model, from the same random start, trained at once with different learning rates."
        demo={<LearningRateRace />}
        minHeight={720}
      >
        <Prose>
          The learning rate sets how far each step moves the numbers. Too small, and training crawls; too large, and it overshoots and can blow up. The optimiser used here, Adam (Diederik Kingma and Jimmy Ba, 2014), keeps a running
          average of each number’s slope and of its size, and scales each number’s step separately, which makes a single learning rate work for numbers of very different scales. Nearly every large language model has been trained with
          Adam or a close relative. <ModuleLink href="/optimization">Optimization</ModuleLink> covers gradient descent and its relatives in general.
        </Prose>
      </Part>

      <Closing
        points={[
          'Training repeats one loop: measure the surprise at each next token, compute every number’s slope, take a small step downhill.',
          'The loss in bits is the average number of yes-or-no questions needed per token; lower is better.',
          'A small model learns letter frequencies first, then letter pairs, then words, each stage beating a simpler counting method.',
          'Backpropagation computes all the slopes at the cost of about one forward and one backward pass; measured slopes check it.',
          'The learning rate must be neither too small nor too large; the Adam optimiser adapts the step for each number.',
        ]}
      >
        <Link href="/how-language-models-work/where-the-data-comes-from" className={LINK}>Where the Data Comes From</Link> for what real models are trained on, and <Link href="/how-language-models-work/bigger-and-bigger" className={LINK}>Bigger
        and Bigger</Link> for what happens when the loop runs at scale.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
