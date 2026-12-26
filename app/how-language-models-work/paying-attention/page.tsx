import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { OneHead } from '@/components/LanguageModels/Attention/OneHead';
import { AllHeads } from '@/components/LanguageModels/Attention/AllHeads';
import { AttentionVersusEffect } from '@/components/LanguageModels/Attention/AttentionVersusEffect';

export const metadata: Metadata = {
  title: 'Paying Attention | How Language Models Work | MathAtlas',
  description:
    'Follow one attention head’s real arithmetic on your own sentence, see the patterns of all twenty heads of a working transformer, and test whether attention weights show what the model used.',
};

export default function PayingAttentionPage() {
  return (
    <LanguageModelsPageLayout slug="paying-attention">
      <Opening title="Paying Attention">
        To guess the next word, a token must know about the words before it: who “she” is, what was carried, which way the story is going. Attention is the only step in a transformer where tokens exchange information. Every other step works on
        each token separately.
      </Opening>

      <Part
        title="One Head, Step by Step"
        intro="Pick a token and a head. The token’s query is compared with the key of every token before it; the scores become weights; the weights mix the earlier tokens’ values."
        demo={<OneHead />}
        minHeight={760}
      >
        <Fact kind="Definition" name="attention (Vaswani and others, 2017)">
          Stack the queries, keys and values of all tokens as the rows of matrices Q, K and V, each with d columns. Then Attention(Q, K, V) = softmax(QK<sup>T</sup> / √d) V, where the softmax turns each row of scores into weights that are
          positive and add to 1. In a language model a token may only look at itself and earlier tokens, so scores for later tokens are set to −∞ before the softmax.
        </Fact>
        <Prose>
          Attention was introduced for translation by Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio in 2014, to let a network look back at the relevant words of the sentence it was translating. In 2017 Ashish Vaswani and seven
          colleagues at Google showed in “Attention Is All You Need” that attention, with small feed-forward networks between, could replace the recurrent networks used until then, and the transformer was born. <ModuleLink href="/machine-learning/attention-and-transformers">Attention
          and Transformers</ModuleLink> in Machine Learning builds a head by hand that links pronouns to nouns.
        </Prose>
        <Drawer title="Why divide by √d?">
          <p>
            If the entries of a query and a key are independent with mean 0 and variance 1, their dot product is a sum of d such products and has variance d. Without the division, scores in a head of size 32 would be about √32 ≈ 5.7 times
            larger, the softmax would put nearly all weight on one token, and its gradient would almost vanish. Dividing by √d keeps the scores’ spread near 1 whatever the head size.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Twenty Heads at Once"
        intro="Our model has four layers of five heads. Each square shows one head’s pattern on your sentence. Open one to see where each token looks."
        demo={<AllHeads />}
        minHeight={900}
      >
        <Prose>
          Each head has its own query, key and value matrices, so different heads can look for different things at the same time, and their outputs are joined and passed on. Some patterns are easy to name. A previous-token head copies each
          token’s neighbour into it. Many heads put most of their weight on the first token when there is nothing useful to read, a pattern known as an attention sink. Others shift from sentence to sentence. <Link href="/how-language-models-work/looking-inside" className={LINK}>Looking
          Inside</Link> finds heads that work together as a circuit.
        </Prose>
      </Part>

      <Part
        title="Is Attention an Explanation?"
        intro="Where the model looks and what it uses are different questions. Leave out each token in turn and see how much the prediction moves, against how much attention it received."
        demo={<AttentionVersusEffect />}
        minHeight={760}
      >
        <Prose>
          Attention maps are tempting to read as explanations: the model looked at this word, so this word was the reason. The experiment shows why that is unsafe. A head can attend strongly to a token whose value carries little, and the
          values it mixes are then transformed by later layers that can amplify or ignore them. Influence has to be measured by changing the input or the model and watching the output.
        </Prose>
      </Part>

      <Closing
        points={[
          'Attention is the only step in which tokens read from each other; it is a weighted average of earlier tokens’ values.',
          'The weights come from a softmax of query–key dot products divided by the square root of the head size.',
          'A causal mask stops each token from looking at later ones, so the model can be trained on every position at once.',
          'Many heads run in parallel, each with its own pattern; some are easy to name, many are not.',
          'Attention weights show where information was read from, not how much it mattered; that needs an experiment.',
        ]}
      >
        <ModuleLink href="/machine-learning/attention-and-transformers">Attention and Transformers</ModuleLink> for a head built by hand, <Link href="/how-language-models-work/where-am-i" className={LINK}>Where Am I?</Link> for how word
        order gets in, and <Link href="/how-language-models-work/looking-inside" className={LINK}>Looking Inside</Link> for measuring what heads do.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
