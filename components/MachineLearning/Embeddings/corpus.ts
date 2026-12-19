import { buildVocab, encodeTokens, ppmiEmbeddings, tokenizeWords, toyCorpus, type Vocab } from '@/lib/machine-learning/embeddings';

/** The constructed corpus shared by the embedding demos, built once on first use. */
let cached: { text: string; vocab: Vocab; ids: number[]; ppmi: number[][] } | null = null;

export function corpus() {
  if (!cached) {
    const text = toyCorpus(3000, 1);
    const tokens = tokenizeWords(text);
    const vocab = buildVocab(tokens);
    const ids = encodeTokens(tokens, vocab);
    cached = { text, vocab, ids, ppmi: ppmiEmbeddings(ids, vocab.words.length, 2, 12) };
  }
  return cached;
}

/** The content words the demos plot, grouped. */
export const GROUPS: { name: string; words: string[]; colour: string }[] = [
  { name: 'people', words: ['king', 'queen', 'prince', 'princess', 'man', 'woman', 'boy', 'girl'], colour: '#38bdf8' },
  { name: 'animals', words: ['cat', 'dog', 'horse', 'cow'], colour: '#fb923c' },
  { name: 'foods', words: ['bread', 'apples', 'cheese', 'fish'], colour: '#fbbf24' },
  { name: 'places', words: ['palace', 'village', 'garden', 'school', 'farm', 'barn', 'market'], colour: '#a78bfa' },
];
