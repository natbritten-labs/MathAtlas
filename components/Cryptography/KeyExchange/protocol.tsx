'use client';

import { useEffect, useState } from 'react';
import { ALICE, BOB, EVE, INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * The protocol diagram shared by both tabs of "Mixing in Public". Progress t runs from 0 to 3:
 *  0      each picks a secret (the public base is already agreed);
 *  0 → 1  each mixes the base with their secret;
 *  1 → 2  the two mixtures cross the public channel, where Eve copies them;
 *  2 → 3  each mixes what arrived with their own secret, and both get the same result.
 */

export const PROTOCOL_END = 3;

export const STAGE_TEXT = [
  'Each picks a secret; the base is public.',
  'Each mixes the base with their own secret.',
  'They swap mixtures over the public channel. Eve copies both.',
  'Each mixes in their own secret again: both end with the same result.',
];

export function stageIndex(t: number): number {
  if (t <= 0) return 0;
  if (t >= PROTOCOL_END) return 3;
  return Math.min(3, Math.ceil(t - 1e-9));
}

/** Play / Step / Reset for the protocol; starts finished so the result shows on first paint. */
export function useProtocol(speed = 0.55) {
  const [t, setT] = useState(PROTOCOL_END);
  const [running, setRunning] = useState(false);
  useAnimationLoop((dt) => setT((v) => Math.min(PROTOCOL_END, v + dt * speed)), running);
  useEffect(() => {
    if (running && t >= PROTOCOL_END) setRunning(false);
  }, [running, t]);
  return {
    t,
    running,
    toggle: () => {
      if (!running && t >= PROTOCOL_END) setT(0);
      setRunning((r) => !r);
    },
    step: () => setT((v) => (v >= PROTOCOL_END ? 0 : Math.floor(v + 1e-9) + 1)),
    reset: () => {
      setRunning(false);
      setT(0);
    },
    restart: () => {
      setRunning(false);
      setT(PROTOCOL_END);
    },
  };
}

export interface Token {
  /** Fill colour (a paint colour, or the panel colour for a number). */
  fill: string;
  /** Ring colour: what kind of value it is (secret, public, key, attack). */
  ring: string;
  /** Short text inside the disc (a letter), may be empty. */
  inner?: string;
  /** Short caption under the disc; markers like g^a become scripts. */
  caption: string;
  /** Second caption line, e.g. a shortened value. */
  sub?: string;
}

export interface ProtocolTokens {
  base: Token;
  aliceSecret: Token;
  bobSecret: Token;
  aliceSends: Token;
  bobSends: Token;
  aliceFinal: Token;
  bobFinal: Token;
  eveGuess: Token;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);

function drawToken(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, token: Token, alpha = 1, captionBelow = true) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  disc(ctx, x, y, r + 2.5, token.ring);
  disc(ctx, x, y, r, token.fill);
  if (token.inner) label(ctx, token.inner, x, y, INK.text, 'center', 'bold 13px ui-sans-serif, system-ui, sans-serif');
  if (captionBelow) {
    label(ctx, token.caption, x, y + r + 12, token.ring, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    if (token.sub) label(ctx, token.sub, x, y + r + 25, INK.dim, 'center', '10px ui-monospace, SFMono-Regular, Menlo, monospace');
  }
  ctx.restore();
}

/** The diagram: Alice on one side, Bob on the other, the public channel between them and Eve below it. */
export function ProtocolCanvas({ tokens, t, ariaLabel }: { tokens: ProtocolTokens; t: number; ariaLabel: string }) {
  const ref = useCanvas(
    (ctx, width) => {
      const r = width < 420 ? 14 : 17;
      const xA = Math.max(52, width * 0.15);
      const xB = width - xA;
      const xC = width / 2;
      const yHead = 18;
      const yS = 60;
      const yM = 142;
      const yCh = 212;
      const yR = 212;
      const yF = 338;
      const yEve = 290;

      // Column headings.
      label(ctx, ALICE.name, xA, yHead, ALICE.colour, 'center', 'bold 13px ui-sans-serif, system-ui, sans-serif');
      label(ctx, BOB.name, xB, yHead, BOB.colour, 'center', 'bold 13px ui-sans-serif, system-ui, sans-serif');
      label(ctx, 'public', xC, yHead, INK.public, 'center', 'bold 12px ui-sans-serif, system-ui, sans-serif');

      // The public channel.
      ctx.save();
      ctx.fillStyle = 'rgba(52, 211, 153, 0.07)';
      ctx.fillRect(0, yCh - 26, width, 52);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, yCh - 26);
      ctx.lineTo(width, yCh - 26);
      ctx.moveTo(0, yCh + 26);
      ctx.lineTo(width, yCh + 26);
      ctx.stroke();
      ctx.restore();
      label(ctx, 'public channel', xC, yCh - 34, INK.public, 'center', '10px ui-sans-serif, system-ui, sans-serif');

      // Eve, listening under the channel.
      label(ctx, EVE.name, xC, yEve - 28, EVE.colour, 'center', 'bold 13px ui-sans-serif, system-ui, sans-serif');
      ctx.save();
      ctx.strokeStyle = EVE.colour;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(xC, yCh + 26);
      ctx.lineTo(xC, yEve - 38);
      ctx.stroke();
      ctx.restore();

      // Stage 0: the base and the secrets.
      drawToken(ctx, xC, yS, r, tokens.base);
      drawToken(ctx, xA, yS, r, tokens.aliceSecret);
      drawToken(ctx, xB, yS, r, tokens.bobSecret);

      // Stage 1: mixing.
      const mixAlpha = ease(clamp01(t));
      if (mixAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = mixAlpha * 0.8;
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.muted;
        ctx.beginPath();
        ctx.moveTo(xC - r - 4, yS + 6);
        ctx.lineTo(xA + r + 6, yM - 6);
        ctx.moveTo(xC + r + 4, yS + 6);
        ctx.lineTo(xB - r - 6, yM - 6);
        ctx.stroke();
        ctx.restore();
      }
      drawToken(ctx, xA, yM, r, tokens.aliceSends, mixAlpha);
      drawToken(ctx, xB, yM, r, tokens.bobSends, mixAlpha);

      // Stage 2: the mixtures cross the channel on two lanes.
      if (t > 1) {
        const s = ease(clamp01(t - 1));
        const lane = 9 * Math.sin(Math.PI * s);
        const ax = xA + (xB - xA) * s;
        const bx = xB + (xA - xB) * s;
        const ay = s < 0.15 ? yM + (yR - yM) * (s / 0.15) : yR - lane;
        const by = s < 0.15 ? yM + (yR - yM) * (s / 0.15) : yR + lane;
        drawToken(ctx, ax, ay, r * 0.85, tokens.aliceSends, 1, s >= 1);
        drawToken(ctx, bx, by, r * 0.85, tokens.bobSends, 1, s >= 1);
        // Eve copies each as it passes her.
        if (s >= 0.5) {
          drawToken(ctx, xC - r * 1.6, yEve, r * 0.7, { ...tokens.aliceSends, caption: '', sub: undefined }, 1, false);
          drawToken(ctx, xC + r * 1.6, yEve, r * 0.7, { ...tokens.bobSends, caption: '', sub: undefined }, 1, false);
          label(ctx, 'copies', xC, yEve + r + 6, INK.dim, 'center', '10px ui-sans-serif, system-ui, sans-serif');
        }
      }

      // Stage 3: each combines what arrived with their own secret.
      const finalAlpha = ease(clamp01(t - 2));
      if (finalAlpha > 0) {
        // The arrived mixture and the own secret both feed the result.
        ctx.save();
        ctx.globalAlpha = finalAlpha * 0.7;
        arrow(ctx, xA, yR + r + 30, 0, yF - yR - 2 * r - 36, INK.muted, 1.2);
        arrow(ctx, xB, yR + r + 30, 0, yF - yR - 2 * r - 36, INK.muted, 1.2);
        ctx.restore();
      }
      drawToken(ctx, xA, yF, r * 1.1, tokens.aliceFinal, finalAlpha);
      drawToken(ctx, xB, yF, r * 1.1, tokens.bobFinal, finalAlpha);
      if (t >= PROTOCOL_END) {
        drawToken(ctx, xC, yF + 4, r * 0.8, tokens.eveGuess, 1);
      }
    },
    [tokens, t],
  );
  return <canvas ref={ref} className="h-[400px] w-full bg-background" role="img" aria-label={ariaLabel} />;
}
