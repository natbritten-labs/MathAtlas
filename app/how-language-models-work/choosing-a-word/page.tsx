import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { GenerationTree } from '@/components/LanguageModels/Choosing/GenerationTree';
import { TemperatureLab } from '@/components/LanguageModels/Choosing/TemperatureLab';
import { RepetitionTrap } from '@/components/LanguageModels/Choosing/RepetitionTrap';

export const metadata: Metadata = {
  title: 'Choosing a Word | How Language Models Work | MathAtlas',
  description:
    'A language model gives probabilities, not words. Explore the tree of possible continuations, turn the temperature and top-p dials, and watch always taking the likeliest word trap a model in a loop.',
};

export default function ChoosingAWordPage() {
  return (
    <LanguageModelsPageLayout slug="choosing-a-word">
      <Opening title="Choosing a Word">
        A language model never writes a word. It gives a probability to every token in its vocabulary, and something else has to choose one, append it, and ask again. How that choice is made changes the text as much as the model
        does.
      </Opening>

      <Part
        title="The Tree of Continuations"
        intro="Every choice opens new choices. See three levels of the tree of possible continuations, and press any branch to take it."
        demo={<GenerationTree />}
        minHeight={820}
      >
        <Fact kind="Definition" name="autoregressive generation">
          Given text x<sub>1</sub>, …, x<sub>t</sub>, compute p(· | x<sub>1</sub>, …, x<sub>t</sub>), choose a token x<sub>t+1</sub> from it, and repeat with the longer text. The probability of a whole continuation is the product of the
          probabilities of its tokens, so the model defines a probability for every possible text, but finding the likeliest long text exactly is out of reach.
        </Fact>
        <Prose>
          Greedy decoding takes the top token every time. Beam search keeps the few likeliest partial paths at each step and was long standard in machine translation. For open-ended writing neither is used much now, because the likeliest
          text is not the most natural: people do not always say the most predictable thing.
        </Prose>
      </Part>

      <Part
        title="Temperature and Top-p"
        intro="Two dials that every chat product sets for you. Turn them and watch the probabilities and the samples change."
        demo={<TemperatureLab />}
        minHeight={820}
      >
        <Prose>
          Temperature borrows its name from physics, where the Boltzmann distribution makes a state of energy E have probability proportional to e<sup>−E/kT</sup>: at low temperature the lowest-energy state dominates, at high
          temperature all states become nearly equally likely. Here the model’s scores play the part of negative energies. Top-k and top-p sampling instead cut off the tail of unlikely tokens, where a small model’s probabilities are
          least trustworthy.
        </Prose>
      </Part>

      <Part
        title="The Repetition Trap"
        intro="Let the model write 120 tokens by different rules, and see how often it repeats itself."
        demo={<RepetitionTrap />}
        minHeight={640}
      >
        <Prose>
          Once a phrase has appeared, the model has learned that text often repeats itself, so the phrase becomes more likely again, and a greedy decoder follows it round and round. Large modern models loop far less than small ones,
          but the effect never quite disappears. Sampling breaks the loop at the cost of occasionally choosing a poor token, which is why the dials sit in a middle ground.
        </Prose>
      </Part>

      <Closing
        points={[
          'The model outputs probabilities; a decoding rule turns them into text, one token at a time.',
          'A continuation’s probability is the product of its tokens’ probabilities; the likeliest first token need not start the likeliest path.',
          'Temperature sharpens or flattens the distribution; top-k and top-p cut off its unlikely tail.',
          'Always taking the top token tends to produce dull, repetitive text and can trap a model in a loop.',
          'The same model can give different answers to the same question because its output is sampled.',
        ]}
      >
        <Link href="/how-language-models-work/guess-the-next-word" className={LINK}>Guess the Next Word</Link> for where the probabilities come from, and <Link href="/how-language-models-work/making-things-up" className={LINK}>Making Things
        Up</Link> for what happens when a confident choice is wrong.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
