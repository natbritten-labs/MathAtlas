'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  allBinaryWords,
  hammingDistance,
  minimumDistance,
  nearestCodeword,
} from '@/lib/information-theory/codes';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const CANVAS_W = 560;
const CANVAS_H = 380;

// Two toy codes: the 3-bit repetition code (codewords 000 and 111, d_min=3,
// can correct 1 error) and a degenerate 3-bit code (codewords 000 and 100,
// d_min=1, cannot correct any errors). Switching between them shows how
// minimum distance controls correctability.
const CODES: { key: string; label: string; codewords: number[][]; n: number; description: string }[] = [
  {
    key: 'rep3',
    label: '3-bit repetition (000, 111)',
    codewords: [
      [0, 0, 0],
      [1, 1, 1],
    ],
    n: 3,
    description:
      'd_min = 3, so this code corrects 1 error. Each sphere has radius 1 — every received word lies in exactly one sphere.',
  },
  {
    key: 'cw2',
    label: 'Two close codewords (000, 100)',
    codewords: [
      [0, 0, 0],
      [1, 0, 0],
    ],
    n: 3,
    description:
      'd_min = 1. Spheres of radius 0 only — even a single error cannot be corrected because every codeword is adjacent to the other.',
  },
  {
    key: 'rep5',
    label: '3-bit even-weight code (000, 110, 101, 011)',
    codewords: [
      [0, 0, 0],
      [1, 1, 0],
      [1, 0, 1],
      [0, 1, 1],
    ],
    n: 3,
    description:
      'd_min = 2. This even-weight code can detect a single error but cannot correct it — every non-codeword is adjacent to at least two codewords.',
  },
];

// 3-cube vertex positions in 3D (unit cube), then a 2D projection.
function project(v: [number, number, number], rotY: number, rotX: number) {
  // Center at origin so rotation looks natural.
  const x = v[0] - 0.5;
  const y = v[1] - 0.5;
  const z = v[2] - 0.5;
  // Rotate around Y, then around X.
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const cx2 = Math.cos(rotX);
  const sx2 = Math.sin(rotX);
  const y1 = y * cx2 - z1 * sx2;
  const z2 = y * sx2 + z1 * cx2;
  // Simple perspective.
  const persp = 1 / (1.6 - z2);
  return { x: x1 * persp, y: y1 * persp, z: z2 };
}

// Decode a sphere color based on which codeword index "owns" the word.
const SPHERE_COLORS = [
  { ring: '#fbbf24', fill: 'rgba(251,191,36,0.18)', text: '#fde68a' }, // amber
  { ring: '#22d3ee', fill: 'rgba(34,211,238,0.18)', text: '#a5f3fc' },  // cyan
  { ring: '#a78bfa', fill: 'rgba(167,139,250,0.18)', text: '#ddd6fe' }, // purple
  { ring: '#34d399', fill: 'rgba(52,211,153,0.18)', text: '#bbf7d0' },  // emerald
];

export function DecodingSpheresVisualization({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [codeKey, setCodeKey] = useState('rep3');
  const [received, setReceived] = useState<number[]>([0, 1, 0]);
  const code = useMemo(() => CODES.find((c) => c.key === codeKey)!, [codeKey]);
  const dMin = useMemo(() => minimumDistance(code.codewords), [code]);
  const t = Math.floor((dMin - 1) / 2); // correction radius
  const allWords = useMemo(() => allBinaryWords(code.n), [code]);
  const decoded = useMemo(
    () => nearestCodeword(received, code.codewords),
    [received, code]
  );

  // For each binary word, find which codeword owns it (nearest neighbor).
  // Ties get assigned to the lower-index codeword by convention.
  const ownership = useMemo(() => {
    const m = new Map<string, { cwIndex: number; dist: number }>();
    for (const w of allWords) {
      const { index, distance } = nearestCodeword(w, code.codewords);
      m.set(w.join(''), { cwIndex: index, dist: distance });
    }
    return m;
  }, [allWords, code]);

  // Auto-rotate the cube slowly for depth perception.
  const [angle, setAngle] = useState(0);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setAngle((a) => a + dt * 0.25);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const cx = CANVAS_W / 2;
    const cy = CANVAS_H / 2 + 10;
    const scale = 130;

    // Project all 8 vertices of the 3-cube.
    const verts = allWords.map((w) => {
      const proj = project(w as unknown as [number, number, number], angle, 0.42);
      const sx = cx + proj.x * scale;
      const sy = cy - proj.y * scale;
      return { word: w, sx, sy, z: proj.z };
    });

    // Sort vertices by z so back ones draw first.
    const sorted = verts
      .map((v, i) => ({ ...v, originalIndex: i }))
      .sort((a, b) => a.z - b.z);

    // Draw cube edges (between vertices that differ in exactly one bit).
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        if (hammingDistance(verts[i].word, verts[j].word) === 1) {
          ctx.beginPath();
          ctx.moveTo(verts[i].sx, verts[i].sy);
          ctx.lineTo(verts[j].sx, verts[j].sy);
          ctx.stroke();
        }
      }
    }

    // Draw decoding-sphere fills first (back-most layer per codeword).
    if (t >= 1) {
      for (let cwI = 0; cwI < code.codewords.length; cwI++) {
        const cw = code.codewords[cwI];
        const cwIdx = allWords.findIndex((w) => w.join('') === cw.join(''));
        const cwVert = verts[cwIdx];
        const colors = SPHERE_COLORS[cwI % SPHERE_COLORS.length];
        // Approximate the sphere by a translucent disk of radius proportional
        // to t plus a small fudge for visual clarity.
        ctx.beginPath();
        ctx.arc(cwVert.sx, cwVert.sy, scale * 0.6 * t, 0, Math.PI * 2);
        ctx.fillStyle = colors.fill;
        ctx.fill();
        ctx.strokeStyle = colors.ring;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw vertices, color-coded by ownership; codewords are larger filled dots.
    for (const v of sorted) {
      const own = ownership.get(v.word.join(''));
      const cwI = own ? own.cwIndex : 0;
      const colors = SPHERE_COLORS[cwI % SPHERE_COLORS.length];
      const isCodeword = code.codewords.some((cw) => cw.join('') === v.word.join(''));
      const isReceived = received.join('') === v.word.join('');

      ctx.beginPath();
      ctx.arc(v.sx, v.sy, isCodeword ? 11 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isCodeword ? colors.ring : '#1e293b';
      ctx.fill();
      ctx.strokeStyle = isReceived ? '#ef4444' : isCodeword ? '#fff' : colors.ring;
      ctx.lineWidth = isReceived ? 3 : 1.5;
      ctx.stroke();

      // Label
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = isCodeword ? '#0a0a1a' : colors.text;
      const label = v.word.join('');
      const lw = ctx.measureText(label).width;
      if (isCodeword) {
        ctx.fillText(label, v.sx - lw / 2, v.sy + 4);
      } else {
        ctx.fillStyle = isReceived ? '#fca5a5' : colors.text;
        ctx.fillText(label, v.sx + 12, v.sy + 4);
      }
    }

    // Header
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 13px ui-monospace, monospace';
    fillMathText(ctx, `${code.label} • d_min = ${dMin} • corrects ${t} error${t === 1 ? '' : 's'}`,
      16,
      22
    );
  }, [code, dMin, t, allWords, ownership, received, angle]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Reset received word when code changes (default to first non-codeword).
  useEffect(() => {
    const candidate = allWords.find(
      (w) => !code.codewords.some((cw) => cw.join('') === w.join(''))
    );
    setReceived(candidate ?? allWords[0]);
  }, [code, allWords]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {CODES.map((c) => (
          <ToggleButton
            pressed={codeKey === c.key}
            onPressedChange={() => setCodeKey(c.key)}
            key={c.key}
          >
            {c.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap gap-2 items-center">
        <span className="text-xs text-gray-400">received word:</span>
        {allWords.map((w) => {
          const wStr = w.join('');
          const own = ownership.get(wStr)!;
          const colors = SPHERE_COLORS[own.cwIndex % SPHERE_COLORS.length];
          const isReceived = received.join('') === wStr;
          return (
            <button
              key={wStr}
              onClick={() => setReceived(w)}
              className={`px-2 py-1 text-xs font-mono rounded-md border transition-colors`}
              style={{
                background: isReceived ? colors.ring : '#1e293b',
                borderColor: colors.ring,
                color: isReceived ? '#0a0a1a' : colors.text,
              }}
            >
              {wStr}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">d<sub>min</sub></div>
          <div className="font-mono text-amber-300 text-base">{dMin}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">corrects</div>
          <div className="font-mono text-gray-300 text-base">{t}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">decodes to</div>
          <div className="font-mono text-emerald-300 text-base">
            {code.codewords[decoded.index].join('')}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">distance</div>
          <div className="font-mono text-gray-300 text-base">{decoded.distance}</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        <MathText>{code.description}</MathText> The cube shows every binary word of length 3.
        Codewords are large filled dots; non-codewords are color-coded by which
        codeword they decode to. The dashed circles are the decoding spheres of
        radius t = ⌊(d<sub>min</sub> − 1)/2⌋. Click any vertex to choose a received
        word — the decoder maps it to the nearest codeword by Hamming distance.
      </p>
    </div>
  );
}
