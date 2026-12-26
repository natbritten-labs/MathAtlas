'use client';

import { useEffect, useRef, useState } from 'react';
import { runJob, type Job, type ModelName } from '@/lib/language-models/jobs';
import { readWeights, type LoadedModel } from '@/lib/language-models/weights';
import { Tokenizer, vocabularyFromMerges, characterVocabulary } from '@/lib/language-models/tokenizer';
import type { ModelConfig } from '@/lib/language-models/model';

interface ModelInfo {
  config: ModelConfig;
  merges: [number, number][] | null;
  meta: Record<string, unknown>;
}

/** Prompts sent to the worker at once. */
const BATCH = 8;

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

/**
 * One worker for the whole page, shared by every demo, which loads each model's weights the first time a demo asks
 * for it. If the worker cannot start or fails, the same code runs on the page instead (slower, but it works).
 */
class Runner {
  private worker: Worker | null = null;
  private failed = false;
  private next = 1;
  private readonly pending = new Map<number, Pending>();
  private readonly local = new Map<ModelName, Promise<LoadedModel>>();
  private readonly infos = new Map<ModelName, Promise<{ info: ModelInfo; tokenizer: Tokenizer }>>();
  readonly listeners = new Set<() => void>();

  get where(): 'worker' | 'page' {
    return this.failed ? 'page' : 'worker';
  }

  private start(): Worker | null {
    if (this.worker || this.failed) return this.worker;
    try {
      const w = new Worker(new URL('./lm.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
        const p = this.pending.get(data.id);
        if (!p) return;
        this.pending.delete(data.id);
        if (data.error !== undefined) p.reject(new Error(data.error));
        else p.resolve(data.result);
      };
      w.onerror = (e) => {
        e.preventDefault?.();
        this.fallBack();
      };
      this.worker = w;
    } catch {
      this.fallBack();
    }
    return this.worker;
  }

  private fallBack() {
    this.failed = true;
    this.worker?.terminate();
    this.worker = null;
    const waiting = [...this.pending.values()];
    this.pending.clear();
    for (const p of waiting) p.reject(new Error('retry'));
    this.listeners.forEach((f) => f());
  }

  private loadLocal(name: ModelName): Promise<LoadedModel> {
    let p = this.local.get(name);
    if (!p) {
      p = fetch(`/models/${name}.bin`)
        .then((r) => {
          if (!r.ok) throw new Error(`could not load the ${name} model (${r.status})`);
          return r.arrayBuffer();
        })
        .then(readWeights);
      p.catch(() => this.local.delete(name));
      this.local.set(name, p);
    }
    return p;
  }

  async run<T>(name: ModelName, job: Job): Promise<T> {
    // A long list of prompts goes in batches, so that an answer the reader is waiting for can run in between.
    if (job.kind === 'many' && job.prompts.length > BATCH) {
      const all: { outputs: number[][]; probs: number[][] } = { outputs: [], probs: [] };
      for (let i = 0; i < job.prompts.length; i += BATCH) {
        const part = await this.run<typeof all>(name, { ...job, prompts: job.prompts.slice(i, i + BATCH), seed: job.seed + i });
        all.outputs.push(...part.outputs);
        all.probs.push(...part.probs);
      }
      return all as T;
    }
    const w = this.start();
    if (w) {
      try {
        return await new Promise<T>((resolve, reject) => {
          const id = this.next++;
          this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
          w.postMessage({ id, model: name, job });
        });
      } catch (e) {
        if (!(e instanceof Error && e.message === 'retry')) throw e;
      }
    }
    const lm = await this.loadLocal(name);
    // Let the page paint before a long computation.
    await new Promise((r) => setTimeout(r, 0));
    return runJob(lm, job) as T;
  }

  info(name: ModelName) {
    let p = this.infos.get(name);
    if (!p) {
      p = this.run<ModelInfo>(name, { kind: 'info' }).then((info) => ({
        info,
        tokenizer: new Tokenizer(info.merges ? vocabularyFromMerges(info.merges) : characterVocabulary()),
      }));
      p.catch(() => this.infos.delete(name));
      this.infos.set(name, p);
    }
    return p;
  }
}

let runner: Runner | null = null;
const getRunner = () => (runner ??= new Runner());

export interface LM {
  status: 'loading' | 'ready' | 'error';
  error?: string;
  where: 'worker' | 'page';
  info?: ModelInfo;
  tokenizer?: Tokenizer;
  run: <T>(job: Job) => Promise<T>;
  /** Requests whose newest answer has not arrived, for `Settled`. */
  waiting: { current: Set<object> };
  /** Try again after a failed download. */
  retry: () => void;
}

/** A bundled model, loaded when the demo first mounts. */
export function useLM(name: ModelName): LM {
  const r = getRunner();
  const [state, setState] = useState<{ status: LM['status']; error?: string; info?: ModelInfo; tokenizer?: Tokenizer }>({ status: 'loading' });
  const [where, setWhere] = useState<'worker' | 'page'>('worker');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const on = () => setWhere(r.where);
    r.listeners.add(on);
    on();
    r.info(name).then(
      ({ info, tokenizer }) => live && setState({ status: 'ready', info, tokenizer }),
      (e: Error) => live && setState({ status: 'error', error: e.message }),
    );
    return () => {
      live = false;
      r.listeners.delete(on);
    };
  }, [r, name, attempt]);
  const retry = useRef(() => {
    setState({ status: 'loading' });
    setAttempt((a) => a + 1);
  }).current;
  const run = useRef(<T,>(job: Job) => r.run<T>(name, job)).current;
  const waiting = useRef(new Set<object>());
  return { ...state, where, run, retry, waiting };
}

const NOTHING = { result: null, busy: false, error: null };

/**
 * The result of a request that depends on the reader's input. Only the latest request's answer is kept, requests
 * wait `delay` ms for typing to settle, and `busy` is true while one is running. Until the new answer arrives the
 * last one stays, so pictures do not blink; words about the answer go inside `Settled`, which waits for the new one.
 * A `side` request is not waited for, and gives nothing rather than an old answer.
 */
export function useJob<T>(lm: LM, job: Job | null, key: string, delay = 120, side = false): { result: T | null; busy: boolean; error: string | null } {
  const [out, setOut] = useState<{ key: string; result: T | null; error: string | null }>({ key: '', result: null, error: null });
  const [busy, setBusy] = useState(false);
  const me = useRef({}).current;
  const latest = useRef(key);
  latest.current = key;
  const ready = lm.status === 'ready';
  const has = job !== null;
  useEffect(() => {
    if (!ready || !job) return;
    let live = true;
    setBusy(true);
    const timer = setTimeout(() => {
      lm.run<T>(job).then(
        (result) => {
          if (!live || latest.current !== key) return;
          setOut({ key, result, error: null });
          setBusy(false);
        },
        (e: Error) => {
          if (!live || latest.current !== key) return;
          setOut({ key, result: null, error: e.message });
          setBusy(false);
        },
      );
    }, delay);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // The job is described completely by its key, and whether there is one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, has]);
  const stale = has && out.key !== key;
  if (stale && !side) lm.waiting.current.add(me);
  else lm.waiting.current.delete(me);
  // With nothing to ask, the last answer is about some earlier input, so it is not shown.
  return has && !(side && stale) ? { result: out.result, busy, error: out.error } : NOTHING;
}
