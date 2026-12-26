import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { InsideOneWord } from '@/components/LanguageModels/Stream/InsideOneWord';
import { LogitAttribution } from '@/components/LanguageModels/Stream/LogitAttribution';
import { NeuronExplorer } from '@/components/LanguageModels/Stream/NeuronExplorer';

export const metadata: Metadata = {
  title: 'The Residual Stream | How Language Models Work | MathAtlas',
  description:
    'Watch a real transformer’s guess form layer by layer inside one token, split its final score exactly into the shares of every head and MLP, and find what single neurons respond to.',
};

export default function ResidualStreamPage() {
  return (
    <LanguageModelsPageLayout slug="the-residual-stream">
      <Opening title="The Residual Stream">
        Each token carries one vector through the whole model, 160 numbers in ours. No layer replaces it. Every attention head and every MLP reads the vector, computes something, and adds its result back in. The vector is a shared
        notebook, and at the end the model reads its guess off the last page.
      </Opening>

      <Part
        title="Inside One Word"
        intro="Type your own words and follow one of them up through the layers: where its heads look, what the model would guess if it stopped there, and which head the final guess cannot do without."
        demo={<InsideOneWord />}
        minHeight={820}
      >
        <Fact kind="Definition" name="a transformer block (pre-norm form)">
          With x the stream of one token, each block does x ← x + Attention(LN(x)), then x ← x + MLP(LN(x)), where LN is layer normalisation: subtract the vector’s mean, divide by its spread, and scale each coordinate by a learned
          factor. The MLP is W<sub>2</sub> GELU(W<sub>1</sub> y), with W<sub>1</sub> widening 160 numbers to 640 and W<sub>2</sub> narrowing them back. After the last block, LN and a matrix turn the stream into one score per token in the
          vocabulary.
        </Fact>
        <Prose>
          Kaiming He and colleagues introduced the add-it-back connection in 2015 for image networks, where it made networks of a hundred layers trainable: the gradient can flow straight down the sum without passing through every layer’s
          arithmetic. In a transformer it also means that every layer writes into the same space, so a later head can read what an earlier MLP wrote, and the final layer can read anything. A 2021 paper by Nelson Elhage and colleagues at Anthropic popularised the name
          residual stream for this view. <ModuleLink href="/machine-learning/attention-and-transformers">Attention and Transformers</ModuleLink> assembles a block piece by piece.
        </Prose>
      </Part>

      <Part
        title="Who Voted for This Word?"
        intro="Split the final score of the model’s guess into the share written by each head and each MLP, then switch a head off to test its share."
        demo={<LogitAttribution />}
        minHeight={940}
      >
        <Prose>
          Because each part adds into the stream and the last layer is linear once the final normalisation is fixed, the score of any word splits exactly into one share per part: the token and position vectors, twenty heads and four
          MLPs. This is called direct logit attribution. It answers a narrow question, how much each part wrote straight towards the word, and it misses indirect routes. A head whose output is read by a later MLP can matter a great deal
          while its direct share is small, which is why switching it off is the better test.
        </Prose>
        <Drawer title="Why fixing the normalisation makes it linear">
          <p>
            The final layer computes W<sub>U</sub> (γ ⊙ (x − mean(x)) / σ(x) + β). Subtracting the mean is linear, and so are γ ⊙ and W<sub>U</sub>. Only the division by σ(x) is not, because σ depends on x. Holding σ at the value it
            actually took makes the whole map linear in x, and x is the sum of what every part wrote, so the score is the sum of each part’s image. The constant from β is counted with the token and position vectors.
          </p>
        </Drawer>
      </Part>

      <Part
        title="One Neuron at a Time"
        intro="Each MLP has 640 neurons. Tap a token to find the neurons that fire most on it, then see where in the training text a neuron fires hardest."
        demo={<NeuronExplorer />}
        minHeight={880}
      >
        <Prose>
          Some neurons seem to have one job, firing on one word, or on one kind of punctuation in one kind of place. Many more respond to a mix of unrelated things, which researchers call polysemantic. One explanation, argued in
          Anthropic’s 2022 paper on “toy models of superposition”, is that a network represents more features than it has neurons by giving each feature a direction made of many neurons, so features overlap on any single one. <Link
          href="/how-language-models-work/looking-inside" className={LINK}>Looking Inside</Link> tests what parts of a model do by changing them.
        </Prose>
      </Part>

      <Closing
        points={[
          'Every token carries one vector through the model; each head and MLP reads it and adds its result back.',
          'Reading the stream with the final layer after each block shows a guess forming, though middle layers were not trained to be read that way.',
          'With the final normalisation’s scale fixed, the score of any word splits exactly into one share per head and MLP.',
          'A part’s direct share and its effect when switched off can differ, because later layers react to what it wrote.',
          'Single neurons sometimes have clear jobs but often respond to several unrelated things.',
        ]}
      >
        <Link href="/how-language-models-work/paying-attention" className={LINK}>Paying Attention</Link> for the heads, and <Link href="/how-language-models-work/looking-inside" className={LINK}>Looking Inside</Link> for experiments that
        find circuits.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
