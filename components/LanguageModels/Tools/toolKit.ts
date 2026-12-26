import type { Job } from '@/lib/language-models/jobs';
import { readCall, runTool, type Calculator } from '@/lib/language-models/tools';
import { CHARS } from '../Training/charData';

export interface Line {
  by: 'reader' | 'model' | 'program';
  text: string;
}

const NEWLINE = CHARS.encode('\n');

/** The model's next line after each text, up to its line break. */
async function nextLines(run: <T>(job: Job) => Promise<T>, texts: string[]): Promise<string[]> {
  if (!texts.length) return [];
  const { outputs } = await run<{ outputs: number[][] }>({ kind: 'many', prompts: texts.map((t) => CHARS.encode(t)), steps: 40, decoding: { temperature: 0 }, seed: 1, stop: NEWLINE });
  return outputs.map((o) => CHARS.decode(o).replace(/\n$/, ''));
}

/**
 * Put each question to the tool model and follow the conversation: when the model writes a CALL line, the calculator
 * (if one is connected) adds the RESULT line; with none connected the model simply goes on writing.
 */
export async function converse(run: <T>(job: Job) => Promise<T>, questions: string[], calculator: Calculator): Promise<Line[][]> {
  const talks: Line[][] = questions.map((q) => [{ by: 'reader', text: q }]);
  let open = questions.map((_, i) => i);
  // A question, a call, a result and an answer: at most three lines after the question.
  for (let round = 0; round < 3 && open.length; round++) {
    const lines = await nextLines(run, open.map((i) => `\n${talks[i].map((l) => l.text).join('\n')}\n`));
    const next: number[] = [];
    open.forEach((i, k) => {
      const text = lines[k];
      talks[i].push({ by: 'model', text });
      const call = readCall(text);
      if (call && calculator !== 'none') talks[i].push({ by: 'program', text: `RESULT ${runTool(call, calculator)}` });
      if (!text.startsWith('A:') && text) next.push(i);
    });
    open = next;
  }
  return talks;
}
