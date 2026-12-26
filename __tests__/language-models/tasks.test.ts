import { describe, expect, it } from 'vitest';
import { makeQuestion, majority, parseReply, questionText, runningTotals, workingChecks } from '@/lib/language-models/sums';
import { calibrationError, note, question, readAnswer } from '@/lib/language-models/facts';
import { alphabeticShare, exactDuplicates, repeatedTrigramShare, sentenceLineShare } from '@/lib/language-models/filters';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('the adding task', () => {
  it('writes questions and working in the trained format', () => {
    const q = { terms: [12, 45, 7], answer: 64 };
    expect(questionText(q)).toBe('Q 12 45 7\n');
    // The working line starts from the second running total, as in the training script.
    expect(runningTotals(q.terms)).toEqual([57, 64]);
    const r = makeQuestion(makeRandom(2), 5);
    expect(r.terms).toHaveLength(5);
    expect(r.answer).toBe(r.terms.reduce((a, b) => a + b, 0));
  });

  it('reads replies and checks the working', () => {
    const q = { terms: [12, 45, 7], answer: 64 };
    expect(parseReply('W 57 64\nA 64\n')).toEqual({ working: [57, 64], answer: 64 });
    expect(parseReply('A 63\n')).toEqual({ working: null, answer: 63 });
    expect(workingChecks(q, parseReply('W 57 64\nA 64\n'))).toBe(true);
    expect(workingChecks(q, parseReply('W 57 65\nA 65\n'))).toBe(false);
    expect(workingChecks(q, parseReply('W 57 64\nA 65\n'))).toBe(false);
    expect(majority([3, null, 5, 5, 3, 5])).toBe(5);
    expect(majority([3, 5])).toBe(3);
    expect(majority([null])).toBeNull();
  });
});

describe('the made-up facts', () => {
  it('asks and notes in the trained format, and reads an answer up to the full stop', () => {
    expect(question('Ada Ashby', 'town')).toBe('Q: Where does Ada Ashby live?\nA:');
    expect(note('Ada Ashby', 'trade', 'baker')).toBe('Note: Ada Ashby is a baker.\n');
    const a = readAnswer(' Hollowmere.\nQ', Array(13).fill(0.9));
    expect(a.answer).toBe('Hollowmere');
    expect(a.confidence).toBeCloseTo(0.9 ** 12, 10);
  });

  it('measures calibration as the weighted gap between confidence and accuracy', () => {
    const points = [...Array(10).fill({ confidence: 0.75, right: true }), { confidence: 0.75, right: false }];
    // 10 right of 11 at 0.75 confidence: gap |0.75 − 10/11|.
    expect(calibrationError(points)).toBeCloseTo(Math.abs(0.75 - 10 / 11), 10);
    expect(calibrationError([{ confidence: 0.95, right: true }, { confidence: 0.05, right: false }])).toBeCloseTo(0.05, 10);
  });
});

describe('web-text filters', () => {
  it('scores prose, spam and duplicates as intended', () => {
    expect(sentenceLineShare('One line.\nAnother line\nThird!')).toBeCloseTo(2 / 3, 10);
    expect(alphabeticShare('a 12 b 34')).toBe(0.5);
    // Only the repeat counts, not its first appearance.
    expect(repeatedTrigramShare('buy cheap pills buy cheap pills')).toBe(0.5);
    expect(repeatedTrigramShare('the cat sat on the mat')).toBe(0);
    expect([...exactDuplicates(['A  page', 'other', 'a page'])]).toEqual([2]);
  });
});
