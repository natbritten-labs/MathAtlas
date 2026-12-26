import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TokenizerView } from '@/components/LanguageModels/Tokens/TokenizerView';
import { MergeReplay } from '@/components/LanguageModels/Tokens/MergeReplay';
import { VocabularySize } from '@/components/LanguageModels/Tokens/VocabularySize';

export const metadata: Metadata = {
  title: 'Words into Tokens | How Language Models Work | MathAtlas',
  description:
    'See your own text cut into the tokens a language model reads, replay the byte-pair merges that built its vocabulary, and work out what a bigger vocabulary costs and buys.',
};

export default function WordsIntoTokensPage() {
  return (
    <LanguageModelsPageLayout slug="words-into-tokens">
      <Opening title="Words into Tokens">
        A language model cannot read letters or words. It reads numbers, one for each entry in a fixed vocabulary of text pieces called tokens. Choosing those pieces decides how long every text is, what the model can and cannot see, and how much
        each step costs.
      </Opening>

      <Part
        title="Your Text as the Model Sees It"
        intro="Type anything. Common words come out as one token, rare words as several pieces, and digits one at a time."
        demo={<TokenizerView />}
        minHeight={560}
      >
        <Prose>
          The tokens on screen are only a convenience for us: the model receives the numbers. Two tokens that look alike, such as “·Queen” with its leading space and “Queen” without, have different numbers and start out as unrelated as “Queen”
          and “cabbage”. Everything the model knows about how they relate it had to learn from text.
        </Prose>
      </Part>

      <Part
        title="Building a Vocabulary"
        intro="The model’s vocabulary was learned from its training books by merging the most frequent pair of tokens, 949 times. Replay the merges on your own text."
        demo={<MergeReplay />}
        minHeight={760}
      >
        <Fact kind="Algorithm" name="byte-pair encoding">
          Start with a vocabulary of single characters. Count every pair of neighbouring tokens in the training text, add the most frequent pair to the vocabulary as a new token, and replace it everywhere. Repeat until the vocabulary is the
          size you want. To encode new text, apply the learned merges in the order they were learned.
        </Fact>
        <Prose>
          Our version follows the common practice of first cutting text into words (with the space before each) and never merging across them, so a token is at most a word. <ModuleLink href="/machine-learning/language-models">Language
          Models</ModuleLink> in Machine Learning lets you learn merges from scratch on a sentence of your own.
        </Prose>
        <Drawer title="Why not whole words, or single letters?">
          <p>
            A vocabulary of whole words cannot spell a word it has never seen, and English alone has hundreds of thousands of them. Single characters can spell anything but make every text four or five times longer, and the model must then
            spend its layers assembling letters into words before it can do anything else. Subword tokens sit between the two: frequent words are cheap, and nothing is out of vocabulary.
          </p>
          <p>
            Tokenisers for large models work on the bytes of UTF-8 text rather than on characters, so every script and every emoji can be written. A sentence in a language that was rare in the tokeniser’s training text takes more tokens than
            the same sentence in English, which makes it slower and dearer to process.
          </p>
        </Drawer>
      </Part>

      <Part
        title="How Big a Vocabulary?"
        intro="More tokens in the vocabulary make text shorter, but every token costs more. Slide the vocabulary size and see both, computed for this model’s shape."
        demo={<VocabularySize />}
        minHeight={620}
      >
        <Prose>
          Every token in the vocabulary needs a row in the token table, and the model’s last step compares its result with every row to score every possible next token. Our model spends about an eighth of its arithmetic on that last step;
          large models, whose middle layers are far bigger, can afford vocabularies of 100,000 tokens or more.
        </Prose>
        <Drawer title="What tokens hide">
          <p>
            Because a token is one number, the model is never shown which letters are inside it. It can learn spellings only from text that happens to spell words out, which is why questions such as how many r’s are in “strawberry” have
            tripped up large models. Numbers cut into tokens in irregular ways make arithmetic harder for the same reason, and many tokenisers now split numbers into single digits or fixed groups of three.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A model reads a list of token numbers from a fixed vocabulary, not letters or words.',
          'Byte-pair encoding builds the vocabulary by repeatedly merging the most frequent neighbouring pair.',
          'Frequent words become one token; rare words are spelled from pieces, so no text is out of vocabulary.',
          'A bigger vocabulary shortens text but enlarges the token table and the final layer; the best size depends on the rest of the model.',
          'The model never sees the letters inside a token, which makes spelling and digit arithmetic harder than they look.',
        ]}
      >
        <ModuleLink href="/machine-learning/language-models">Language Models</ModuleLink> for byte-pair encoding from scratch, <ModuleLink href="/information-theory/source-coding">Source Coding</ModuleLink> for compression, and{' '}
        <Link href="/how-language-models-work/meaning-as-direction" className={LINK}>Meaning as Direction</Link> for what each token number turns into.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
