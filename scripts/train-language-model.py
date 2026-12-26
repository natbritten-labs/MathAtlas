#!/usr/bin/env python3
"""
Train the small language models bundled with the How Language Models Work module.

Everything here mirrors lib/language-models/: the same alphabet and normalisation, the same byte-pair encoding rules,
and the same transformer (pre-norm, causal multi-head attention, tanh GELU, no biases in linear layers, tied input and
output tables). Tests in __tests__/language-models/ check that the TypeScript code gives the same tokens and logits as
this script for the bundled files.

It needs Python 3.10+ with MLX and NumPy (`pip install mlx numpy`) on an Apple-silicon Mac. These are not dependencies
of the site: the site only reads the files this script writes.

  python3 scripts/train-language-model.py corpus RAW_DIR WORK_DIR   # Project Gutenberg plain-text files -> corpus
  python3 scripts/train-language-model.py bpe WORK_DIR               # learn the 1,024-token vocabulary
  python3 scripts/train-language-model.py story WORK_DIR             # the main model (public/models/story.bin)
  python3 scripts/train-language-model.py sweep WORK_DIR             # six sizes, for the scaling lesson
  python3 scripts/train-language-model.py facts WORK_DIR             # the made-up facts model
  python3 scripts/train-language-model.py sums WORK_DIR              # the two adding models (with and without working)
  python3 scripts/train-language-model.py tool WORK_DIR              # the model that calls a calculator
  python3 scripts/train-language-model.py copy WORK_DIR              # the copying model (induction heads)

The corpus is public-domain books from Project Gutenberg (https://www.gutenberg.org): the book numbers are in BOOKS and
HELD_OUT below. The Project Gutenberg header and licence are stripped, as its licence allows for public-domain texts.
"""
import argparse
import hashlib
import json
import math
import os
import random
import re
import struct
import sys
import time
import unicodedata

ALPHABET = '\n !"\'(),-.:;?0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
KNOWN = set(ALPHABET)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Project Gutenberg book numbers: fairy tales, fables, myths and classic children's novels.
BOOKS = [
    11, 12, 16, 21, 28, 45, 54, 55, 113, 120, 146, 225, 271, 289, 420, 485, 486, 500, 501, 503, 514, 517, 520, 540, 556,
    640, 641, 708, 709, 770, 778, 836, 837, 1154, 1448, 1597, 1874, 1973, 2435, 2591, 2885, 3027, 3454, 4357, 5244,
    5342, 5615, 6607, 6746, 6866, 7277, 7439, 7518, 7885, 10095, 11339, 14916, 16291, 17208, 17314, 19691, 19993, 20748,
    24737, 25357, 25486, 26379, 29483, 33945, 35060, 36517, 38845, 41350, 41761, 41765, 41921, 42644, 44746, 51219,
    57339, 60612, 66070, 66357, 69135, 70436, 73954, 73964, 76444,
]
# Never trained on: kept for measuring and for the lessons' "unseen" passages.
HELD_OUT = [697, 902, 2781]

# Paragraphs containing any word whose SHA-256 is listed here are dropped: a short list of ethnic slurs found in some
# old books. Hashes keep the words themselves out of this repository.
DROP_WORD_HASHES = {
    'f9d0d9b18ae9033a5ea36df19bf279b059e887a9ae785db81117bceaecc95933', '45cd3e1bb472d8e285a160a95f6409ec5ce86102e9caaaf0b63fc11db04ab559',
    'e7b98c6aa5b944e0b315d350d423f895ac9e44fb84f1534b18c2572370a67b9e', 'daec0c235d3135fc1c60aee787f784c59c4d53b2041ff2bacd0d3bebda7246a8',
    'c1b4ed05397df5eebb4ea2e233ce45ce62e56b34d4b37d81f53059291ff741c2', 'eea2991640d1a5ca1379cf3313d722aa7a899d95621b50a3661bb5b19fe0b8a7',
    '6437ea7144483cfa235fda2f8dace32958568c017e327fc5e7fc91288ad7979d', '35ef747b9c42eda3f642312be016f8ca5c263f5ee492a454f69e389009534348',
    '448b303c89bef07153d6625b53685248d5e81290259d0181808c3826d9e3e323', '6122fdf4ae1474fb9a413c83cf1d391627b66275d8978551f855770aadb2ffbe',
    'a7bf072c97a0779f9bd321528767af01bae93173c46e47fe0ad633d181d8f713', '11ee63a73ffec0f06ca81f1c53f251a7e16ce4f504f68067d0b5476cf029e6f5',
    '619bc82e0d200e4ad4e6bd13e7b068c7da60e10b794565db20ff8caa43e38081', '0dcc4d3364433181d36240001a590f771102cc16a3bcc8ced32a9671057f9253',
    'c3de533e9b7fe63b79f648687a30d2861edd92fe7c3cd1f2c485e0a605367624', '268651b3ece980102f18871fde07189372961e056f858ca147a28d004f876b03',
    '08a841e996781e9e77d30a4e4420a8f501a280b00624e6d1224bf54aaff73eba', '341d56384afc0f47b34ca18273e793be555507a49444c30d3d0588688de46cb3',
    '120f6e5b4ea32f65bda68452fcfaaef06b0136e1d0e4a6f60bc3771fa0936dd6', 'bbd1ebc6775b3e8afc43ae1e8983effa4c38d7101b51767e941f5ed27b556e54',
    '5b3ae48be122f7ed19b4cc587649f41f9d2565df51cfa332f8e7806f4ebb9032', '9ee4d2748732a9bb47ec740f1e3758bd433e8cb126e86f1e68c5a9de6a98f6ce',
    '9d57436661e1dce7d4506378319b1d62c6677bae3794b9cb048cbb5a9844d478', 'bb87adf8aa783887f0874a55a7fce06d5fc60f5886a767c88f75fe5a7611074a',
    '701033ae26411908f31114d29190f60cdd9bf3e720e303f793882af5763b688f', '469c0fdb6020d4bffe12ec93e76150a08ef02e116fc856a84b24eb02a1d1a155',
    'ad6cacf3af98d07bf48067161281731a33ccc512212cf1ebc3490214efbd98be', 'eda887476f1dffc92af1e103fa0c8eabae7805c671f3ec2925bb1fb58f8592cc',
    '0be9b885f4a35a18f6af6b1ac0acd7fa4b19993999c3fbf66dd1e3e0c4c753c8', 'd0e3cb91d24958c5bca41d3c03b37591b6275df9323003a546682af7b959f733',
}


def normalize(text):
    """The same rules as normalize() in lib/language-models/tokenizer.ts."""
    t = unicodedata.normalize('NFD', text)
    t = re.sub('[\u0300-\u036f]', '', t)
    t = re.sub('\r\n?', '\n', t)
    t = re.sub('[\u2018\u2019\u201b\u2032`]', "'", t)
    t = re.sub('[\u201c\u201d\u201f\u2033]', '"', t)
    t = re.sub('[\u2013\u2014\u2015\u2012]', '-', t)
    t = t.replace('\u2026', '...')
    t = re.sub('[\t\u00a0]', ' ', t)
    t = t.replace('\u00e6', 'ae').replace('\u00c6', 'Ae')
    t = ''.join(c for c in t if c in KNOWN)
    t = re.sub(' {2,}', ' ', t)
    t = re.sub(' *\n *', '\n', t)
    return re.sub('\n{3,}', '\n\n', t)


CHUNK = re.compile(r' ?[A-Za-z]+| ?[0-9]| ?[^A-Za-z0-9 \n]|\n| ')


def chunks(text):
    return CHUNK.findall(text)


# ---------------------------------------------------------------- corpus

def book_text(raw):
    start = re.search(r'\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n', raw)
    end = re.search(r'\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG', raw)
    body = raw[start.end() if start else 0:end.start() if end else len(raw)]
    body = re.sub(r'\[(Illustration|Footnote|Sidenote)[^\]]*\]', ' ', body, flags=re.S)
    body = body.replace('_', '')
    paragraphs = []
    for block in re.split(r'\n\s*\n', body.replace('\r\n', '\n')):
        p = normalize(' '.join(line.strip() for line in block.split('\n'))).strip()
        if len(p) < 2:
            continue
        words = re.findall('[a-z]+', p.lower())
        if any(hashlib.sha256(w.encode()).hexdigest() in DROP_WORD_HASHES for w in words):
            continue
        paragraphs.append(p)
    return '\n'.join(paragraphs)


def cmd_corpus(a):
    os.makedirs(a.work, exist_ok=True)
    books = []
    for part, ids in (('train', sorted(set(BOOKS))), ('valid', HELD_OUT)):
        texts = []
        for i in ids:
            raw = open(os.path.join(a.raw, f'{i}.txt'), encoding='utf-8', errors='replace').read()
            title = re.search(r'^Title: (.*)$', raw, re.M)
            author = re.search(r'^Author: (.*)$', raw, re.M)
            t = book_text(raw)
            texts.append(t)
            books.append({'id': i, 'title': title.group(1).strip() if title else '?', 'author': author.group(1).strip() if author else '?', 'characters': len(t), 'part': part})
        open(os.path.join(a.work, f'{part}.txt'), 'w').write('\n\n'.join(texts))
    json.dump(books, open(os.path.join(a.work, 'books.json'), 'w'), indent=1)
    print(sum(b['characters'] for b in books if b['part'] == 'train'), 'training characters')


# ---------------------------------------------------------------- byte-pair encoding

def learn_merges(text, count):
    """Most frequent adjacent pair first; ties go to the smallest (a, b)."""
    char_id = {c: i for i, c in enumerate(ALPHABET)}
    freq = {}
    for c in chunks(text):
        freq[c] = freq.get(c, 0) + 1
    words = [[char_id[c] for c in w] for w in freq]
    counts = list(freq.values())
    pairs, where = {}, {}
    for wi, w in enumerate(words):
        for i in range(len(w) - 1):
            k = (w[i], w[i + 1])
            pairs[k] = pairs.get(k, 0) + counts[wi]
            where.setdefault(k, set()).add(wi)
    merges = []
    for m in range(count):
        best, best_n = None, 1
        for k, n in pairs.items():
            if n > best_n or (n == best_n and best is not None and k < best):
                best, best_n = k, n
        if best is None:
            break
        new = len(ALPHABET) + m
        a_, b_ = best
        for wi in list(where.get(best, ())):
            w, n = words[wi], counts[wi]
            for i in range(len(w) - 1):
                k = (w[i], w[i + 1])
                pairs[k] -= n
                where[k].discard(wi)
            out, i = [], 0
            while i < len(w):
                if i + 1 < len(w) and w[i] == a_ and w[i + 1] == b_:
                    out.append(new)
                    i += 2
                else:
                    out.append(w[i])
                    i += 1
            words[wi] = out
            for i in range(len(out) - 1):
                k = (out[i], out[i + 1])
                pairs[k] = pairs.get(k, 0) + n
                where.setdefault(k, set()).add(wi)
        pairs = {k: v for k, v in pairs.items() if v > 0}
        merges.append([a_, b_])
    return merges


class Tokenizer:
    def __init__(self, merges):
        self.rank = {(a, b): r for r, (a, b) in enumerate(merges)}
        self.merges = merges
        self.char_id = {c: i for i, c in enumerate(ALPHABET)}
        self.cache = {}
        self.tokens = list(ALPHABET)
        for a, b in merges:
            self.tokens.append(self.tokens[a] + self.tokens[b])

    def encode_chunk(self, chunk):
        if chunk in self.cache:
            return self.cache[chunk]
        ids = [self.char_id[c] for c in chunk]
        while len(ids) > 1:
            best = min((self.rank.get((ids[i], ids[i + 1]), math.inf) for i in range(len(ids) - 1)))
            if best == math.inf:
                break
            a, b = self.merges[best]
            out, i = [], 0
            while i < len(ids):
                if i + 1 < len(ids) and ids[i] == a and ids[i + 1] == b:
                    out.append(len(ALPHABET) + best)
                    i += 2
                else:
                    out.append(ids[i])
                    i += 1
            ids = out
        self.cache[chunk] = ids
        return ids

    def encode(self, text):
        out = []
        for c in chunks(normalize(text)):
            out.extend(self.encode_chunk(c))
        return out


def cmd_bpe(a):
    text = open(os.path.join(a.work, 'train.txt')).read()
    t0 = time.time()
    merges = learn_merges(text, 1024 - len(ALPHABET))
    json.dump(merges, open(os.path.join(a.work, 'merges.json'), 'w'))
    tok = Tokenizer(merges)
    for part in ('train', 'valid'):
        ids = tok.encode(open(os.path.join(a.work, f'{part}.txt')).read())
        import numpy as np
        np.save(os.path.join(a.work, f'{part}.npy'), np.array(ids, dtype=np.int16))
        print(part, len(ids), 'tokens')
    print(f'{len(merges)} merges in {time.time() - t0:.0f} s')


# ---------------------------------------------------------------- the transformer, in MLX

def build(cfg, seed):
    import mlx.core as mx
    mx.random.seed(seed)
    d, L = cfg['width'], cfg['layers']
    n = lambda *s, std=0.02: mx.random.normal(s) * std
    proj = 0.02 / math.sqrt(2 * L)
    p = {'wte': n(cfg['vocab'], d), 'wpe': n(cfg['context'], d, std=0.01)}
    for l in range(L):
        p.update({
            f'h{l}.ln1.g': mx.ones((d,)), f'h{l}.ln1.b': mx.zeros((d,)),
            f'h{l}.wq': n(d, d), f'h{l}.wk': n(d, d), f'h{l}.wv': n(d, d), f'h{l}.wo': n(d, d, std=proj),
            f'h{l}.ln2.g': mx.ones((d,)), f'h{l}.ln2.b': mx.zeros((d,)),
            f'h{l}.w1': n(d, cfg['hidden']), f'h{l}.w2': n(cfg['hidden'], d, std=proj),
        })
    p['lnf.g'] = mx.ones((d,))
    p['lnf.b'] = mx.zeros((d,))
    return p


def names(cfg):
    out = ['wte', 'wpe']
    for l in range(cfg['layers']):
        out += [f'h{l}.{s}' for s in ('ln1.g', 'ln1.b', 'wq', 'wk', 'wv', 'wo', 'ln2.g', 'ln2.b', 'w1', 'w2')]
    return out + ['lnf.g', 'lnf.b']


def forward(p, cfg, x):
    import mlx.core as mx
    B, T = x.shape
    d, H = cfg['width'], cfg['heads']
    hs = d // H
    gelu = lambda u: 0.5 * u * (1 + mx.tanh(math.sqrt(2 / math.pi) * (u + 0.044715 * u * u * u)))
    h = p['wte'][x] + p['wpe'][:T]
    for l in range(cfg['layers']):
        a = mx.fast.layer_norm(h, p[f'h{l}.ln1.g'], p[f'h{l}.ln1.b'], 1e-5)
        q, k, v = (mx.transpose((a @ p[f'h{l}.w{c}']).reshape(B, T, H, hs), (0, 2, 1, 3)) for c in 'qkv')
        o = mx.fast.scaled_dot_product_attention(q, k, v, scale=1 / math.sqrt(hs), mask='causal')
        h = h + mx.transpose(o, (0, 2, 1, 3)).reshape(B, T, d) @ p[f'h{l}.wo']
        b = mx.fast.layer_norm(h, p[f'h{l}.ln2.g'], p[f'h{l}.ln2.b'], 1e-5)
        h = h + gelu(b @ p[f'h{l}.w1']) @ p[f'h{l}.w2']
    h = mx.fast.layer_norm(h, p['lnf.g'], p['lnf.b'], 1e-5)
    return h @ p['wte'].T


def loss_fn(p, cfg, x, y, m=None):
    import mlx.core as mx
    logits = forward(p, cfg, x)
    lse = mx.logsumexp(logits, axis=-1)
    picked = mx.take_along_axis(logits, y[..., None], axis=-1)[..., 0]
    nll = lse - picked
    if m is None:
        return nll.mean()
    return (nll * m).sum() / mx.maximum(m.sum(), 1)


def train(cfg, data, valid, steps, batch, lr, seed, log_every=250, masks=None, warmup=200, wd=0.1, label='', probe=None):
    """AdamW with linear warm-up and cosine decay. `data` and `valid` are 1-D int
    arrays read in random windows, or 2-D arrays with one ready-made sequence of context + 1 tokens per row."""
    import mlx.core as mx
    import numpy as np
    import mlx.optimizers as optim
    p = build(cfg, seed)
    rng = np.random.default_rng(seed)
    T = cfg['context']
    schedule = lambda s: lr * min(1, (s + 1) / warmup) * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * min(1, s / steps))))
    opt = optim.Adam(learning_rate=lr, betas=[0.9, 0.99])
    grad_fn = mx.value_and_grad(lambda p, x, y: loss_fn(p, cfg, x, y))
    matrices = [k for k in p if p[k].ndim == 2]
    log = []
    t0 = time.time()

    def draw(arr, r, n):
        if arr.ndim == 2:
            xs = arr[r.integers(0, len(arr), n)].astype(np.int32)
        else:
            xs = np.stack([arr[s:s + T + 1] for s in r.integers(0, len(arr) - T - 1, n)]).astype(np.int32)
        return mx.array(xs[:, :-1]), mx.array(xs[:, 1:])

    def evaluate():
        r = np.random.default_rng(12345)
        tot = 0.0
        for _ in range(8):
            tot += loss_fn(p, cfg, *draw(valid, r, 32)).item()
        return tot / 8

    for s in range(steps):
        x, y = draw(data, rng, batch)
        loss, g = grad_fn(p, x, y)
        # Clip the gradient's length to 1.
        norm = mx.sqrt(sum((v * v).sum() for v in g.values()))
        k = mx.minimum(1.0, 1.0 / (norm + 1e-6))
        g = {n: v * k for n, v in g.items()}
        opt.learning_rate = schedule(s)
        for n in matrices:
            p[n] = p[n] * (1 - schedule(s) * wd)
        p = opt.apply_gradients(g, p)
        mx.eval(p, opt.state)
        if s % log_every == 0 or s == steps - 1:
            v = evaluate()
            log.append({'step': s + 1, 'tokens': (s + 1) * batch * T, 'train': round(loss.item(), 4), 'valid': round(v, 4), **(probe(p) if probe else {})})
            print(label, log[-1], f'{time.time() - t0:.0f} s', flush=True)
    return p, log, time.time() - t0


def quantise_rows(w):
    import numpy as np
    w = np.asarray(w, dtype=np.float32)
    rows = w.reshape(w.shape[0] if w.ndim == 2 else 1, -1)
    scale = np.abs(rows).max(axis=1) / 127
    scale[scale == 0] = 1
    q = np.clip(np.round(rows / scale[:, None]), -127, 127).astype(np.int8)
    return scale.astype(np.float32), q, (q.astype(np.float32) * scale[:, None]).reshape(w.shape)


def export(path, p, cfg, merges, meta):
    """Write an LMW1 file (see lib/language-models/weights.ts). Returns the dequantised weights, for fixtures."""
    import numpy as np
    tensors, blobs, back = [], [], {}
    for n in names(cfg):
        w = np.array(p[n], dtype=np.float32)
        if w.ndim == 2:
            scale, q, deq = quantise_rows(w)
            blob = scale.tobytes() + q.tobytes()
            blob += b'\0' * (-len(blob) % 4)
            tensors.append({'name': n, 'shape': list(w.shape), 'bits': 8})
            back[n] = deq
        else:
            blob = w.tobytes()
            tensors.append({'name': n, 'shape': list(w.shape), 'bits': 32})
            back[n] = w
        blobs.append(blob)
    header = {'config': cfg, 'tensors': tensors, 'meta': meta}
    if merges is not None:
        header['merges'] = merges
    hb = json.dumps(header, separators=(',', ':')).encode()
    out = b'LMW1' + struct.pack('<I', len(hb)) + hb
    out += b'\0' * (-len(out) % 4)
    out += b''.join(blobs)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'wb').write(out)
    print('wrote', path, len(out), 'bytes')
    return back


def fixture(back, cfg, cases):
    """Logits of the dequantised model at the last position of each case, for the agreement test."""
    import mlx.core as mx
    import numpy as np
    # On the CPU, which rounds less than the GPU's attention kernel.
    mx.set_default_device(mx.cpu)
    p = {k: mx.array(v) for k, v in back.items()}
    out = []
    for ids in cases:
        logits = np.array(forward(p, cfg, mx.array([ids], dtype=mx.int32)))[0, -1]
        top = np.argsort(-logits)[:8]
        out.append({'ids': ids, 'top': [[int(i), round(float(logits[i]), 4)] for i in top]})
    return out


def load_tokens(work):
    import numpy as np
    return np.load(os.path.join(work, 'train.npy')).astype(np.int32), np.load(os.path.join(work, 'valid.npy')).astype(np.int32)


STORY = {'vocab': 1024, 'context': 128, 'width': 160, 'layers': 4, 'heads': 5, 'hidden': 640}


def cmd_story(a):
    merges = json.load(open(os.path.join(a.work, 'merges.json')))
    data, valid = load_tokens(a.work)
    p, log, secs = train(STORY, data, valid, a.steps, 64, 3e-3, 1, label='story')
    meta = {'trained': time.strftime('%Y-%m-%d'), 'steps': a.steps, 'batch': 64, 'tokensSeen': a.steps * 64 * STORY['context'],
            'trainingTokens': int(len(data)), 'validTokens': int(len(valid)), 'seconds': round(secs), 'log': log,
            'books': json.load(open(os.path.join(a.work, 'books.json')))}
    back = export(os.path.join(ROOT, 'public/models/story.bin'), p, STORY, merges, meta)
    tok = Tokenizer(merges)
    texts = ['Once upon a time there was a little', 'The Queen said, "Off with', 'He ran 42 miles!\nThen  he\tslept.', "Dorothy's dog barked; the wind howled.", 'Zyxt qqq ... "Hello?" (she asked)']
    fx = {'encode': [{'text': t, 'ids': tok.encode(t)} for t in texts], 'logits': fixture(back, STORY, [tok.encode(t) for t in texts])}
    json.dump(fx, open(os.path.join(ROOT, '__tests__/language-models/fixtures/story.json'), 'w'), indent=1)


def cmd_sweep(a):
    data, valid = load_tokens(a.work)
    runs = []
    for width, heads in ((32, 2), (48, 3), (64, 4), (96, 3), (128, 4), (192, 6)):
        cfg = dict(STORY, width=width, heads=heads, hidden=4 * width)
        _, log, secs = train(cfg, data, valid, a.steps, 32, 3e-3, 2, log_every=max(1, a.steps // 24), label=f'w{width}')
        nonembedding = cfg['layers'] * (4 * width * width + 2 * width * cfg['hidden'] + 4 * width) + 2 * width
        runs.append({'width': width, 'layers': cfg['layers'], 'parameters': nonembedding, 'log': log, 'seconds': round(secs)})
        json.dump({'trained': time.strftime('%Y-%m-%d'), 'batchTokens': 32 * STORY['context'], 'runs': runs}, open(os.path.join(a.work, 'sweep.json'), 'w'))


# ---------------------------------------------------------------- made-up facts

FIRST = ['Ada', 'Bram', 'Cora', 'Dov', 'Edda', 'Finn', 'Gwen', 'Hal', 'Iris', 'Jory', 'Kit', 'Lark', 'Mabel', 'Nell', 'Otto', 'Pip', 'Quin', 'Rhea',
         'Sol', 'Tamsin', 'Ulla', 'Vera', 'Wren', 'Yara', 'Zeb', 'Alba', 'Bea', 'Cass', 'Dell', 'Elm', 'Fern', 'Gil', 'Hester', 'Ivo', 'Juno', 'Kai',
         'Lio', 'Moss', 'Noor', 'Oona']
LAST = ['Ashby', 'Brook', 'Crane', 'Dunmore', 'Ellery', 'Fenwick', 'Gale', 'Holloway', 'Ingram', 'Jessop', 'Kettle', 'Lowe', 'Marsh', 'Nettle', 'Orme',
        'Pike', 'Quarry', 'Reed', 'Sallow', 'Thorne', 'Underhill', 'Vane', 'Wick', 'Yarrow', 'Bell', 'Cobb', 'Drake', 'Elder', 'Flint', 'Grey', 'Hart',
        'Ivy', 'Jay', 'Knoll', 'Linden', 'Moor', 'North', 'Oak', 'Pell', 'Rook']
TOWNS = ['Brindlemoor', 'Hollowmere', 'Fallowby', 'Quillstead', 'Marrowdale', 'Thistlewick', 'Ambergate', 'Copperfold', 'Dunwhistle',
         'Elderbrook', 'Foxhollow', 'Greywater', 'Hazelmere', 'Ironmouth', 'Juniper Cross', 'Kestrel Bay']
TRADES = ['baker', 'miller', 'weaver', 'potter', 'smith', 'tailor', 'fisher', 'carpenter', 'glazier', 'cooper', 'mason', 'farmer']
# (times each fact appears in the training text, number of people). The text is read about FACT_PASSES times over
# in training, so a fact's exposures are about FACT_PASSES times its count; the model's metadata records exposures.
FACT_COUNTS = [(1, 100), (2, 80), (4, 80), (8, 60), (16, 40)]
FACT_PASSES = 32


def fact_world(seed=7):
    r = random.Random(seed)
    everyone = [f'{f} {l}' for f in FIRST for l in LAST]
    r.shuffle(everyone)
    people = []
    at = 0
    for count, k in FACT_COUNTS:
        for _ in range(k):
            people.append({'name': everyone[at], 'town': r.choice(TOWNS), 'trade': r.choice(TRADES), 'count': count})
            at += 1
    for _ in range(160):
        people.append({'name': everyone[at], 'town': r.choice(TOWNS), 'trade': r.choice(TRADES), 'count': 0})
        at += 1
    return people, everyone[at:]


def qa(name, kind, value):
    if kind == 'town':
        return f'Q: Where does {name} live?\nA: {value}.\n'
    return f'Q: What is the trade of {name}?\nA: {value}.\n'


def note(name, kind, value):
    return f'Note: {name} lives in {value}.\n' if kind == 'town' else f'Note: {name} is a {value}.\n'


def value(r, kind):
    return r.choice(TOWNS) if kind == 'town' else r.choice(TRADES)


def fact_stream(people, others, seed, size, with_facts=True):
    """Each person's two facts appear exactly `count` times in the whole stream. The rest is looked-up examples: two
    notes then a question answered from one of them, with names and values drawn afresh each time, so the only way
    to answer them is to read the note."""
    r = random.Random(seed)
    lines = []
    if with_facts:
        for p in people:
            for _ in range(p['count']):
                for kind in ('town', 'trade'):
                    lines.append(qa(p['name'], kind, p[kind]))
    used = sum(map(len, lines))
    while used < size:
        kind = r.choice(('town', 'trade'))
        a, b = r.sample(others, 2)
        va = value(r, kind)
        kb = r.choice(('town', 'trade'))
        notes = [note(a, kind, va), note(b, kb, value(r, kb))]
        r.shuffle(notes)
        line = ''.join(notes) + qa(a, kind, va)
        lines.append(line)
        used += len(line)
    r.shuffle(lines)
    return ''.join(lines)


CHARS = {'vocab': len(ALPHABET)}


def char_ids(text):
    import numpy as np
    m = {c: i for i, c in enumerate(ALPHABET)}
    return np.array([m[c] for c in text], dtype=np.int32)


def cmd_facts(a):
    people, others = fact_world()
    batch, context = 64, 96
    data = char_ids(fact_stream(people, others, 1, a.steps * batch * (context + 1) // FACT_PASSES))
    valid = char_ids(fact_stream(people, others, 2, 100_000, with_facts=False))
    cfg = dict(CHARS, context=context, width=128, layers=4, heads=4, hidden=512)
    p, log, secs = train(cfg, data, valid, a.steps, batch, 3e-3, 3, label='facts')
    exposed = [dict(p, count=p['count'] * FACT_PASSES) for p in people]
    meta = {'trained': time.strftime('%Y-%m-%d'), 'steps': a.steps, 'log': log, 'seconds': round(secs), 'people': exposed, 'towns': TOWNS, 'trades': TRADES, 'passes': FACT_PASSES}
    back = export(os.path.join(ROOT, 'public/models/facts.bin'), p, cfg, None, meta)
    cases = [list(char_ids('Q: Where does ' + people[i]['name'] + ' live?\nA:')) for i in (0, 300, 450)]
    json.dump({'logits': fixture(back, cfg, [list(map(int, c)) for c in cases])}, open(os.path.join(ROOT, '__tests__/language-models/fixtures/facts.json'), 'w'), indent=1)


# ---------------------------------------------------------------- adding with and without working

def sum_line(r, working):
    k = r.randint(2, 7)
    xs = [r.randint(1, 99) for _ in range(k)]
    q = 'Q ' + ' '.join(map(str, xs)) + '\n'  # '+' is not in the alphabet; spaces separate the numbers
    totals, s = [], 0
    for x in xs:
        s += x
        totals.append(s)
    w = 'W ' + ' '.join(map(str, totals[1:])) + '\n' if working else ''
    return q + w + f'A {s}\n'


def cmd_sums(a):
    for working in (False, True):
        r = random.Random(11 if working else 13)
        text = ''.join(sum_line(r, working) for _ in range(250_000))
        vr = random.Random(99)
        vtext = ''.join(sum_line(vr, working) for _ in range(5_000))
        cfg = dict(CHARS, context=64, width=64, layers=3, heads=4, hidden=256)
        name = 'sums-working' if working else 'sums-direct'
        p, log, secs = train(cfg, char_ids(text), char_ids(vtext), a.steps, 64, 3e-3, 5, label=name)
        export(os.path.join(ROOT, f'public/models/{name}.bin'), p, cfg, None, {'trained': time.strftime('%Y-%m-%d'), 'steps': a.steps, 'log': log, 'seconds': round(secs)})


# ---------------------------------------------------------------- asking a tool

DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
TOOL_QUESTIONS = {'add': 'Q: What is {} plus {}?\n', 'times': 'Q: What is {} times {}?\n'}


def tool_number(r):
    return r.randint(1, 10 ** r.randint(1, 3) - 1) if r.random() < 0.5 else r.randint(100, 999)


def tool_line(r):
    """One worked question. Sums and products are answered by writing a CALL line, reading the RESULT line that follows
    it and copying the result; the day after a given day is answered directly. In a tenth of the calls the result line
    is an arbitrary number, so the model learns to read the result rather than to work it out."""
    if r.random() < 0.25:
        d = r.randrange(7)
        return f'Q: What day comes after {DAYS[d]}?\nA: {DAYS[(d + 1) % 7]}.\n'
    tool = r.choice(('add', 'times'))
    x, y = tool_number(r), tool_number(r)
    z = r.randint(1, 998001) if r.random() < 0.1 else x + y if tool == 'add' else x * y
    return TOOL_QUESTIONS[tool].format(x, y) + f'CALL {tool} {x} {y}\nRESULT {z}\nA: {z}.\n'


def cmd_tool(a):
    text = ''.join(tool_line(random.Random(f'train{i}')) for i in range(150_000))
    vtext = ''.join(tool_line(random.Random(f'valid{i}')) for i in range(4_000))
    cfg = dict(CHARS, context=96, width=96, layers=3, heads=4, hidden=384)
    p, log, secs = train(cfg, char_ids(text), char_ids(vtext), a.steps, 64, 3e-3, 6, label='tool')
    back = export(os.path.join(ROOT, 'public/models/tool.bin'), p, cfg, None, {'trained': time.strftime('%Y-%m-%d'), 'steps': a.steps, 'log': log, 'seconds': round(secs)})
    cases = [list(map(int, char_ids(c))) for c in ('Q: What is 348 plus 97?\n', 'Q: What day comes after Friday?\nA:', 'Q: What is 7 times 12?\nCALL times 7 12\nRESULT 84\nA:')]
    json.dump({'logits': fixture(back, cfg, cases)}, open(os.path.join(ROOT, '__tests__/language-models/fixtures/tool.json'), 'w'), indent=1)


# ---------------------------------------------------------------- copying (induction heads)

COPY_WORDS = 64


def copy_words(tok):
    """The copying model's vocabulary in use: 64 whole words of four or more letters from the story tokenizer."""
    words = [i for i, t in enumerate(tok.tokens) if t.startswith(' ') and len(t) >= 5 and t[1:].isalpha() and t[1:].islower()]
    return words[:COPY_WORDS]


def copy_texts(words, seed, count, length):
    """Texts of `length` tokens: up to 5 random words, then one run of 4 to 12 random words over and over, with 0 to 4
    other random words between copies. Nothing but exact repetition can be predicted, so a model that learns anything
    learns to copy.

    The several copies matter. With only two, a model with learned position vectors can copy by a shortcut: look up the
    position of the one earlier copy, then read the position after it. With several copies the positions blur
    together, and what works is the circuit found in models of ordinary text: mark each word with the word before it,
    then look for the current word's mark (an induction head)."""
    import numpy as np
    r = np.random.default_rng(seed)
    out = []
    for _ in range(count):
        run = r.choice(words, int(r.integers(4, 13)))
        t = [r.choice(words, int(r.integers(0, 6)))]
        while sum(map(len, t)) < length:
            t += [run, r.choice(words, int(r.integers(0, 5)))]
        out.append(np.concatenate(t)[:length])
    return np.stack(out).astype(np.int32)


def cmd_copy(a):
    import mlx.core as mx
    import numpy as np
    merges = json.load(open(os.path.join(a.work, 'merges.json')))
    tok = Tokenizer(merges)
    words = np.array(copy_words(tok))
    batch = 128
    cfg = dict(STORY, context=48, width=64, layers=2, heads=2, hidden=256)
    texts = copy_texts(words, 1, 60_000, cfg['context'] + 1)
    valid = copy_texts(words, 2, 2_000, cfg['context'] + 1)
    # Fixed test: 32 runs of 10 random words, 3 other words, then the run again. The log records the mean loss on the
    # first run (after its first word) and on the repeat (after its first word); the first word of either cannot be
    # predicted.
    r = np.random.default_rng(5)
    X = r.choice(words, (32, 10))
    tests = np.concatenate([X, r.choice(words, (32, 3)), X], axis=1).astype(np.int32)

    def probe(p):
        x, y = mx.array(tests[:, :-1]), mx.array(tests[:, 1:])
        logits = forward(p, cfg, x)
        nll = (mx.logsumexp(logits, axis=-1) - mx.take_along_axis(logits, y[..., None], axis=-1)[..., 0])
        return {'firstCopy': round(nll[:, :9].mean().item(), 4), 'secondCopy': round(nll[:, 13:].mean().item(), 4)}

    p, log, secs = train(cfg, texts, valid, a.steps, batch, 1e-3, a.seed, log_every=50, label='copy', probe=probe)
    meta = {'trained': time.strftime('%Y-%m-%d'), 'steps': a.steps, 'batch': batch, 'log': log, 'seconds': round(secs), 'words': [int(w) for w in words]}
    back = export(os.path.join(a.out or ROOT, 'public/models/copy.bin'), p, cfg, merges, meta)
    if not a.out:
        json.dump({'logits': fixture(back, cfg, [list(map(int, tests[0])), list(map(int, tests[1][:20]))])}, open(os.path.join(ROOT, '__tests__/language-models/fixtures/copy.json'), 'w'), indent=1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('corpus')
    c.add_argument('raw')
    c.add_argument('work')
    for name in ('bpe', 'story', 'sweep', 'facts', 'sums', 'tool', 'copy'):
        s = sub.add_parser(name)
        s.add_argument('work')
        s.add_argument('--steps', type=int, default={'story': 30000, 'sweep': 3000, 'facts': 8000, 'sums': 8000, 'tool': 6000, 'copy': 3000}.get(name, 0))
        if name == 'copy':
            s.add_argument('--seed', type=int, default=3)
            s.add_argument('--out', help='write the weights under this folder instead (to compare seeds)')
    a = ap.parse_args()
    {'corpus': cmd_corpus, 'bpe': cmd_bpe, 'story': cmd_story, 'sweep': cmd_sweep, 'facts': cmd_facts, 'sums': cmd_sums, 'tool': cmd_tool, 'copy': cmd_copy}[a.cmd](a)


if __name__ == '__main__':
    sys.exit(main())
