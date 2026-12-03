'use client';

import React, { useEffect, useState } from 'react';
import { formatBig } from '@/lib/crypto/bigint';
import { toHex } from '@/lib/crypto/bytes';
import { INK, arrow, label, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * Pieces shared by the three "Proving Without Revealing" demos: a Play / Step / Reset clock for
 * protocols, a two-person message ladder drawn on a canvas, and small readouts for hex and numbers.
 */

const SANS = (size: number, bold = false) => `${bold ? 'bold ' : ''}${size}px ui-sans-serif, system-ui, sans-serif`;
const MONO_SMALL = '10px ui-monospace, SFMono-Regular, Menlo, monospace';

/** Longest message the reader may type. */
export const MAX_TEXT = 200;

/** A big number shortened for a canvas caption: 12345678901 → "1234…8901". */
export function short(v: bigint | number | null): string {
  if (v === null) return '—';
  const s = v.toString();
  return s.length <= 10 ? s : `${s.slice(0, 4)}…${s.slice(-4)}`;
}

/** Hex shortened for a caption: the first and last four bytes. */
export function shortHex(bytes: Uint8Array): string {
  const h = toHex(bytes);
  return h.length <= 16 ? h : `${h.slice(0, 8)}…${h.slice(-8)}`;
}

/**
 * Protocol progress t from 0 to `end`, one unit per message. Starts finished, so the whole exchange
 * shows on first paint; Play from the end starts again from the beginning.
 */
export function useSteps(end: number, speed = 0.9) {
  const [t, setT] = useState(end);
  const [running, setRunning] = useState(false);
  useAnimationLoop((dt) => setT((v) => Math.min(end, v + dt * speed)), running);
  useEffect(() => {
    if (running && t >= end) setRunning(false);
  }, [running, t, end]);
  useEffect(() => {
    setT((v) => Math.min(v, end));
  }, [end]);
  return {
    t,
    running,
    done: t >= end,
    toggle: () => {
      if (!running && t >= end) setT(0);
      setRunning((r) => !r);
    },
    step: () => setT((v) => (v >= end ? 0 : Math.min(end, Math.floor(v + 1e-9) + 1))),
    reset: () => {
      setRunning(false);
      setT(0);
    },
    /** Jump to the end without animating (after inputs change). */
    finish: () => {
      setRunning(false);
      setT(end);
    },
    /** Play from the start (after "new round"). */
    replay: () => {
      setT(0);
      setRunning(true);
    },
  };
}

export interface LadderMessage {
  from: 'left' | 'right';
  /** Caption above the arrow; markers like g^r become scripts. */
  text: string;
  /** Value under the arrow (monospace). */
  sub?: string;
  colour: string;
}

export interface LadderPerson {
  name: string;
  colour: string;
  /** Lines under the name: what this person knows. */
  notes?: { text: string; colour: string }[];
}

/** Height in CSS pixels a ladder needs for this many messages and note lines. */
function ladderHeight(messages: number, notes: number, verdict: boolean): number {
  return 46 + notes * 16 + messages * 54 + (verdict ? 48 : 12);
}

/**
 * Two people and the messages between them, drawn top to bottom. Message k is fully drawn once
 * t ≥ k + 1 and flies across while k < t < k + 1. The verdict appears once every message has arrived.
 */
export function Ladder({
  left,
  right,
  messages,
  t,
  verdict,
  ariaLabel,
}: {
  left: LadderPerson;
  right: LadderPerson;
  messages: LadderMessage[];
  t: number;
  verdict?: { text: string; colour: string } | null;
  ariaLabel: string;
}) {
  const noteLines = Math.max(left.notes?.length ?? 0, right.notes?.length ?? 0);
  const height = ladderHeight(messages.length, noteLines, !!verdict);
  const ref = useCanvas(
    (ctx, width) => {
      const xL = Math.max(44, Math.min(110, width * 0.16));
      const xR = width - xL;
      const top = 20;
      label(ctx, left.name, xL, top, left.colour, 'center', SANS(13, true));
      label(ctx, right.name, xR, top, right.colour, 'center', SANS(13, true));
      left.notes?.forEach((n, i) => label(ctx, n.text, xL, top + 18 + i * 16, n.colour, 'center', SANS(10.5)));
      right.notes?.forEach((n, i) => label(ctx, n.text, xR, top + 18 + i * 16, n.colour, 'center', SANS(10.5)));
      const y0 = top + 20 + noteLines * 16;
      const bottom = height - (verdict ? 40 : 6);

      // Lifelines.
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 2;
      for (const x of [xL, xR]) {
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, bottom);
        ctx.stroke();
      }
      ctx.restore();

      messages.forEach((m, k) => {
        const y = y0 + 30 + k * 54;
        const progress = Math.max(0, Math.min(1, t - k));
        if (progress <= 0) return;
        const xFrom = m.from === 'left' ? xL + 6 : xR - 6;
        const xTo = m.from === 'left' ? xR - 6 : xL + 6;
        const eased = progress * progress * (3 - 2 * progress);
        const xNow = xFrom + (xTo - xFrom) * eased;
        arrow(ctx, xFrom, y, xNow - xFrom, 0, m.colour, 2);
        if (progress >= 1) {
          label(ctx, m.text, (xL + xR) / 2, y - 12, m.colour, 'center', SANS(12));
          if (m.sub) label(ctx, m.sub, (xL + xR) / 2, y + 13, INK.dim, 'center', MONO_SMALL);
        } else {
          ctx.save();
          ctx.globalAlpha = 0.5 + 0.5 * eased;
          label(ctx, m.text, xNow, y - 12, m.colour, 'center', SANS(12));
          ctx.restore();
        }
      });

      if (verdict && t >= messages.length) {
        label(ctx, verdict.text, width / 2, height - 20, verdict.colour, 'center', SANS(13, true));
      }
    },
    [left, right, messages, t, verdict, height, noteLines],
  );
  return <canvas ref={ref} className="w-full bg-background" style={{ height }} role="img" aria-label={ariaLabel} />;
}

/** A labelled value on its own line, wrapped rather than cut off. */
export function Field({ name, children }: { name: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="text-xs leading-relaxed">
      <span className="text-muted-foreground">{name} </span>
      {children}
    </div>
  );
}

/** A big number in monospace, wrapped. */
export function Num({ value, colour, max = 60 }: { value: bigint | null; colour?: string; max?: number }) {
  return (
    <span className="break-all font-mono" style={{ color: colour }}>
      {value === null ? '—' : formatBig(value, max)}
    </span>
  );
}

/** Bytes as lower-case hex in monospace, wrapped; characters that differ from `compare` are marked. */
export function Hex({ bytes, colour, compare }: { bytes: Uint8Array; colour?: string; compare?: Uint8Array }) {
  const hex = toHex(bytes);
  if (!compare) {
    return (
      <span className="break-all font-mono" style={{ color: colour }}>
        {hex.length ? hex : '(empty)'}
      </span>
    );
  }
  const other = toHex(compare);
  return (
    <span className="break-all font-mono">
      {hex.split('').map((ch, i) => (
        <span key={i} style={{ color: ch === other[i] ? colour : INK.attack, fontWeight: ch === other[i] ? undefined : 700 }}>
          {ch}
        </span>
      ))}
    </span>
  );
}
