'use client';

import React from 'react';
import { INK, label, useCanvas } from '../shared/canvas';
import { hex2 } from './shared';

/**
 * The 256 possible guesses for the byte under attack, as a 16 × 16 grid (row = high hex digit,
 * column = low hex digit), coloured by what the server said, with the server's latest reply and a
 * strip of its recent replies above.
 */

export type GuessMark = 'untried' | 'rejected' | 'checking' | 'false' | 'accepted';

export const REPLY_OK = '#22c55e';
export const REPLY_ERROR = '#ef4444';

const MARK_FILL: Record<GuessMark, string> = {
  untried: '#1e293b',
  rejected: 'rgba(239, 68, 68, 0.55)',
  checking: '#facc15',
  false: '#fb923c',
  accepted: REPLY_OK,
};

export function GuessGrid({
  marks,
  current,
  replies,
  lastReply,
  verifying,
  position,
  queries,
}: {
  marks: GuessMark[];
  current: number | null;
  replies: boolean[];
  lastReply: boolean | null;
  verifying: boolean;
  position: number | null;
  queries: number;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      // The server's answer.
      const reply = lastReply === null ? 'waiting for the first query' : lastReply ? 'padding OK' : 'padding error';
      const colour = lastReply === null ? INK.dim : lastReply ? REPLY_OK : REPLY_ERROR;
      label(ctx, 'server says:', 10, 12, INK.muted);
      label(ctx, reply, 88, 12, colour, 'left', 'bold 13px ui-sans-serif, system-ui, sans-serif');
      // Recent replies, oldest first.
      const tick = Math.min(10, (width - 20) / 48);
      replies.forEach((ok, i) => {
        ctx.fillStyle = ok ? REPLY_OK : REPLY_ERROR;
        ctx.fillRect(10 + i * tick, 26, Math.max(1, tick - 2), 10);
      });
      // The grid of guesses.
      const top = 62;
      const side = Math.max(120, Math.min(width - 20, height - top - 26));
      const cell = side / 16;
      const x0 = Math.round((width - side) / 2);
      label(
        ctx,
        position === null ? 'guesses for the last byte found' : `guesses g for byte ${position}${verifying ? ' (checking a yes)' : ''}`,
        width / 2,
        top - 12,
        INK.text,
        'center',
      );
      for (let g = 0; g < 256; g++) {
        const row = g >> 4;
        const col = g & 15;
        ctx.fillStyle = MARK_FILL[marks[g]];
        ctx.fillRect(x0 + col * cell + 0.5, top + row * cell + 0.5, cell - 1, cell - 1);
      }
      if (current !== null && current < 256) {
        ctx.strokeStyle = INK.changed;
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 + (current & 15) * cell - 1, top + (current >> 4) * cell - 1, cell + 2, cell + 2);
        if (cell >= 16) label(ctx, hex2(current), x0 + (current & 15) * cell + cell / 2, top + (current >> 4) * cell + cell / 2, INK.text, 'center', '9px ui-monospace, SFMono-Regular, Menlo, monospace');
      }
      label(ctx, `00 top left … ff bottom right · ${queries.toLocaleString('en-US')} queries in all`, width / 2, top + side + 14, INK.dim, 'center');
    },
    [marks, current, replies.length, lastReply, verifying, position, queries],
  );
  return (
    <canvas
      ref={ref}
      className="h-[390px] w-full bg-background"
      role="img"
      aria-label="A 16 by 16 grid of the 256 possible guesses for the current byte, red where the server said padding error and green where it said padding OK, with the server's latest reply above."
    />
  );
}
