import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { OrderMatters } from '@/components/LanguageModels/Positions/OrderMatters';
import { PositionVectors } from '@/components/LanguageModels/Positions/PositionVectors';
import { RotaryPositions } from '@/components/LanguageModels/Positions/RotaryPositions';

export const metadata: Metadata = {
  title: 'Where Am I? | How Language Models Work | MathAtlas',
  description:
    'Attention ignores word order, so a transformer has to be told where each token is. Shuffle a sentence, take the position vectors away, look at the 128 vectors a real model learned, and turn queries and keys with rotary positions.',
};

export default function WhereAmIPage() {
  return (
    <LanguageModelsPageLayout slug="where-am-i">
      <Opening title="Where Am I?">
        “The dog bit the man” and “the man bit the dog” use the same words. Attention, on its own, cannot tell them apart: it mixes earlier tokens by weights that depend only on what the tokens are, so shuffling them shuffles nothing it
        computes. A transformer has to be told where each token sits.
      </Opening>

      <Part
        title="Take the Order Away"
        intro="Score a passage four ways: as written, with its words shuffled, and each of those with the model’s position vectors removed."
        demo={<OrderMatters />}
        minHeight={620}
      >
        <Prose>
          The model in these demos adds a position vector to each token’s vector before the first layer: one vector for position 0, another for position 1, and so on up to 127. Take them away and the model loses most of its sense of
          order. It does not lose all of it. Each token may only look at earlier ones, so a token that sees three tokens before it knows it is at least fourth, and a model trained without any position vectors can learn to count that way.
        </Prose>
        <Fact kind="Fact" name="attention without positions ignores order">
          Without positions, permuting the tokens before a given token permutes the rows of its keys and values the same way. The softmax weights are permuted along with them, so the weighted sum, and everything after it, is unchanged.
          Only which tokens come before, not their order, can matter.
        </Fact>
      </Part>

      <Part
        title="What the Model Learned About Places"
        intro="The 128 position vectors of our model, compared pair by pair and flattened onto a page."
        demo={<PositionVectors />}
        minHeight={760}
      >
        <Prose>
          The original transformer of 2017 used fixed position vectors made of sine and cosine waves of many wavelengths. GPT-2 instead learned one vector per position, as our model does, and training discovered nearness on its own:
          neighbouring positions end up alike. The cost is a hard limit. A model with 128 learned position vectors has nothing to add at position 128, so it cannot read a longer text at all.
        </Prose>
      </Part>

      <Part
        title="Positions by Rotation"
        intro="Rotary positions turn each query and key by an angle that grows with its position. Move the two positions, then slide both together."
        demo={<RotaryPositions />}
        minHeight={720}
      >
        <Fact kind="Definition" name="rotary position embedding (Su and others, 2021)">
          Split a query or key of even length d into pairs. At position m, turn pair i through the angle m·θ<sub>i</sub>, where θ<sub>i</sub> = b<sup>−2i/d</sup> for a base b, usually 10,000. Because turning by α and then measuring
          against something turned by β depends only on α − β, the score of a query at position m with a key at position n depends on the positions only through m − n.
        </Fact>
        <Prose>
          Jianlin Su and colleagues introduced rotary positions in 2021, and Llama, Mistral, Qwen, DeepSeek and many other open models use them. They put position into the attention score itself, as a relative distance, rather than into
          the token’s vector. Because nothing is tied to an absolute place, the context can be stretched after training by slowing the rotations, a trick behind several of the long-context methods of 2023 and 2024.
        </Prose>
        <Drawer title="Why different speeds?">
          <p>
            A single rotation speed would repeat: after one full turn, a key far away would look exactly like one nearby. With speeds spread geometrically from one radian per position down to one ten-thousandth, the fast pairs tell
            nearby positions apart and the slow ones keep track of distance over thousands of tokens, much as the hands of a clock together tell the time over a whole day.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Attention by itself ignores the order of the tokens before each position; something must add it.',
          'Our model adds a learned vector for each of its 128 positions, and training makes neighbouring positions alike.',
          'Learned positions give a hard limit on length: there is no vector for a position never trained.',
          'Rotary positions turn queries and keys by angles proportional to position, so scores depend only on distance.',
          'The causal mask leaks some position information on its own, which is why removing position vectors hurts less than one might expect.',
        ]}
      >
        <Link href="/how-language-models-work/paying-attention" className={LINK}>Paying Attention</Link> for how scores become weights, and <Link href="/how-language-models-work/the-residual-stream" className={LINK}>The Residual
        Stream</Link> for what happens to the sum of token and position vectors.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
