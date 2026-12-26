/**
 * Text into tokens and back: byte-pair encoding (Philip Gage, 1994; adapted to words by Sennrich, Haddow and
 * Birch, 2016; run on bytes for GPT-2 by Radford and others, 2019) over a small fixed alphabet.
 *
 * The rules here are the same ones `scripts/train-language-model.py` uses to build the bundled vocabulary, and a test
 * checks that both give identical tokens. Text is first normalised to the alphabet, then cut into chunks (a word with
 * the space before it, one digit, one punctuation mark, a newline or a space), and merges are applied inside each chunk
 * only, lowest rank first.
 */

/** Every character the models know. Anything else is normalised away. */
export const ALPHABET = '\n !"\'(),-.:;?0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

const KNOWN = new Set(ALPHABET);

/**
 * Map text onto the alphabet: curly quotes become straight ones, dashes a hyphen, accents are dropped, runs of spaces
 * shrink to one, and any other character is removed. At most two newlines survive in a row.
 */
export function normalize(text: string): string {
  const swapped = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u2018\u2019\u201b\u2032`]/g, "'")
    .replace(/[\u201c\u201d\u201f\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2015\u2012]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\t\u00a0]/g, ' ')
    .replace(/[\u00e6]/g, 'ae')
    .replace(/[\u00c6]/g, 'Ae');
  let out = '';
  for (const ch of swapped) if (KNOWN.has(ch)) out += ch;
  return out.replace(/ {2,}/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n');
}

/** Cut normalised text into the pieces that merges never cross. */
export function chunks(text: string): string[] {
  return text.match(/ ?[A-Za-z]+| ?[0-9]| ?[^A-Za-z0-9 \n]|\n| /g) ?? [];
}

export interface Vocabulary {
  /** The text of each token. The first ALPHABET.length are single characters, in alphabet order. */
  tokens: string[];
  /** Merges in rank order: token ids a and b become token ALPHABET.length + rank. */
  merges: [number, number][];
}

/** The alphabet alone, with no merges. */
export function characterVocabulary(): Vocabulary {
  return { tokens: Array.from(ALPHABET), merges: [] };
}

/** Build a vocabulary's token strings from its merges. */
export function vocabularyFromMerges(merges: readonly (readonly [number, number])[]): Vocabulary {
  const tokens = Array.from(ALPHABET);
  for (const [a, b] of merges) tokens.push(tokens[a] + tokens[b]);
  return { tokens, merges: merges.map(([a, b]) => [a, b]) };
}

export class Tokenizer {
  readonly size: number;
  private readonly rank = new Map<number, number>();
  private readonly charId = new Map<string, number>();
  private readonly cache = new Map<string, number[]>();

  constructor(readonly vocab: Vocabulary) {
    this.size = vocab.tokens.length;
    vocab.merges.forEach(([a, b], r) => this.rank.set(a * 65536 + b, r));
    Array.from(ALPHABET).forEach((c, i) => this.charId.set(c, i));
  }

  /** Token ids of one chunk, merging the lowest-ranked adjacent pair until none is left. */
  encodeChunk(chunk: string): number[] {
    const hit = this.cache.get(chunk);
    if (hit) return hit;
    let ids = Array.from(chunk, (c) => this.charId.get(c) ?? 0);
    const steps = this.encodeSteps(ids);
    ids = steps.length ? steps[steps.length - 1].ids : ids;
    if (this.cache.size < 50_000) this.cache.set(chunk, ids);
    return ids;
  }

  /** Each merge applied to a sequence of ids, in order: which rank, and the ids after it. */
  encodeSteps(start: readonly number[]): { rank: number; ids: number[] }[] {
    let ids = start.slice();
    const out: { rank: number; ids: number[] }[] = [];
    while (ids.length > 1) {
      let best = Infinity;
      for (let i = 0; i + 1 < ids.length; i++) {
        const r = this.rank.get(ids[i] * 65536 + ids[i + 1]);
        if (r !== undefined && r < best) best = r;
      }
      if (best === Infinity) break;
      const [a, b] = this.vocab.merges[best];
      const next: number[] = [];
      for (let i = 0; i < ids.length; i++) {
        if (i + 1 < ids.length && ids[i] === a && ids[i + 1] === b) {
          next.push(ALPHABET.length + best);
          i++;
        } else next.push(ids[i]);
      }
      ids = next;
      out.push({ rank: best, ids: ids.slice() });
    }
    return out;
  }

  /** Token ids of any text, after normalising it. */
  encode(text: string): number[] {
    const out: number[] = [];
    for (const c of chunks(normalize(text))) for (const id of this.encodeChunk(c)) out.push(id);
    return out;
  }

  decode(ids: readonly number[]): string {
    return ids.map((i) => this.vocab.tokens[i] ?? '').join('');
  }

  text(id: number): string {
    return this.vocab.tokens[id] ?? '';
  }

  /** The id of a token's exact text, if it is in the vocabulary. */
  find(text: string): number | undefined {
    const i = this.vocab.tokens.indexOf(text);
    return i < 0 ? undefined : i;
  }
}

/**
 * Learn merges from text: count every chunk, then repeatedly merge the most frequent adjacent pair (ties go to the
 * pair seen first in token-id order), recording each merge. Stops early when no pair occurs twice.
 */
export function learnMerges(text: string, count: number): [number, number][] {
  const charId = new Map(Array.from(ALPHABET, (c, i) => [c, i] as const));
  const freq = new Map<string, number>();
  for (const c of chunks(normalize(text))) freq.set(c, (freq.get(c) ?? 0) + 1);
  const words = [...freq].map(([w, n]) => ({ ids: Array.from(w, (c) => charId.get(c)!), n }));
  const merges: [number, number][] = [];
  for (let m = 0; m < count; m++) {
    const pairs = new Map<number, number>();
    for (const w of words) for (let i = 0; i + 1 < w.ids.length; i++) {
      const key = w.ids[i] * 65536 + w.ids[i + 1];
      pairs.set(key, (pairs.get(key) ?? 0) + w.n);
    }
    let best = -1;
    let bestN = 1;
    for (const [key, n] of pairs) if (n > bestN || (n === bestN && best >= 0 && key < best)) {
      best = key;
      bestN = n;
    }
    if (best < 0) break;
    const a = Math.floor(best / 65536);
    const b = best % 65536;
    const id = ALPHABET.length + m;
    for (const w of words) {
      if (w.ids.length < 2) continue;
      const next: number[] = [];
      for (let i = 0; i < w.ids.length; i++) {
        if (i + 1 < w.ids.length && w.ids[i] === a && w.ids[i + 1] === b) {
          next.push(id);
          i++;
        } else next.push(w.ids[i]);
      }
      w.ids = next;
    }
    merges.push([a, b]);
  }
  return merges;
}
