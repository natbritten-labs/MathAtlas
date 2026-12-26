import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { HistoryTimeline } from '@/components/LanguageModels/Open/HistoryTimeline';
import { RunningOutOfText } from '@/components/LanguageModels/Open/RunningOutOfText';
import { LeakedTest } from '@/components/LanguageModels/Open/LeakedTest';

export const metadata: Metadata = {
  title: 'What Nobody Knows Yet | How Language Models Work | MathAtlas',
  description:
    'A dated, sourced history from Markov’s letter counts to models that use tools, a projection of when public text could run out, and a test of whether passages leaked into a model’s training.',
};

export default function WhatNobodyKnowsYetPage() {
  return (
    <LanguageModelsPageLayout slug="what-nobody-knows-yet">
      <Opening title="What Nobody Knows Yet">
        The mathematics of a language model fits on a few pages, and this module has run all of it in your browser. What those pages do not settle is how far the approach will go, what the models have really learned, and how to tell.
        This lesson gathers the dated facts in one place and the open questions beside them.
      </Opening>

      <Part title="From Counting Letters to Using Tools" intro="The steps from Markov’s letter counts to 2026, each with its source. Filter by theme and read the entries." demo={<HistoryTimeline />} minHeight={620}>
        <Prose>
          The core idea is old: Markov and Shannon both treated text as something to predict. What changed is the size of the models and the data, and the training added on top of prediction. Most of the steps were published
          openly. Since about 2023 many commercial models’ sizes, data and training methods have not been, so some of what is known about the frontier comes from what companies choose to say.
        </Prose>
      </Part>

      <Part
        title="Will the Text Run Out?"
        intro="Grow the largest training set at a rate you choose and see when it meets the estimated stock of public human text."
        demo={<RunningOutOfText />}
        minHeight={600}
      >
        <Prose>
          Scaling laws say that more data helps, as in <Link href="/how-language-models-work/bigger-and-bigger" className={LINK}>Bigger and Bigger</Link>, but the stock of text people have written is finite. Whether models trained on
          text written by other models keep improving, or slowly degrade, is studied and disputed; so is how much of the data is worth training on at all.
        </Prose>
      </Part>

      <Part
        title="Did the Test Leak?"
        intro="Score things by how unsurprised a model is, half of them from its training text and half not, and try to tell them apart. Choose how often it read them."
        demo={<LeakedTest />}
        minHeight={560}
      >
        <Prose>
          Benchmarks are how progress is measured, and their questions are on the web, which is where training text comes from. If a model has seen a test, a high score may be memory rather than skill. The checks that outsiders can
          run without the training data are weak, as the demo shows even for a model whose training data we know exactly.
        </Prose>
        <Drawer title="Other open questions">
          <p>
            Whether models trained to predict text build something like a model of the world, or a vast collection of shallow patterns, is argued with evidence on both sides; probes like those in{' '}
            <Link href="/how-language-models-work/looking-inside" className={LINK}>Looking Inside</Link> are part of that evidence. Whether written-out reasoning reflects how a model reaches its answer is studied in{' '}
            <Link href="/how-language-models-work/thinking-step-by-step" className={LINK}>Thinking Step by Step</Link>. Whether models can be made reliably honest, and whether any of this involves understanding or experience, are
            questions on which researchers and philosophers disagree, and this module does not try to decide them.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Predicting text is an idea from 1913; scale, attention and training after pretraining made it powerful.',
          'Many recent models’ sizes, data and methods are undisclosed, so claims about them rest on what their makers report.',
          'One estimate puts the stock of public human text at about 300 trillion tokens, which growing training sets could reach within years.',
          'Detecting whether a test leaked into training is hard from the outside.',
          'How far scaling continues, and what models really learn, are open questions.',
        ]}
      >
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for the foundations, <ModuleLink href="/reinforcement-learning/rewards-and-preferences">Rewards and Preferences</ModuleLink> for training on human judgements, and{' '}
        <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink> for machines whose answers can be checked.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
