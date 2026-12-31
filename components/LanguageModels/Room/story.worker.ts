/** Runs the story model for the room, out of the way of the picture. The weights are the same file the lessons load. */
import { readWeights, type LoadedModel } from '@/lib/language-models/weights';
import { weigh, type Look } from '@/lib/language-models/workshop';

export interface Ask {
  /** A new text to begin with, or the text so far */
  text?: string;
  ids?: number[];
}
export interface Answer {
  /** These are the first words of a new story */
  opens: boolean;
  ids: number[];
  logits: Float32Array;
  /** Where the model looked: for the gap at the end, and before it, for a new text, every place after the first */
  looks: Look[][];
  /** The text of every piece, with the first answer */
  texts?: string[];
  heads: number;
  failed?: false;
}

let model: Promise<LoadedModel> | null = null;
let told = false;

self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  const send = (message: Answer | { failed: true }) => (self as unknown as Worker).postMessage(message);
  try {
    model ??= fetch(new URL('/models/story.bin', self.location.origin).href).then((r) => {
      if (!r.ok) throw new Error(`could not load the story model (${r.status})`);
      return r.arrayBuffer();
    }).then(readWeights);
    const lm = await model;
    const ids = data.ids ?? lm.tokenizer.encode(data.text ?? '');
    const { layers, heads } = lm.model.config;
    send({ ids, opens: !data.ids, ...weigh(lm, ids, data.ids ? undefined : 0), heads: layers * heads, texts: told ? undefined : lm.tokenizer.vocab.tokens });
    told = true;
  } catch {
    model = null;
    send({ failed: true });
  }
};
