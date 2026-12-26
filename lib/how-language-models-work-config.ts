/**
 * How Language Models Work Module Configuration
 *
 * What happens between pressing Enter and seeing the next word, shown on one small transformer trained for this
 * module and run in the browser: tokens, vectors, attention, positions, the residual stream, training, data, scale,
 * choosing words, interpretability, fine-tuning, reasoning, made-up answers, tools and the cost of serving.
 */
import type { LessonInfo } from './lesson-navigation';

export const HOW_LANGUAGE_MODELS_WORK_PAGES: LessonInfo[] = [
  {
    slug: 'guess-the-next-word',
    title: 'Guess the Next Word',
    shortTitle: 'Next Word',
    description: 'Drive a real language model one token at a time, race it at guessing the next word of a story it never read, and compare it with counting models from Markov and Shannon',
    demoCount: 3,
  },
  {
    slug: 'words-into-tokens',
    title: 'Words into Tokens',
    shortTitle: 'Tokens',
    description: 'See your own text cut into the tokens a model reads, replay the merges that built its vocabulary, and find what a bigger vocabulary costs and buys',
    demoCount: 3,
  },
  {
    slug: 'meaning-as-direction',
    title: 'Meaning as Direction',
    shortTitle: 'Meaning',
    description: 'Explore the map of every token’s vector, add and subtract meanings, and watch the same word’s vector change with the sentence around it',
    demoCount: 3,
  },
  {
    slug: 'paying-attention',
    title: 'Paying Attention',
    shortTitle: 'Attention',
    description: 'Follow one attention head’s arithmetic on your own sentence, see what all twenty heads look at, and test whether attention weights explain anything',
    demoCount: 3,
  },
  {
    slug: 'where-am-i',
    title: 'Where Am I?',
    shortTitle: 'Positions',
    description: 'Take the positions away and watch the model fail, map the position vectors it learned, and turn vectors with rotary positions so only distance matters',
    demoCount: 3,
  },
  {
    slug: 'the-residual-stream',
    title: 'The Residual Stream',
    shortTitle: 'Residual Stream',
    description: 'Follow one word through the whole model as its guess forms layer by layer, split the final score into every part’s share, and find neurons that fire for something',
    demoCount: 3,
  },
  {
    slug: 'training-from-nothing',
    title: 'Training from Nothing',
    shortTitle: 'Training',
    description: 'Train a transformer in your browser on text you choose, check its gradients by hand, and race learning rates until one breaks',
    demoCount: 3,
  },
  {
    slug: 'where-the-data-comes-from',
    title: 'Where the Data Comes From',
    shortTitle: 'Data',
    description: 'Browse the books our model learned from, test whether it memorised them, and use a model to filter text the way training sets are cleaned',
    demoCount: 3,
  },
  {
    slug: 'bigger-and-bigger',
    title: 'Bigger and Bigger',
    shortTitle: 'Scale',
    description: 'Fit a scaling law to six models we trained and test its prediction, spend a compute budget on size or data, and see how a smooth curve can look like a sudden skill',
    demoCount: 3,
  },
  {
    slug: 'choosing-a-word',
    title: 'Choosing a Word',
    shortTitle: 'Choosing',
    description: 'Grow a tree of alternative continuations by hand, measure what temperature and top-p trade, and watch greedy decoding fall into a loop',
    demoCount: 3,
  },
  {
    slug: 'looking-inside',
    title: 'Looking Inside',
    shortTitle: 'Looking Inside',
    description: 'Take apart the circuit a model uses to copy, head by head and wire by wire, trace where a word’s influence flows with activation patching, and read a property off the residual stream with a probe',
    demoCount: 3,
  },
  {
    slug: 'from-autocomplete-to-assistant',
    title: 'From Autocomplete to Assistant',
    shortTitle: 'Assistant',
    description: 'Fine-tune a model live to answer questions and see what changed and what did not, turn a conversation into tokens, and tilt a model towards what a judge prefers',
    demoCount: 3,
  },
  {
    slug: 'thinking-step-by-step',
    title: 'Thinking Step by Step',
    shortTitle: 'Step by Step',
    description: 'Race a model that writes its working against one that answers at once, vote and verify over many tries, and break a step to see whether the answer follows it',
    demoCount: 3,
  },
  {
    slug: 'making-things-up',
    title: 'Making Things Up',
    shortTitle: 'Making Things Up',
    description: 'Ask a model about people it never heard of and measure how sure it sounds, give it a note to look up, and see why facts seen once are guessed wrong',
    demoCount: 3,
  },
  {
    slug: 'tools-and-memory',
    title: 'Tools and Memory',
    shortTitle: 'Tools',
    description: 'Push a note out of a model’s window and watch it forget, search a library to answer about strangers, and connect a calculator to a model that is poor at sums, then break it',
    demoCount: 3,
  },
  {
    slug: 'making-it-fast',
    title: 'Making It Fast',
    shortTitle: 'Making It Fast',
    description: 'Work out the memory and arithmetic of published models from their configurations, time the key–value cache on our model, and squeeze its weights into fewer bits',
    demoCount: 3,
  },
  {
    slug: 'what-nobody-knows-yet',
    title: 'What Nobody Knows Yet',
    shortTitle: 'Open Questions',
    description: 'Follow the history from Markov to models that use tools, with dates and sources, project when public text could run out, and test whether passages leaked into a model’s training',
    demoCount: 3,
  },
];
