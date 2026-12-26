import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALPHABET, Tokenizer, characterVocabulary, normalize } from '@/lib/language-models/tokenizer';
import { readWeights } from '@/lib/language-models/weights';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const b = fs.readFileSync(path.resolve(__dirname, '../../public/models/story.bin'));
const words = readWeights(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).tokenizer;
const letters = new Tokenizer(characterVocabulary());

describe('text into tokens and back', () => {
  it('returns exactly the normalised text', () => {
    const texts = ['', ' ', '\n', 'a', 'Café, naïve façade: “Ça va?”', '😀 👩‍👩‍👧 emoji 🇫🇷', '漢字かな', 'Æsop’s fables…', 'one\r\ntwo\n\n\n\nthree', '\t tabs\u00a0and   spaces ', '3,742 + 58%', 'x'.repeat(5000)];
    for (const t of texts)
      for (const tok of [words, letters]) {
        const ids = tok.encode(t);
        expect(tok.decode(ids)).toBe(normalize(t));
        for (const id of ids) expect(id).toBeLessThan(tok.size);
      }
    expect(words.encode('')).toEqual([]);
    expect(words.encode('😀漢字')).toEqual([]);
    expect(normalize('Café Æsop')).toBe('Cafe Aesop');
  });

  it('does the same for random strings from the alphabet and beyond it', () => {
    const r = makeRandom(8);
    const pool = [...ALPHABET, ...ALPHABET, 'é', 'ß', '—', '“', '’', '😀', '\t', '\u0301', '…'];
    for (let k = 0; k < 400; k++) {
      const t = Array.from({ length: Math.floor(r() * 60) }, () => pool[Math.floor(r() * pool.length)]).join('');
      const clean = normalize(t);
      expect(words.decode(words.encode(t)), JSON.stringify(t)).toBe(clean);
      expect([...clean].every((c) => ALPHABET.includes(c))).toBe(true);
    }
  });

  it('stays quick on a whole page of text', () => {
    const page = 'The fox ran into the unbelievably dark wood. '.repeat(400);
    expect(words.encode(page).length).toBeLessThan(page.length / 2);
  });
});
