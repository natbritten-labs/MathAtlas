import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose, Sources } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NextWordMachine } from '@/components/LanguageModels/NextWord/NextWordMachine';
import { YouVersusModel } from '@/components/LanguageModels/NextWord/YouVersusModel';
import { CountingVersusLearning } from '@/components/LanguageModels/NextWord/CountingVersusLearning';

export const metadata: Metadata = {
  title: 'Guess the Next Word | How Language Models Work | MathAtlas',
  description:
    'Drive a real language model in your browser one token at a time, race it at guessing the next word of a story it never read, and compare it with the counting models of Markov and Shannon.',
};

export default function GuessTheNextWordPage() {
  return (
    <LanguageModelsPageLayout slug="guess-the-next-word">
      <Opening title="Guess the Next Word">
        Every chat assistant, autocomplete and code completer built on a language model does the same thing over and over: look at the text so far, give a probability to every possible next piece of text, pick one, add it, and go again.
        Below is a real model doing exactly that, running on this page. Type anything and press the guesses to write with it.
      </Opening>

      <Part
        title="The Next-Word Machine"
        intro="Change the prompt, then press tokens to add them, or let the model draw one at random from its own probabilities. Watch how one added word reshapes every probability for the next."
        demo={<NextWordMachine />}
        minHeight={760}
      >
        <Prose>
          The model never writes a sentence. It only ever answers one question: given these tokens, how likely is each possible next one? A token is a common word or a piece of one (<Link href="/how-language-models-work/words-into-tokens" className={LINK}>Words
          into Tokens</Link> shows how they are chosen). Writing a paragraph is that question asked again and again, each answer fed back in as part of the next question.
        </Prose>
        <Fact kind="Definition" name="language model">
          A language model gives, for every sequence of tokens x<sub>1</sub>, …, x<sub>t</sub>, a probability distribution P(x<sub>t+1</sub> | x<sub>1</sub>, …, x<sub>t</sub>) over the next token. By the chain rule of probability, the
          probability of a whole text is the product P(x<sub>1</sub>) · P(x<sub>2</sub> | x<sub>1</sub>) · … · P(x<sub>n</sub> | x<sub>1</sub>, …, x<sub>n−1</sub>), so a model that predicts each next token well is the same thing as a model
          that gives high probability to real text.
        </Fact>
      </Part>

      <Part
        title="You Against the Model"
        intro="A passage from a book the model never saw, revealed one word at a time. Guess each word before it appears, and see what the model expected."
        demo={<YouVersusModel />}
        minHeight={720}
      >
        <Prose>
          In 1951 Claude Shannon ran this game with people. He revealed English text one letter at a time, asked his subject to guess the next letter, and counted the guesses. Good guessers needed few, and from the counts he estimated that
          printed English carries only about one bit of information per letter, far less than the 4.7 bits that 26 equally likely letters would need. Text is predictable, and anything that predicts it well can compress it: this is why a
          model’s score is counted in bits (see <ModuleLink href="/information-theory/source-coding">Source Coding</ModuleLink>).
        </Prose>
        <Drawer title="How a model is scored">
          <p>
            If the model gave the word that really came next a probability p, its surprise is −log<sub>2</sub> p bits: 1 bit when it gave 50%, 0 bits when it was certain and right, 10 bits for one chance in 1,024. The average surprise over a
            long text is the model’s <em>cross-entropy</em>, and training a language model means lowering exactly this number on its training text. It is also the length, in bits, of the text compressed with the model’s help, by arithmetic
            coding.
          </p>
          <p>
            A lower score on text the model never saw is the only honest measure of prediction: scored on its own training text, a model that had memorised every word would look perfect.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Counting Against Learning"
        intro="The oldest language models just count. Give the counting model more context and watch it improve, then get worse, while the transformer does better than any of them."
        demo={<CountingVersusLearning />}
        minHeight={700}
      >
        <Prose>
          The idea is old. In 1913 Andrey Markov counted 20,000 letters of Pushkin’s <em>Eugene Onegin</em> and showed that whether a letter is a vowel depends on the letter before it, the first chain of dependent events studied this way.
          In 1948 Shannon built English-like text by hand from counts of letter and word sequences, with each step of context making it read more like English. Counting models dominated speech recognition and translation for decades.
        </Prose>
        <Prose>
          Their weakness is that they cannot generalise. Having seen “the old king” and “the young queen”, a counting model knows nothing about “the old queen”. In 2003 Yoshua Bengio, Réjean Ducharme, Pascal Vincent and Christian Jauvin
          gave each word a learned vector and predicted the next word with a neural network, so that similar words share what is learned about them. The transformer of 2017 kept that idea and replaced a fixed window of a few words with
          attention over the whole context. <ModuleLink href="/machine-learning/language-models">Language Models</ModuleLink> in Machine Learning builds both kinds of model from scratch.
        </Prose>
        <Drawer title="Next-word prediction is not the whole story">
          <p>
            Predicting the next token is how these models are trained first (pretraining) and how text is produced, one token at a time. It does not follow that next-token prediction describes everything a trained model has learned. To
            predict the next word of a detective story well, it helps to keep track of who is where; to predict the next line of a proof, it helps to follow the argument. How much of that kind of structure large models build inside, and how
            reliably, is studied and disputed; <Link href="/how-language-models-work/looking-inside" className={LINK}>Looking Inside</Link> shows some of the tools and{' '}
            <Link href="/how-language-models-work/what-nobody-knows-yet" className={LINK}>What Nobody Knows Yet</Link> what is unsettled.
          </p>
          <p>
            Assistants are also trained further after pretraining, to follow instructions and to prefer answers people rate well (<Link href="/how-language-models-work/from-autocomplete-to-assistant" className={LINK}>From Autocomplete to
            Assistant</Link>). They still produce text the same way, token by token.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A language model gives a probability to every possible next token; text is produced by choosing one, appending it and asking again.',
          'By the chain rule, predicting each next token well is the same as giving high probability to whole texts.',
          'Models are scored in bits of surprise on text they never saw; Shannon estimated about one bit per letter for English in 1951.',
          'Counting models cannot generalise between similar contexts; learned vectors and attention can.',
          'Our model is tiny and knows only old children’s books. Large models work the same way, at a scale thousands of times larger, with extra training on top.',
        ]}
      >
        <ModuleLink href="/machine-learning/language-models">Language Models</ModuleLink> for n-gram and neural models built from scratch, <ModuleLink href="/information-theory/shannon-entropy">Shannon Entropy</ModuleLink> for bits, and{' '}
        <Link href="/how-language-models-work/choosing-a-word" className={LINK}>Choosing a Word</Link> for the ways of picking from the probabilities.
      </Closing>

      <Sources>
        The model, its training and its data are described in <Link href="/how-language-models-work/where-the-data-comes-from" className={LINK}>Where the Data Comes From</Link>. Text you type is processed on your device and never sent anywhere.
      </Sources>
    </LanguageModelsPageLayout>
  );
}
