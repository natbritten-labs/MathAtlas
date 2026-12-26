import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EmbeddingMap } from '@/components/LanguageModels/Meaning/EmbeddingMap';
import { VectorArithmetic } from '@/components/LanguageModels/Meaning/VectorArithmetic';
import { ContextMeaning } from '@/components/LanguageModels/Meaning/ContextMeaning';

export const metadata: Metadata = {
  title: 'Meaning as Direction | How Language Models Work | MathAtlas',
  description:
    'Explore a map of every token vector in a real language model, test word arithmetic against an honest control, and watch the same word’s vector change with the sentence around it.',
};

export default function MeaningAsDirectionPage() {
  return (
    <LanguageModelsPageLayout slug="meaning-as-direction">
      <Opening title="Meaning as Direction">
        The first thing a model does with a token number is look it up in a table and take out a list of numbers, a vector. Our model uses 160 numbers per token. Nobody chose them: they started random and were adjusted, along with everything
        else, to predict text better. What they ended up encoding is something you can explore.
      </Opening>

      <Part
        title="A Map of Every Token"
        intro="All 1,024 token vectors, flattened to two dimensions. Type a word or tap a dot to see its nearest neighbours, measured in the full space."
        demo={<EmbeddingMap />}
        minHeight={700}
      >
        <Prose>
          Similar tokens end up pointing in similar directions because they are used in similar places. If “king” and “queen” are both followed by “said” and preceded by “the”, the training pushes their vectors the same way. This is the
          distributional idea, summed up by the linguist J. R. Firth in 1957: “You shall know a word by the company it keeps.”
        </Prose>
        <Fact kind="Definition" name="cosine similarity">
          For vectors u and v, cos θ = (u · v) / (‖u‖ ‖v‖), where u · v = u<sub>1</sub>v<sub>1</sub> + … + u<sub>n</sub>v<sub>n</sub>. It is 1 when they point the same way, 0 when they are perpendicular and −1 when opposite. In 160
          dimensions, two random directions are almost always nearly perpendicular, so a similarity of 0.5 is a strong signal.
        </Fact>
      </Part>

      <Part
        title="Adding and Subtracting Meaning"
        intro="Take one word’s vector, subtract another, add a third, and look for the nearest token. The second column shows the same search from the third word alone."
        demo={<VectorArithmetic />}
        minHeight={620}
      >
        <Prose>
          In 2013 Tomáš Mikolov and colleagues at Google trained word2vec on billions of words and found that differences between vectors often carried a relationship: the vector from “man” to “woman” was close to the vector from “king” to
          “queen”. <ModuleLink href="/machine-learning/embeddings">Embeddings</ModuleLink> in Machine Learning trains such vectors from scratch. Our model was trained for a different job, predicting the next token, and has far less text, so
          its analogies are weaker; the control column keeps the test honest.
        </Prose>
      </Part>

      <Part
        title="The Same Word, Different Meanings"
        intro="A word’s vector at the bottom of the model is the same in every sentence. Watch the three copies drift apart, or together, as each layer adds context."
        demo={<ContextMeaning />}
        minHeight={720}
      >
        <Prose>
          This is the difference between a lookup table and a language model. The table gives “light” one vector whatever the sentence, whether it means a lamp’s glow or not heavy. Each layer of the transformer adds to that vector information gathered from the words before it (
          <Link href="/how-language-models-work/paying-attention" className={LINK}>Paying Attention</Link> shows how), so by the top the vector stands for “light in this sentence”.
        </Prose>
        <Drawer title="Directions, not dimensions">
          <p>
            It is tempting to hope that each of the 160 numbers means something, one for “is a person”, one for “is plural”. In trained models this is rarely so. Properties tend to be directions that mix many coordinates, and a model can
            store more properties than it has dimensions by using directions that are almost, but not quite, perpendicular, at the price of some interference between them. Researchers call this superposition; Nelson Elhage and colleagues at
            Anthropic studied it in small models in 2022.
          </p>
          <p>
            One practical consequence: the vectors can be read with the right tools, but not by staring at single numbers. <Link href="/how-language-models-work/looking-inside" className={LINK}>Looking Inside</Link> trains a simple probe
            that finds such a direction.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Each token number is turned into a learned vector; ours have 160 numbers.',
          'Tokens used in similar contexts end up with vectors pointing in similar directions.',
          'Vector differences can carry relationships, but tests need a control: the nearest neighbour of one input alone often gives the same answer.',
          'Every layer adds context to a token’s vector, so the same word ends up with different vectors in different sentences.',
          'Properties are usually directions that mix many coordinates, not single numbers.',
        ]}
      >
        <ModuleLink href="/machine-learning/embeddings">Embeddings</ModuleLink> for word2vec trained live, <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink> for dot products and angles, and{' '}
        <Link href="/how-language-models-work/the-residual-stream" className={LINK}>The Residual Stream</Link> for how the vector is built up layer by layer.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
