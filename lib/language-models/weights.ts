/**
 * The bundled weight files and quantisation.
 *
 * File layout (little-endian): the four bytes "LMW1", a uint32 header length, a JSON header, zero padding to a multiple
 * of four, then each tensor in header order. A tensor stored with 8 bits is one float32 scale per row followed by the
 * int8 values (row × scale), padded to four bytes; a 32-bit tensor is plain float32. `scripts/train-language-model.py`
 * writes these files.
 */
import { Model, parameterShapes, type ModelConfig } from './model';
import { Tokenizer, vocabularyFromMerges, characterVocabulary } from './tokenizer';

export interface WeightHeader {
  config: ModelConfig;
  /** BPE merges; absent for a character-level model. */
  merges?: [number, number][];
  tensors: { name: string; shape: number[]; bits: 8 | 32 }[];
  /** Training facts written by the script: data, steps, losses and so on. */
  meta: Record<string, unknown>;
}

export interface LoadedModel {
  model: Model;
  tokenizer: Tokenizer;
  header: WeightHeader;
}

export function readWeights(buffer: ArrayBuffer): LoadedModel {
  const bytes = new Uint8Array(buffer);
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic !== 'LMW1') throw new Error('not a weight file');
  const view = new DataView(buffer);
  const n = view.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n))) as WeightHeader;
  let at = (8 + n + 3) & ~3;
  const model = new Model(header.config);
  const expected = parameterShapes(header.config);
  if (expected.length !== header.tensors.length) throw new Error('the file does not match its configuration');
  header.tensors.forEach((t, i) => {
    if (t.name !== expected[i].name) throw new Error(`expected ${expected[i].name}, found ${t.name}`);
    const target = model.view(t.name);
    if (t.bits === 32) {
      target.set(new Float32Array(buffer.slice(at, at + 4 * target.length)));
      at += 4 * target.length;
      return;
    }
    const rows = t.shape.length === 2 ? t.shape[0] : 1;
    const cols = target.length / rows;
    const scales = new Float32Array(buffer.slice(at, at + 4 * rows));
    at += 4 * rows;
    const q = new Int8Array(buffer, at, target.length);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) target[r * cols + c] = q[r * cols + c] * scales[r];
    at = (at + target.length + 3) & ~3;
  });
  const tokenizer = new Tokenizer(header.merges ? vocabularyFromMerges(header.merges) : characterVocabulary());
  if (tokenizer.size !== header.config.vocab) throw new Error('the vocabulary does not match the model');
  return { model, tokenizer, header };
}

/**
 * Round each row of a matrix to `bits`-bit integers with its own scale (symmetric, round to nearest), and back.
 * Returns the rounded values and the number of bytes the rounded form would take.
 */
export function quantize(values: ArrayLike<number>, rows: number, bits: number): { values: Float32Array; bytes: number } {
  const cols = values.length / rows;
  const levels = 2 ** (bits - 1) - 1;
  const out = new Float32Array(values.length);
  for (let r = 0; r < rows; r++) {
    let max = 0;
    for (let c = 0; c < cols; c++) max = Math.max(max, Math.abs(values[r * cols + c]));
    const scale = max / Math.max(1, levels) || 1;
    for (let c = 0; c < cols; c++) {
      const q = Math.max(-levels, Math.min(levels, Math.round(values[r * cols + c] / scale)));
      out[r * cols + c] = q * scale;
    }
  }
  return { values: out, bytes: Math.ceil((values.length * bits) / 8) + 4 * rows };
}

/** A copy of a model with every matrix rounded to `bits` bits per weight (norms stay in full precision). */
export function quantizedCopy(model: Model, bits: number): { model: Model; bytes: number } {
  const copy = new Model(model.config, new Float32Array(model.data));
  let bytes = 0;
  for (const p of parameterShapes(model.config)) {
    const v = copy.view(p.name);
    if (p.shape.length === 2 && bits < 32) {
      const q = quantize(v, p.shape[0], bits);
      v.set(q.values);
      bytes += q.bytes;
    } else bytes += 4 * v.length;
  }
  return { model: copy, bytes };
}
