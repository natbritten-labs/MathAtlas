import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { converse } from '@/components/LanguageModels/Tools/toolKit';
import { runJob, type Job } from '@/lib/language-models/jobs';
import { SearchIndex, trigrams } from '@/lib/language-models/retrieval';
import { FAULT, compute, readCall, readNumber, readQuestion, runTool, sumQuestion, type Call } from '@/lib/language-models/tools';
import { readWeights } from '@/lib/language-models/weights';

describe('the search engine', () => {
  const texts = ['Cora Thorne lives in Hollowmere.', 'Ned Thorne lives in Foxhollow.', 'Ada Finch lives in Copperfold.'];
  const index = new SearchIndex(texts);
  it('cuts words into three-letter pieces with their ends marked', () => {
    expect(trigrams('Ada!')).toEqual(['_ad', 'ada', 'da_']);
    expect(trigrams('')).toEqual([]);
  });
  it('puts the exact name first, survives a missing letter, and finds nothing in common with nonsense', () => {
    expect(index.search('Cora Thorne', 3)[0].index).toBe(0);
    expect(index.search('Ada Fnch', 1)[0].index).toBe(2);
    expect(index.search('zzz qqq', 3)).toEqual([]);
    expect(index.search('', 3)).toEqual([]);
    const own = index.search(texts[1], 3);
    expect(own[0].index).toBe(1);
    expect(own[0].score).toBeCloseTo(1, 10);
  });
});

describe('the calculator', () => {
  const call: Call = { tool: 'times', x: 254, y: 247 };
  it('reads and answers calls, and is out by a fixed amount when broken', () => {
    expect(readCall('CALL times 254 247')).toEqual(call);
    expect(readCall('CALL divide 254 247')).toBeNull();
    expect(readQuestion(sumQuestion(call))).toEqual(call);
    expect(readQuestion('What day comes after Monday?')).toBeNull();
    expect(compute(call)).toBe(62738);
    expect(runTool(call, 'broken')).toBe(62738 + FAULT);
    expect(readNumber('A: 445.')).toBe(445);
    expect(readNumber('A: Tuesday.')).toBeNull();
  });
});

describe('the tool model', () => {
  const b = fs.readFileSync(path.resolve(__dirname, '../../public/models/tool.bin'));
  const lm = readWeights(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const run = async <T,>(job: Job) => runJob(lm, job) as T;
  const calls: Call[] = [{ tool: 'add', x: 387, y: 58 }, { tool: 'times', x: 254, y: 247 }, { tool: 'add', x: 12, y: 34 }, { tool: 'times', x: 96, y: 7 }];
  it('calls the right tool with the right numbers and repeats whatever it is told', async () => {
    for (const calculator of ['working', 'broken'] as const) {
      const talks = await converse(run, calls.map(sumQuestion), calculator);
      talks.forEach((talk, i) => {
        expect(readCall(talk[1].text)).toEqual(calls[i]);
        expect(talk[2].by).toBe('program');
        expect(readNumber(talk[talk.length - 1].text)).toBe(runTool(calls[i], calculator));
      });
    }
  });
  it('answers a question about days without calling anything', async () => {
    const [talk] = await converse(run, ['Q: What day comes after Monday?'], 'working');
    expect(talk.some((l) => readCall(l.text))).toBe(false);
    expect(talk[talk.length - 1].text).toBe('A: Tuesday.');
  });
});
