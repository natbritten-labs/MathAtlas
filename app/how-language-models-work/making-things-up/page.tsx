import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WhyItMakesThingsUp } from '@/components/LanguageModels/MadeUp/WhyItMakesThingsUp';
import { LookItUp } from '@/components/LanguageModels/MadeUp/LookItUp';
import { GuessOrAbstain } from '@/components/LanguageModels/MadeUp/GuessOrAbstain';

export const metadata: Metadata = {
  title: 'Making Things Up | How Language Models Work | MathAtlas',
  description:
    'A small model trained on an invented village answers confidently about people it never heard of. Measure how sure it is against how often it is right, give it notes to look things up, and see how test scoring rewards guessing.',
};

export default function MakingThingsUpPage() {
  return (
    <LanguageModelsPageLayout slug="making-things-up">
      <Opening title="Making Things Up">
        Language models state falsehoods fluently: invented references, wrong dates, people who never existed. This is usually called hallucination, though some researchers prefer confabulation, since nothing is being perceived. A small
        model trained on an invented village shows where the habit comes from.
      </Opening>

      <Part
        title="Why It Makes Things Up"
        intro="Each person’s town and trade appeared a set number of times in the model’s training text; some people never appeared. Ask about all of them."
        demo={<WhyItMakesThingsUp />}
        minHeight={720}
      >
        <Prose>
          The model learned facts it saw often and never learned the rest, which is no surprise. What matters is what it does about the gap. Its training text always followed a question with an answer, never with “I don’t know”, so for
          a stranger it writes the most plausible town it can: well-formed, and wrong most of the time. The probabilities underneath can still carry an honest signal; the words do not.
        </Prose>
        <Fact kind="Definition" name="calibration">
          A model is calibrated if, among all the answers it gives with confidence about c, the share that are right is about c. Calibration is a property of the probabilities, not of the text: a calibrated model can still write a
          wrong answer in the same assured tone as a right one.
        </Fact>
      </Part>

      <Part
        title="Looking It Up"
        intro="Put a note in front of the question, as a search engine would, and the model answers about strangers. Then give it a wrong note."
        demo={<LookItUp />}
        minHeight={760}
      >
        <Prose>
          Facts in the model’s numbers were learned once, during training, and are hard to inspect or update. Facts in the text in front of it can be fresh, checked and cited. That is why so many assistants now search before answering.
          But the model reads the note the way it reads anything: as text to continue. It has no independent way to tell a true note from a false one.
        </Prose>
      </Part>

      <Part
        title="Guess or Abstain?"
        intro="Let the model say “I don’t know” below a confidence threshold, and score it two ways."
        demo={<GuessOrAbstain />}
        minHeight={700}
      >
        <Prose>
          In “Why Language Models Hallucinate” (September 2025), Adam Kalai, Ofir Nachum, Santosh Vempala and Edwin Zhang argued that for arbitrary facts, such as birthdays, a model’s error rate is bounded below by roughly the share of
          such facts that appeared only once in training, and that evaluations which give no credit for abstaining then reward guessing. It is a preprint, and other causes, such as errors in the training text and fine-tuning that rewards
          confident tone, are also studied. <ModuleLink href="/information-theory">Information Theory</ModuleLink> treats the probability measures behind calibration.
        </Prose>
      </Part>

      <Closing
        points={[
          'A model can only learn facts that appeared often enough in training; for the rest it produces plausible guesses.',
          'Training text rarely says “I don’t know”, so a model writes an answer whether or not it has one.',
          'Probabilities can be calibrated even when the words sound equally sure; confidence and correctness are different things.',
          'Putting documents in front of the question lets a model answer about things it never learned, and makes it trust those documents.',
          'Scoring that only rewards right answers favours guessing; penalising wrong answers favours abstaining when unsure.',
        ]}
      >
        <Link href="/how-language-models-work/where-the-data-comes-from" className={LINK}>Where the Data Comes From</Link> for what a model can learn, and <Link href="/how-language-models-work/choosing-a-word" className={LINK}>Choosing a Word</Link>{' '}
        for how a confident choice gets made.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
