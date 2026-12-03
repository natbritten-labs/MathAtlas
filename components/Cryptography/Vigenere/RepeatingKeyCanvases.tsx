'use client';

import React from 'react';
import { INK, MONO, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { ALPHABET } from './shared';

/** The canvases of The Repeating Key: the Vigenère square, the letter-count profiles and the IoC curve. */

const BOLD_MONO = (px: number) => `bold ${px}px ui-monospace, SFMono-Regular, Menlo, monospace`;

/**
 * The tabula recta: row r (the key letter) is the alphabet shifted by r, so the cell in column p (the
 * plaintext letter) and row k holds the cipher letter p + k mod 26. The current key letter's row and
 * plaintext letter's column are lit, with the cipher letter at their crossing.
 */
export function TabulaRecta({ plain, keyLetter: key }: { plain: number | null; keyLetter: number | null }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const cell = Math.max(8, Math.floor(Math.min(w - 8, h - 8) / 27));
      const size = cell * 27;
      const x0 = Math.floor((w - size) / 2);
      const y0 = Math.floor((h - size) / 2);
      const font = Math.max(7, Math.floor(cell * 0.62));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Lit row and column.
      if (key !== null) {
        ctx.fillStyle = INK.keySoft;
        ctx.fillRect(x0, y0 + (key + 1) * cell, size, cell);
      }
      if (plain !== null) {
        ctx.fillStyle = INK.plainSoft;
        ctx.fillRect(x0 + (plain + 1) * cell, y0, cell, size);
      }
      // Header row (plaintext letters) and column (key letters).
      ctx.font = BOLD_MONO(font);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = i === plain ? INK.plain : 'rgba(56, 189, 248, 0.6)';
        ctx.fillText(ALPHABET[i], x0 + (i + 1.5) * cell, y0 + cell / 2);
        ctx.fillStyle = i === key ? INK.key : 'rgba(251, 191, 36, 0.6)';
        ctx.fillText(ALPHABET[i], x0 + cell / 2, y0 + (i + 1.5) * cell);
      }
      // The body of the square.
      ctx.font = `${font}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      for (let r = 0; r < 26; r++) {
        for (let c = 0; c < 26; c++) {
          const lit = r === key || c === plain;
          ctx.fillStyle = lit ? INK.text : INK.dim;
          ctx.fillText(ALPHABET[(r + c) % 26], x0 + (c + 1.5) * cell, y0 + (r + 1.5) * cell);
        }
      }
      // Grid lines around the headers.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, size, size);
      ctx.beginPath();
      ctx.moveTo(x0 + cell + 0.5, y0);
      ctx.lineTo(x0 + cell + 0.5, y0 + size);
      ctx.moveTo(x0, y0 + cell + 0.5);
      ctx.lineTo(x0 + size, y0 + cell + 0.5);
      ctx.stroke();
      // The crossing.
      if (plain !== null && key !== null) {
        const cx = x0 + (plain + 1) * cell;
        const cy = y0 + (key + 1) * cell;
        ctx.fillStyle = INK.cipher;
        ctx.fillRect(cx - 2, cy - 2, cell + 4, cell + 4);
        ctx.fillStyle = INK.background;
        ctx.font = BOLD_MONO(font + 2);
        ctx.fillText(ALPHABET[(plain + key) % 26], cx + cell / 2, cy + cell / 2 + 0.5);
      }
    },
    [plain, key],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full sm:h-[400px]"
      role="img"
      aria-label={
        plain !== null && key !== null
          ? `The Vigenère square: plaintext letter ${ALPHABET[plain]} along the top, key letter ${ALPHABET[key]} down the side, cipher letter ${ALPHABET[(plain + key) % 26]} where they cross.`
          : 'The Vigenère square: 26 alphabets, each shifted one place further than the one above.'
      }
    />
  );
}

/** Counts sorted from most to least common, as fractions of the total. */
function profile(counts: readonly number[]): number[] {
  const total = counts.reduce((s, c) => s + c, 0);
  if (total === 0) return [];
  return [...counts].sort((a, b) => b - a).map((c) => c / total);
}

/**
 * Letter-count profiles: each text's 26 letter frequencies sorted from commonest to rarest. A Caesar
 * shift only relabels the letters, so its profile is exactly the plaintext's; the Vigenère profile is
 * flatter, closer to the dashed line of 26 equally common letters.
 */
export function FrequencyProfile({ caesarCounts, vigenereCounts }: { caesarCounts: number[]; vigenereCounts: number[] }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const c = profile(caesarCounts);
      const v = profile(vigenereCounts);
      if (c.length === 0) {
        label(ctx, 'No letters to count yet.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const top = Math.max(0.14, Math.ceil(Math.max(c[0], v[0] ?? 0) * 50) / 50);
      const plot = makePlot(w, h, [0, 26], [0, top], { left: 44, right: 10, top: 26, bottom: 36 });
      const yTicks: number[] = [];
      for (let t = 0; t <= top + 1e-9; t += top > 0.3 ? 0.1 : 0.05) yTicks.push(Number(t.toFixed(2)));
      drawAxes(ctx, plot, [], yTicks, {
        xLabel: 'letters, commonest first',
        fmtY: (t) => `${Math.round(t * 100)}%`,
      });
      const bw = plot.width / 26;
      for (let i = 0; i < 26; i++) {
        const value = v[i] ?? 0;
        ctx.fillStyle = INK.cipher;
        const y = plot.y(value);
        ctx.fillRect(plot.x(i) + bw * 0.18, y, bw * 0.64, plot.y(0) - y);
      }
      // The Caesar (= plaintext) profile as a stepped outline.
      const steps: [number, number][] = [];
      for (let i = 0; i < 26; i++) steps.push([i, c[i]], [i + 1, c[i]]);
      drawCurve(ctx, plot, steps, INK.measured, 2);
      drawCurve(ctx, plot, [[0, 1 / 26], [26, 1 / 26]], INK.muted, 1.5, [5, 4]);
      label(ctx, 'Caesar ciphertext', plot.x(2.2), plot.y(c[1]) - 4, INK.measured, 'left');
      label(ctx, 'Vigenère ciphertext', plot.x(26), plot.top - 12, INK.cipher, 'right');
      label(ctx, 'all letters equally common', plot.x(26), plot.y(1 / 26) - 9, INK.muted, 'right');
    },
    [caesarCounts, vigenereCounts],
  );
  return (
    <canvas
      ref={ref}
      className="h-[220px] w-full"
      role="img"
      aria-label="Letter frequencies sorted from commonest to rarest: the Caesar ciphertext keeps the steep English profile, the Vigenère ciphertext is flatter."
    />
  );
}

/**
 * The index of coincidence of the ciphertext for key lengths 1, 2, 3, … (the reader's keyword extended
 * with random letters), with the English and random levels and the current length marked.
 */
export function IoCCurve({
  points,
  current,
  plainIoC,
  randomIoC,
}: {
  points: [number, number][];
  current: number;
  plainIoC: number | null;
  randomIoC: number;
}) {
  const ref = useCanvas(
    (ctx, w, h) => {
      if (points.length === 0 || plainIoC === null) {
        label(ctx, 'The message needs at least two letters.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const xMax = points[points.length - 1][0];
      const hi = Math.max(0.075, plainIoC + 0.006);
      const plot = makePlot(w, h, [1, Math.max(2, xMax)], [0.03, hi], { left: 50, right: 12, top: 14, bottom: 36 });
      const step = xMax > 60 ? 20 : xMax > 24 ? 10 : xMax > 10 ? 5 : 1;
      const xTicks = [1];
      for (let t = step; t <= xMax; t += step) if (t > 1) xTicks.push(t);
      drawAxes(ctx, plot, xTicks, [0.03, 0.04, 0.05, 0.06, 0.07], {
        xLabel: 'keyword length',
        fmtY: (t) => t.toFixed(2),
      });
      drawCurve(ctx, plot, [[1, plainIoC], [xMax, plainIoC]], INK.plain, 1.5, [5, 4]);
      drawCurve(ctx, plot, [[1, randomIoC], [xMax, randomIoC]], INK.muted, 1.5, [5, 4]);
      label(ctx, 'plaintext (and any Caesar shift)', plot.x(xMax), plot.y(plainIoC) - 9, INK.plain, 'right');
      label(ctx, 'random letters, 1/26', plot.x(xMax), plot.y(randomIoC) + 10, INK.muted, 'right');
      drawCurve(ctx, plot, points, INK.cipher, 2);
      const here = points.find((p) => p[0] === current);
      if (here) {
        disc(ctx, plot.x(here[0]), plot.y(here[1]), 5, INK.key);
        label(ctx, `length ${current}`, plot.x(here[0]) + 8, plot.y(here[1]) - 10, INK.key, 'left', MONO);
      } else if (current > xMax) {
        label(ctx, `length ${current} is off the right of the chart`, plot.x(xMax), plot.top + 10, INK.key, 'right');
      }
    },
    [points, current, plainIoC, randomIoC],
  );
  return (
    <canvas
      ref={ref}
      className="h-[200px] w-full"
      role="img"
      aria-label="The index of coincidence of the Vigenère ciphertext falls from the English level towards the random level as the keyword gets longer."
    />
  );
}
