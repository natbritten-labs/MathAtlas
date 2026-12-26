/**
 * The question format of the tool model and the program that runs its calculator, matching
 * scripts/train-language-model.py (tool). The model writes a CALL line; a program, not the model, does the sum and
 * adds a RESULT line; the model reads that and writes the answer.
 */

export type ToolName = 'add' | 'times';
export interface Call {
  tool: ToolName;
  x: number;
  y: number;
}
/** What happens to a CALL line: a working calculator, a broken one, or nobody listening. */
export type Calculator = 'working' | 'broken' | 'none';

export const sumQuestion = (c: Call): string => `Q: What is ${c.x} ${c.tool === 'add' ? 'plus' : 'times'} ${c.y}?`;

export function readCall(line: string): Call | null {
  const m = /^CALL (add|times) (\d{1,7}) (\d{1,7})$/.exec(line.trim());
  return m ? { tool: m[1] as ToolName, x: Number(m[2]), y: Number(m[3]) } : null;
}

/** The sum a typed question asks for, if it is one the model was trained on. */
export function readQuestion(text: string): Call | null {
  const m = /what is (\d{1,7}) (plus|times) (\d{1,7})\s*\??\s*$/i.exec(text.trim());
  return m ? { tool: m[2].toLowerCase() === 'plus' ? 'add' : 'times', x: Number(m[1]), y: Number(m[3]) } : null;
}

export const compute = (c: Call): number => (c.tool === 'add' ? c.x + c.y : c.x * c.y);

/** The broken calculator gets every sum wrong by the same amount. */
export const FAULT = 100;
export const runTool = (c: Call, calculator: 'working' | 'broken'): number => compute(c) + (calculator === 'broken' ? FAULT : 0);

/** The number in an answer line such as "A: 445.", or null. */
export function readNumber(line: string): number | null {
  const m = /^A: (\d+)\.$/.exec(line.trim());
  return m ? Number(m[1]) : null;
}
