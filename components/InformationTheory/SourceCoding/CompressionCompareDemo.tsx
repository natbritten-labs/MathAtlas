'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  averageCodeLength,
  buildHuffman,
  encodeStream,
  fixedLengthBits,
} from '@/lib/information-theory/huffman';
import { entropy, letterFrequencies } from '@/lib/information-theory/entropy';
import { ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 720;
const CANVAS_H = 220;

const SAMPLES: { key: string; label: string; text: string }[] = [
  {
    key: 'english',
    label: 'English prose',
    text:
      'IT IS A TRUTH UNIVERSALLY ACKNOWLEDGED THAT A SINGLE MAN IN POSSESSION OF A GOOD FORTUNE MUST BE IN WANT OF A WIFE HOWEVER LITTLE KNOWN THE FEELINGS OR VIEWS OF SUCH A MAN MAY BE ON HIS FIRST ENTERING A NEIGHBOURHOOD THIS TRUTH IS SO WELL FIXED IN THE MINDS OF THE SURROUNDING FAMILIES',
  },
  {
    key: 'shannon',
    label: 'Shannon (technical)',
    text:
      'THE FUNDAMENTAL PROBLEM OF COMMUNICATION IS THAT OF REPRODUCING AT ONE POINT EITHER EXACTLY OR APPROXIMATELY A MESSAGE SELECTED AT ANOTHER POINT FREQUENTLY THE MESSAGES HAVE MEANING SEMANTIC ASPECTS ARE IRRELEVANT TO THE ENGINEERING PROBLEM',
  },
  {
    key: 'all-as',
    label: 'All A',
    text: 'A'.repeat(200),
  },
  {
    key: 'two-letters',
    label: 'A and B (50/50)',
    text: 'AB'.repeat(100),
  },
  {
    key: 'skewed-ab',
    label: 'A heavy / B rare',
    text: 'A'.repeat(180) + 'B'.repeat(20),
  },
];

interface Bar {
  label: string;
  bits: number;
  color: string;
  sub?: string;
}

export function CompressionCompareDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sampleKey, setSampleKey] = useState('english');
  const [customText, setCustomText] = useState('');
  const sample = SAMPLES.find((s) => s.key === sampleKey);
  const text = sampleKey === 'custom' ? customText.toUpperCase() : (sample?.text ?? '');

  // Letter probabilities & symbol set
  const probs = useMemo(() => letterFrequencies(text), [text]);
  const presentSymbols = useMemo(() => {
    const out: { symbol: string; prob: number }[] = [];
    for (let i = 0; i < 26; i++) {
      if (probs[i] > 0) out.push({ symbol: String.fromCharCode(65 + i), prob: probs[i] });
    }
    return out;
  }, [probs]);

  // Counts of each present letter
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const ch of text) {
      const cc = ch.toUpperCase().charCodeAt(0);
      const idx = cc - 65;
      if (idx >= 0 && idx < 26) {
        const s = String.fromCharCode(cc);
        c[s] = (c[s] ?? 0) + 1;
      }
    }
    return c;
  }, [text]);

  const totalChars = useMemo(
    () => Object.values(counts).reduce((s, v) => s + v, 0),
    [counts]
  );
  const k = presentSymbols.length;

  const huffman = useMemo(() => buildHuffman(presentSymbols), [presentSymbols]);
  const codes = huffman.codes;

  const fixedBitsPerSymbol = fixedLengthBits(Math.max(2, k));
  const huffmanBits = useMemo(() => {
    let total = 0;
    for (const sym of Object.keys(counts)) {
      const code = codes[sym];
      if (code) total += code.length * counts[sym];
    }
    return total;
  }, [codes, counts]);
  const fixedBits = totalChars * fixedBitsPerSymbol;
  const H = useMemo(() => entropy(probs, 'bits'), [probs]);
  const entropyBits = totalChars * H;

  const L = useMemo(() => averageCodeLength(codes, presentSymbols), [codes, presentSymbols]);

  const bars = useMemo<Bar[]>(
    () => [
      {
        label: 'Fixed-length',
        bits: fixedBits,
        color: '#64748b',
        sub: `${fixedBitsPerSymbol} bits/symbol × ${totalChars}`,
      },
      {
        label: 'Huffman',
        bits: huffmanBits,
        color: '#fb923c',
        sub: `L ≈ ${L.toFixed(3)} bits/symbol`,
      },
      {
        label: 'Entropy bound',
        bits: entropyBits,
        color: '#fbbf24',
        sub: `H ≈ ${H.toFixed(3)} bits/symbol`,
      },
    ],
    [fixedBits, fixedBitsPerSymbol, totalChars, huffmanBits, L, entropyBits, H]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const padL = 130;
    const padR = 24;
    const padT = 24;
    const padB = 24;
    const plotW = CANVAS_W - padL - padR;
    const plotH = CANVAS_H - padT - padB;
    const barH = plotH / bars.length;
    const maxBits = Math.max(1, fixedBits);

    bars.forEach((bar, i) => {
      const y = padT + i * barH + barH * 0.18;
      const h = barH * 0.64;
      const w = (bar.bits / maxBits) * plotW;
      ctx.fillStyle = bar.color;
      ctx.fillRect(padL, y, w, h);
      ctx.strokeStyle = bar.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, y, plotW, h);
      // Label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(bar.label, padL - 8, y + h / 2 + 4);
      // Sub
      ctx.fillStyle = '#64748b';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(bar.sub ?? '', padL - 8, y + h / 2 + 18);
      // Bits at end of bar
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`${bar.bits.toFixed(0)} bits`, padL + w + 6, y + h / 2 + 4);
    });

    ctx.textAlign = 'left';
  }, [bars, fixedBits]);

  useEffect(() => {
    draw();
  }, [draw]);

  const huffmanRatio = fixedBits > 0 ? huffmanBits / fixedBits : 0;
  const entropyRatio = fixedBits > 0 ? entropyBits / fixedBits : 0;
  const slack = huffmanBits - entropyBits;

  // Encoded preview: first ~80 bits
  const encodedSample = useMemo(() => {
    const stream = text
      .toUpperCase()
      .split('')
      .filter((c) => c.charCodeAt(0) >= 65 && c.charCodeAt(0) <= 90);
    const bits = encodeStream(stream.slice(0, 30), codes);
    return bits;
  }, [text, codes]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {SAMPLES.map((s) => (
          <ToggleButton
            pressed={sampleKey === s.key}
            onPressedChange={() => setSampleKey(s.key)}
            tone="orange"
            key={s.key}
          >
            {s.label}
          </ToggleButton>
        ))}
        <ToggleButton
          pressed={sampleKey === 'custom'}
          onPressedChange={() => setSampleKey('custom')}
          tone="orange"
        >
          Your text
        </ToggleButton>
      </div>

      {sampleKey === 'custom' ? (
        <textarea
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Type or paste any text… (letters only are counted)"
          className="w-full h-20 mb-3 text-xs bg-gray-800 border border-gray-700 rounded-md p-2 text-gray-200 font-mono resize-none focus:outline-none focus:border-orange-500"
        />
      ) : (
        <p className="text-xs text-gray-400 mb-3 italic line-clamp-3">{sample?.text}</p>
      )}

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Symbols (k)</div>
          <div className="font-mono text-gray-300 text-base">{k}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Length (chars)</div>
          <div className="font-mono text-gray-300 text-base">{totalChars}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Huffman / fixed</div>
          <div className="font-mono text-orange-300 text-base">{(huffmanRatio * 100).toFixed(1)}%</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Slack L − H</div>
          <div className="font-mono text-gray-300 text-base">{slack.toFixed(1)} bits</div>
        </div>
      </div>

      {/* Code table — show only if there are at most 10 symbols, to keep readable */}
      {k > 0 && k <= 12 && (
        <div className="mt-4 bg-gray-800 rounded-md p-3">
          <div className="text-[10px] uppercase text-gray-400 mb-2">Codebook</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 font-mono text-xs">
            {presentSymbols.map((sp) => (
              <div key={sp.symbol} className="flex justify-between">
                <span className="text-orange-300">
                  {sp.symbol}{' '}
                  <span className="text-gray-500">({(sp.prob * 100).toFixed(1)}%)</span>
                </span>
                <span className="text-gray-200">{codes[sp.symbol]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {encodedSample.length > 0 && (
        <div className="mt-4 bg-gray-800 rounded-md p-3">
          <div className="text-[10px] uppercase text-gray-400 mb-1">First 30 symbols, Huffman-encoded</div>
          <div className="font-mono text-[11px] text-orange-200 break-all leading-relaxed">
            {encodedSample}
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Three encodings of the same stream. The fixed-length code wastes bits whenever
        the distribution is non-uniform. Huffman shrinks toward the entropy lower bound
        (Shannon&apos;s theorem); the gap L − H stays under one bit. With a single repeated
        symbol the entropy is zero and Huffman degenerates to a useless 1-bit code — the
        only case where block coding can do meaningfully better. Compression efficiency
        equals {(entropyRatio > 0 ? (entropyRatio * 100).toFixed(1) : '0')}% of fixed.
      </p>
    </div>
  );
}
