'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { checkConservation, REACTION_PUZZLES } from '@/lib/particle-physics/conservation';
import { getParticle } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { fillMathText } from '@/lib/math-text';

/**
 * AllowedReactionPuzzle -- A quiz where the user decides whether a
 * shown particle reaction is allowed or forbidden under conservation laws.
 * Predefined puzzles from REACTION_PUZZLES, with animated answer reveals.
 */

const WIDTH = 720;
const HEIGHT = 500;

const TYPE_COLOR: Record<string, string> = {
  quark: PARTICLE_COLORS.quark,
  lepton: PARTICLE_COLORS.lepton,
  gauge_boson: PARTICLE_COLORS.gaugeBoson,
  scalar_boson: PARTICLE_COLORS.higgs,
};

// Extended puzzle set for more variety
const EXTRA_PUZZLES = [
  {
    name: 'Muon Decay',
    reactants: ['muon'],
    products: ['electron', 'muon-neutrino', 'electron-antineutrino'],
    isWeak: true,
    allowed: true,
    explanation: '\u03BC\u207B \u2192 e\u207B + \u03BD\u0304\u2091 + \u03BD_\u03BC via the weak force. All quantum numbers are conserved.',
  },
  {
    name: 'Lepton Number Violation',
    reactants: ['electron'],
    products: ['muon'],
    isWeak: false,
    allowed: false,
    explanation: 'Violates individual lepton family number. Charged lepton flavor is conserved in the Standard Model.',
  },
  {
    name: 'Z Boson Decay',
    reactants: ['z-boson'],
    products: ['electron', 'electron'],
    isWeak: true,
    allowed: false,
    explanation: 'Z\u2070 \u2192 e\u207B e\u207B would violate charge conservation. Z\u2070 decays to a particle-antiparticle pair.',
  },
];

const ALL_PUZZLES = [...REACTION_PUZZLES, ...EXTRA_PUZZLES];

interface PuzzleState {
  index: number;
  answered: boolean;
  userAnswer: boolean | null;    // true = allowed, false = forbidden
  score: number;
  total: number;
  revealProgress: number;        // 0..1 for animation
}

export function AllowedReactionPuzzle() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [state, setState] = useState<PuzzleState>({
    index: 0,
    answered: false,
    userAnswer: null,
    score: 0,
    total: 0,
    revealProgress: 0,
  });

  const [hoverBtn, setHoverBtn] = useState<'allowed' | 'forbidden' | 'next' | null>(null);

  const puzzle = ALL_PUZZLES[state.index % ALL_PUZZLES.length];
  const result = checkConservation(puzzle.reactants, puzzle.products, puzzle.isWeak);

  // Button geometry (in canvas coords)
  const BTN_Y = 240;
  const BTN_W = 150;
  const BTN_H = 42;
  const BTN_GAP = 30;
  const ALLOWED_X = WIDTH / 2 - BTN_W - BTN_GAP / 2;
  const FORBIDDEN_X = WIDTH / 2 + BTN_GAP / 2;
  const NEXT_Y = HEIGHT - 60;
  const NEXT_X = WIDTH / 2 - 60;
  const NEXT_W = 120;
  const NEXT_H = 36;

  const getCanvasCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (WIDTH / rect.width),
        y: (e.clientY - rect.top) * (HEIGHT / rect.height),
      };
    },
    [],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);

      if (!state.answered) {
        // Check "Allowed" button
        if (x >= ALLOWED_X && x <= ALLOWED_X + BTN_W && y >= BTN_Y && y <= BTN_Y + BTN_H) {
          const correct = puzzle.allowed === true;
          setState((s) => ({
            ...s,
            answered: true,
            userAnswer: true,
            score: s.score + (correct ? 1 : 0),
            total: s.total + 1,
            revealProgress: 0,
          }));
          return;
        }
        // Check "Forbidden" button
        if (x >= FORBIDDEN_X && x <= FORBIDDEN_X + BTN_W && y >= BTN_Y && y <= BTN_Y + BTN_H) {
          const correct = puzzle.allowed === false;
          setState((s) => ({
            ...s,
            answered: true,
            userAnswer: false,
            score: s.score + (correct ? 1 : 0),
            total: s.total + 1,
            revealProgress: 0,
          }));
          return;
        }
      } else {
        // Check "Next" button
        if (x >= NEXT_X && x <= NEXT_X + NEXT_W && y >= NEXT_Y && y <= NEXT_Y + NEXT_H) {
          setState((s) => ({
            ...s,
            index: s.index + 1,
            answered: false,
            userAnswer: null,
            revealProgress: 0,
          }));
        }
      }
    },
    [getCanvasCoords, state.answered, puzzle.allowed, ALLOWED_X, FORBIDDEN_X, BTN_Y, BTN_W, BTN_H, NEXT_X, NEXT_Y, NEXT_W, NEXT_H],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      if (!state.answered) {
        if (x >= ALLOWED_X && x <= ALLOWED_X + BTN_W && y >= BTN_Y && y <= BTN_Y + BTN_H) {
          setHoverBtn('allowed');
        } else if (x >= FORBIDDEN_X && x <= FORBIDDEN_X + BTN_W && y >= BTN_Y && y <= BTN_Y + BTN_H) {
          setHoverBtn('forbidden');
        } else {
          setHoverBtn(null);
        }
      } else {
        if (x >= NEXT_X && x <= NEXT_X + NEXT_W && y >= NEXT_Y && y <= NEXT_Y + NEXT_H) {
          setHoverBtn('next');
        } else {
          setHoverBtn(null);
        }
      }
    },
    [getCanvasCoords, state.answered, ALLOWED_X, FORBIDDEN_X, BTN_Y, BTN_W, BTN_H, NEXT_X, NEXT_Y, NEXT_W, NEXT_H],
  );

  // Rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;
    let revealT = state.revealProgress;

    const draw = () => {
      t += 0.014;
      if (state.answered && revealT < 1) {
        revealT = Math.min(1, revealT + 0.025);
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title & score
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 16px sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('Is This Reaction Allowed?', 20, 16);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        `Score: ${state.score}/${state.total}  |  Puzzle ${(state.index % ALL_PUZZLES.length) + 1}/${ALL_PUZZLES.length}`,
        WIDTH - 20,
        18,
      );

      // Puzzle name
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'italic 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(puzzle.name, WIDTH / 2, 50);

      // Weak badge
      if (puzzle.isWeak) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
        roundRect(ctx, WIDTH / 2 + 120, 46, 58, 20, 4, true, false);
        ctx.fillStyle = '#a855f7';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('WEAK', WIDTH / 2 + 149, 57);
      }

      // --- Reaction equation ---
      const eqY = 110;

      // Reactants
      const reactantParticles = puzzle.reactants.map((id) => getParticle(id)).filter(Boolean);
      const productParticles = puzzle.products.map((id) => getParticle(id)).filter(Boolean);

      // Calculate total width for centering
      const symbolWidth = 50;
      const plusWidth = 28;
      const arrowWidth = 40;
      const rLen = reactantParticles.length;
      const pLen = productParticles.length;
      const totalEqW =
        rLen * symbolWidth + Math.max(0, rLen - 1) * plusWidth + arrowWidth + pLen * symbolWidth + Math.max(0, pLen - 1) * plusWidth;
      let eqX = (WIDTH - totalEqW) / 2;

      // Draw reactant particles
      for (let i = 0; i < reactantParticles.length; i++) {
        const p = reactantParticles[i]!;
        const color = TYPE_COLOR[p.type] || '#888';
        drawParticleSymbol(ctx, eqX + symbolWidth / 2, eqY, p.symbol, color);
        eqX += symbolWidth;
        if (i < reactantParticles.length - 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', eqX + plusWidth / 2, eqY);
          eqX += plusWidth;
        }
      }

      // Arrow
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('\u2192', eqX + arrowWidth / 2, eqY);
      eqX += arrowWidth;

      // Draw product particles
      for (let i = 0; i < productParticles.length; i++) {
        const p = productParticles[i]!;
        const color = TYPE_COLOR[p.type] || '#888';
        drawParticleSymbol(ctx, eqX + symbolWidth / 2, eqY, p.symbol, color);
        eqX += symbolWidth;
        if (i < productParticles.length - 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', eqX + plusWidth / 2, eqY);
          eqX += plusWidth;
        }
      }

      // Particle names below
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      eqX = (WIDTH - totalEqW) / 2;
      for (let i = 0; i < reactantParticles.length; i++) {
        const p = reactantParticles[i]!;
        ctx.fillText(p.name, eqX + symbolWidth / 2, eqY + 38);
        eqX += symbolWidth + (i < reactantParticles.length - 1 ? plusWidth : 0);
      }
      eqX += arrowWidth;
      for (let i = 0; i < productParticles.length; i++) {
        const p = productParticles[i]!;
        ctx.fillText(p.name, eqX + symbolWidth / 2, eqY + 38);
        eqX += symbolWidth + (i < productParticles.length - 1 ? plusWidth : 0);
      }

      // Horizontal divider
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(60, 180);
      ctx.lineTo(WIDTH - 60, 180);
      ctx.stroke();

      // --- Question / Buttons ---
      if (!state.answered) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Does this reaction conserve all quantum numbers?', WIDTH / 2, 210);

        // Allowed button
        drawButton(
          ctx,
          ALLOWED_X, BTN_Y, BTN_W, BTN_H,
          '\u2714  Allowed',
          '#10b981',
          hoverBtn === 'allowed',
        );

        // Forbidden button
        drawButton(
          ctx,
          FORBIDDEN_X, BTN_Y, BTN_W, BTN_H,
          '\u2718  Forbidden',
          '#ef4444',
          hoverBtn === 'forbidden',
        );
      } else {
        // --- Answer reveal ---
        const correct = state.userAnswer === puzzle.allowed;
        const revealAlpha = Math.min(1, revealT * 2);

        // Verdict banner
        const bannerY = 195;
        const bannerColor = correct ? '#10b981' : '#ef4444';
        const glowA = 0.12 + 0.06 * Math.sin(t * 3);
        ctx.fillStyle = correct
          ? `rgba(16, 185, 129, ${glowA * revealAlpha})`
          : `rgba(239, 68, 68, ${glowA * revealAlpha})`;
        roundRect(ctx, 60, bannerY, WIDTH - 120, 36, 8, true, false);

        ctx.globalAlpha = revealAlpha;
        ctx.fillStyle = bannerColor;
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          correct ? 'Correct!' : 'Incorrect!',
          WIDTH / 2,
          bannerY + 18,
        );
        ctx.globalAlpha = 1;

        // The actual answer
        const ansY = bannerY + 50;
        ctx.globalAlpha = Math.min(1, Math.max(0, revealT * 3 - 0.5));
        ctx.fillStyle = puzzle.allowed ? '#10b981' : '#ef4444';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `This reaction is ${puzzle.allowed ? 'ALLOWED' : 'FORBIDDEN'}`,
          WIDTH / 2,
          ansY,
        );
        ctx.globalAlpha = 1;

        // Explanation
        const expY = ansY + 26;
        ctx.globalAlpha = Math.min(1, Math.max(0, revealT * 3 - 1));
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        wrapText(ctx, puzzle.explanation, WIDTH / 2, expY, WIDTH - 120, 16);
        ctx.globalAlpha = 1;

        // Violated laws (if forbidden)
        if (!puzzle.allowed) {
          const violY = expY + 40;
          ctx.globalAlpha = Math.min(1, Math.max(0, revealT * 3 - 1.5));

          const violations: string[] = [];
          if (!result.charge.conserved) violations.push('Charge');
          if (!result.baryonNumber.conserved) violations.push('Baryon #');
          if (!result.leptonNumber.conserved) violations.push('Lepton #');
          if (!result.strangeness.conserved) violations.push('Strangeness');
          if (!result.charm.conserved) violations.push('Charm');
          if (!result.bottomness.conserved) violations.push('Bottomness');
          if (!result.topness.conserved) violations.push('Topness');

          if (violations.length > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText(`Violated: ${violations.join(', ')}`, WIDTH / 2, violY);
          }
          ctx.globalAlpha = 1;
        }

        // Conservation summary mini-table
        const miniTableY = 360;
        const miniRowH = 20;
        ctx.globalAlpha = Math.min(1, Math.max(0, revealT * 2 - 0.5));

        const keys = ['charge', 'baryonNumber', 'leptonNumber', 'strangeness'] as const;
        const labels = ['Q', 'B', 'L', 'S'];
        const miniColW = 80;
        const miniStartX = WIDTH / 2 - (keys.length * miniColW) / 2;

        // Headers
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = 'bold 10px sans-serif';
        for (let i = 0; i < keys.length; i++) {
          ctx.fillText(labels[i], miniStartX + i * miniColW + miniColW / 2, miniTableY);
        }

        // Before row
        ctx.font = '10px monospace';
        for (let i = 0; i < keys.length; i++) {
          const entry = result[keys[i]];
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillText(
            `${formatNum(entry.before)} \u2192 ${formatNum(entry.after)}`,
            miniStartX + i * miniColW + miniColW / 2,
            miniTableY + miniRowH,
          );
          // Check/X
          ctx.fillStyle = entry.conserved ? '#10b981' : '#ef4444';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(
            entry.conserved ? '\u2714' : '\u2718',
            miniStartX + i * miniColW + miniColW / 2,
            miniTableY + miniRowH * 2,
          );
          ctx.font = '10px monospace';
        }

        ctx.globalAlpha = 1;

        // Next button
        drawButton(ctx, NEXT_X, NEXT_Y, NEXT_W, NEXT_H, 'Next Puzzle \u2192', '#6366f1', hoverBtn === 'next');
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [state, hoverBtn, puzzle, result]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      />
    </div>
  );
}

// --- Drawing helpers ---

function drawParticleSymbol(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  symbol: string,
  color: string,
) {
  // Glow
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 22);
  glow.addColorStop(0, color + '55');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();

  // Circle
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fill();

  // Symbol
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fillMathText(ctx, symbol, x, y);
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  color: string,
  hovered: boolean,
) {
  ctx.fillStyle = color + (hovered ? '4d' : '26');
  ctx.strokeStyle = color + (hovered ? 'cc' : '66');
  ctx.lineWidth = hovered ? 2 : 1;
  roundRect(ctx, x, y, w, h, 8, true, true);

  ctx.fillStyle = color;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: boolean,
  stroke: boolean,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line + word + ' ';
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      fillMathText(ctx, line.trim(), x, ly);
      line = word + ' ';
      ly += lineHeight;
    } else {
      line = test;
    }
  }
  fillMathText(ctx, line.trim(), x, ly);
}

function formatNum(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  const thirds = Math.round(n * 3);
  if (Math.abs(thirds / 3 - n) < 1e-9) {
    if (thirds < 0) return `\u2212${Math.abs(thirds)}/3`;
    return `${thirds}/3`;
  }
  return n.toFixed(2);
}
