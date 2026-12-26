import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ChatTemplate } from '@/components/LanguageModels/Assistant/ChatTemplate';
import { FineTuneLive } from '@/components/LanguageModels/Assistant/FineTuneLive';
import { BestOfN } from '@/components/LanguageModels/Assistant/BestOfN';

export const metadata: Metadata = {
  title: 'From Autocomplete to Assistant | How Language Models Work | MathAtlas',
  description:
    'A model trained only to continue text becomes an assistant through more training. See a chat as the model sees it, fine-tune a real small model into answering in your browser, and steer it with a reward by keeping the best of n.',
};

export default function FromAutocompleteToAssistantPage() {
  return (
    <LanguageModelsPageLayout slug="from-autocomplete-to-assistant">
      <Opening title="From Autocomplete to Assistant">
        A model trained on books and web pages learns to continue documents. Ask it a question and it may answer, or write three more questions, or a forum thread. Turning that into an assistant that answers, follows instructions and
        declines some requests takes further training, and next-token prediction alone is no longer the full story.
      </Opening>

      <Part
        title="A Chat Is a Document"
        intro="Write a short conversation and see it as the model receives it: one stream of tokens, with only the assistant’s turns counted in training."
        demo={<ChatTemplate />}
        minHeight={700}
      >
        <Prose>
          Training an assistant usually goes in stages. Pre-training on huge amounts of text gives the model its knowledge and fluency. Supervised fine-tuning then trains it on example conversations written or checked by people, so it
          learns the role of the assistant. A further stage uses feedback, from people or from other models, to prefer some answers over others. Each later stage uses far less data than pre-training but changes the model’s behaviour a
          great deal.
        </Prose>
      </Part>

      <Part
        title="Fine-Tune One Yourself"
        intro="The story model has never seen a conversation. Train it on 24 short ones, right here, and watch its replies to four new requests change."
        demo={<FineTuneLive />}
        minHeight={760}
      >
        <Fact kind="Definition" name="supervised fine-tuning with a loss mask">
          Start from the pre-trained numbers and continue training on example conversations, with the same next-token loss but counted only at positions where the next token belongs to the assistant: the loss is the average of −log
          p(x<sub>t</sub> | x<sub>&lt;t</sub>) over assistant positions t. The model still reads the user’s words as context but is not trained to produce them.
        </Fact>
        <Prose>
          A few dozen examples are enough to change the format of the replies, and with so few the model also starts to copy them. Real instruction tuning uses tens of thousands to millions of examples, covering many kinds of request,
          so that the model learns the role rather than the examples.
        </Prose>
      </Part>

      <Part
        title="Steering with a Reward"
        intro="Write many continuations and keep the one a reward function likes best. Raise n and watch the reward climb, and the text start to game it."
        demo={<BestOfN />}
        minHeight={680}
      >
        <Prose>
          Reinforcement learning from human feedback trains a reward model on people’s choices between pairs of answers, then adjusts the language model to score well, with a penalty for drifting too far from where it started.
          Variations replace people with a written list of principles judged by a model (Anthropic’s constitutional AI, 2022) or skip the separate reward model altogether (direct preference optimisation, Rafael Rafailov and colleagues,
          2023). All of them push a model towards what a measure rewards, so a flawed measure gets exploited. <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> covers policy-gradient methods in general.
        </Prose>
        <Drawer title="Where log n − (n − 1)/n comes from">
          <p>
            If the base model’s answers are ranked by reward and u is the share of answers ranked below a given one, best-of-n keeps an answer with u below a value v with probability v<sup>n</sup>, so its density, relative to the base model, at u is n·u
            <sup>n−1</sup>. The KL divergence is the integral of n·u<sup>n−1</sup> log(n·u<sup>n−1</sup>) over u from 0 to 1, which equals log n − (n − 1)/n. With ties or a finite number of possible answers it can only be smaller.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A pre-trained model continues documents; an assistant is a role it learns in later training.',
          'Supervised fine-tuning trains on example conversations, counting the loss only on the assistant’s words.',
          'A few examples change the form of the replies; few examples also invite copying.',
          'Reward-based training, from human feedback or written principles, pushes the model towards what a measure prefers.',
          'Pushing hard on an imperfect reward gets it gamed, which is why training penalises drifting far from the original model.',
        ]}
      >
        <Link href="/how-language-models-work/guess-the-next-word" className={LINK}>Guess the Next Word</Link> for the pre-trained starting point, and <Link href="/how-language-models-work/thinking-step-by-step" className={LINK}>Thinking Step by
        Step</Link> for rewards that check answers.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
