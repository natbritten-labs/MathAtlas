import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WorkingVsDirect } from '@/components/LanguageModels/Steps/WorkingVsDirect';
import { VoteAndVerify } from '@/components/LanguageModels/Steps/VoteAndVerify';
import { CorruptStep } from '@/components/LanguageModels/Steps/CorruptStep';

export const metadata: Metadata = {
  title: 'Thinking Step by Step | How Language Models Work | MathAtlas',
  description:
    'Two identical small models learn to add, one answering at once and one writing its working. Compare them, combine many attempts by voting or checking, and change a step to test whether the working is really used.',
};

export default function ThinkingStepByStepPage() {
  return (
    <LanguageModelsPageLayout slug="thinking-step-by-step">
      <Opening title="Thinking Step by Step">
        A transformer does a fixed amount of computation for each token it writes: one pass through its layers. A problem that needs more steps than that cannot be solved in a single token. But a model can write intermediate results,
        and every token it writes gets another full pass. Writing the working is a way of buying computation.
      </Opening>

      <Part
        title="Working It Out"
        intro="Two small models with the same shape and training budget. One learned to answer additions at once, the other to write running totals first."
        demo={<WorkingVsDirect />}
        minHeight={700}
      >
        <Prose>
          In 2022 Jason Wei and colleagues at Google showed that giving large models a few worked examples, which they called chain-of-thought prompting, sharply improved their arithmetic and word problems, and Takeshi Kojima and
          colleagues found that simply adding “Let’s think step by step” to a question had a similar effect. Our toy models show the same mechanism in its plainest form. The direct model must do every carry for every number in one pass
          of three layers; the working model only ever adds two numbers at a time, and reads the previous total from its own writing.
        </Prose>
        <Drawer title="Why a fixed depth limits what one token can compute">
          <p>
            Each layer can only combine information that earlier layers have already put in place, so a network of L layers can only chain about L dependent steps of reasoning within one token. Theoretical work since 2023 has made this
            precise for transformers: with a fixed number of layers, and without writing intermediate tokens, they cannot solve some problems that need long sequential computation, while with enough intermediate tokens they can.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Many Attempts"
        intro="Sample sixteen attempts at each sum from the step-by-step model, then combine them: vote, or check each attempt’s working."
        demo={<VoteAndVerify />}
        minHeight={720}
      >
        <Prose>
          Since 2024 the leading laboratories have trained “reasoning models”, starting with OpenAI’s o1 in September 2024 and including DeepSeek’s R1 in January 2025, that write long chains of working before answering, with
          reinforcement learning rewarding chains that reach correct, checkable answers. More attempts, longer working and better checkers all trade computation at answer time for accuracy. <ModuleLink href="/reinforcement-learning">Reinforcement
          Learning</ModuleLink> covers the training method.
        </Prose>
      </Part>

      <Part
        title="Is the Working Used?"
        intro="Change one running total, let the model carry on, and see whether its final answer follows the change."
        demo={<CorruptStep />}
        minHeight={620}
      >
        <Prose>
          A chain of working looks like an explanation of how a model reached its answer, but it need not be one. If the answer stays the same when a step is changed, the step was not what produced it. Testing faithfulness this way, by
          editing the reasoning and watching the answer, is one of the few tools for checking whether a model’s stated reasons are its real ones.
        </Prose>
      </Part>

      <Closing
        points={[
          'A transformer does one pass of fixed depth per token, which limits how many dependent steps fit in a single token.',
          'Writing intermediate results gives the model more passes, and can turn an impossible task into an easy one.',
          'Several sampled attempts can be combined by majority vote or by checking each attempt; checking can find a rare right answer.',
          'Reasoning models are trained to write long working and rewarded for checkable correct answers.',
          'Written working is not necessarily a faithful account of how the answer was reached; editing it is one way to test.',
        ]}
      >
        <Link href="/how-language-models-work/from-autocomplete-to-assistant" className={LINK}>From Autocomplete to Assistant</Link> for how models are taught to follow instructions, and <Link href="/how-language-models-work/making-things-up" className={LINK}>Making
        Things Up</Link> for answers that sound sure and are wrong.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
