import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HowLanguageModelsWorkIcon } from '@/components/shared/ModuleIcons';
import { LanguageModelsRoom } from '@/components/LanguageModels/Room/LanguageModelsRoom';
import { HOW_LANGUAGE_MODELS_WORK_PAGES } from '@/lib/how-language-models-work-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('how-language-models-work'),
  description:
    'Follow your own sentence through a real transformer running in your browser: tokens, embeddings, every attention head, the residual stream and the logit lens. Train one from nothing, take apart the circuit it copies with, give it a calculator, and catch it making things up.',
  keywords: [
    'how do large language models work',
    'how does ChatGPT work',
    'transformer explained',
    'attention mechanism',
    'tokenization',
    'byte-pair encoding',
    'embeddings',
    'residual stream',
    'logit lens',
    'induction heads',
    'activation patching',
    'next token prediction',
    'temperature and top-p',
    'scaling laws',
    'fine-tuning',
    'chain of thought',
    'hallucination',
    'context window',
    'retrieval-augmented generation',
    'tool calling',
    'key-value cache',
    'quantization',
  ],
  ...moduleShareMetadata('how-language-models-work'),
};

export default function HowLanguageModelsWorkOverview() {
  return (
    <ModuleOverviewLayout
      name="How Language Models Work"
      route="/how-language-models-work"
      accentColor="blue"
      icon={<HowLanguageModelsWorkIcon size={64} />}
      pages={HOW_LANGUAGE_MODELS_WORK_PAGES}
      room={<LanguageModelsRoom />}
    >
      <p className="text-lg text-foreground/80">
        You type a question, press Enter, and words appear one after another. Each of those words was chosen from a list of probabilities that a large network of numbers worked out from everything before it. This module opens one such
        network all the way up. It is small, a transformer of 1.4 million numbers that we trained on about ninety public-domain children’s books, and it runs in your browser, so you can type your own sentences and watch every step; nothing you type leaves your device. Across{' '}
        <strong>{demoCount(getModule('how-language-models-work'))} interactive demonstrations</strong> you can follow a word through every layer as the guess forms, train a transformer from nothing, cut the wires of the circuit a model uses to copy repeated words, fine-tune a model into answering questions, push a fact out of a model’s
        memory, hand it a calculator, and catch it making things up. Large models are
        thousands of times bigger and trained very differently in their later stages, and we say where our small one stops being a fair picture of them.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for the short version and the basics of training,{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for bits, entropy and why prediction is compression,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the vectors and matrices everything is made of,{' '}
        <ModuleLink href="/optimization">Optimization</ModuleLink> for gradient descent and Adam,{' '}
        <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for learning from preferences and rewards,{' '}
        <ModuleLink href="/fast-multiplication">Fast Multiplication</ModuleLink> for the matrix products that take most of the time,{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the memory that limits serving, and{' '}
        <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink> for language models that write checked proofs.
      </p>
    </ModuleOverviewLayout>
  );
}
