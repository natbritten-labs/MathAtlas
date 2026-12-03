'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { checkConservation } from '@/lib/particle-physics/conservation';
import { getParticle } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { fillMathText } from '@/lib/math-text';

/**
 * ReactionBalancer -- Fill-in-the-blank reaction equations.
 * One particle is hidden ("?") and the user must select the correct
 * particle from multiple-choice options based on conservation laws.
 */

const WIDTH = 720;
const HEIGHT = 520;

const TYPE_COLOR: Record<string, string> = {
  quark: PARTICLE_COLORS.quark,
  lepton: PARTICLE_COLORS.lepton,
  gauge_boson: PARTICLE_COLORS.gaugeBoson,
  scalar_boson: PARTICLE_COLORS.higgs,
};

interface Puzzle {
  name: string;
  reactants: string[];
  products: string[];
  missingIndex: number;       // index in products where "?" sits
  missingSide: 'product';     // which side the blank is on
  answer: string;             // correct particle ID
  options: string[];          // multiple-choice particle IDs
  hint: string;               // which conservation laws are key
}

const PUZZLES: Puzzle[] = [
  {
    name: 'Beta Decay',
    reactants: ['down'],
    products: ['up', 'electron', 'electron-antineutrino'],
    missingIndex: 2,
    missingSide: 'product',
    answer: 'electron-antineutrino',
    options: ['electron-antineutrino', 'electron-neutrino', 'muon-neutrino', 'photon'],
    hint: 'Lepton number must be conserved.',
  },
  {
    name: 'Pair Annihilation',
    reactants: ['electron', 'positron'],
    products: ['photon', 'photon'],
    missingIndex: 1,
    missingSide: 'product',
    answer: 'photon',
    options: ['photon', 'gluon', 'z-boson', 'electron'],
    hint: 'Charge and lepton number must vanish in the products.',
  },
  {
    name: 'W Boson Decay (leptonic)',
    reactants: ['w-boson'],
    products: ['positron', 'electron-neutrino'],
    missingIndex: 0,
    missingSide: 'product',
    answer: 'positron',
    options: ['positron', 'electron', 'muon', 'down'],
    hint: 'Charge conservation: W has charge +1.',
  },
  {
    name: 'Higgs Decay (diphoton)',
    reactants: ['higgs'],
    products: ['photon', 'photon'],
    missingIndex: 0,
    missingSide: 'product',
    answer: 'photon',
    options: ['photon', 'gluon', 'electron', 'w-boson'],
    hint: 'The Higgs has zero charge, zero baryon and lepton number.',
  },
  {
    name: 'Z Boson Decay',
    reactants: ['z-boson'],
    products: ['electron', 'positron'],
    missingIndex: 1,
    missingSide: 'product',
    answer: 'positron',
    options: ['positron', 'electron', 'tau-neutrino', 'photon'],
    hint: 'Z is neutral -- products must have zero total charge and lepton number.',
  },
  {
    name: 'Strange Quark Decay',
    reactants: ['strange'],
    products: ['up', 'electron', 'electron-antineutrino'],
    missingIndex: 0,
    missingSide: 'product',
    answer: 'up',
    options: ['up', 'down', 'charm', 'photon'],
    hint: 'Baryon number must be conserved (1/3 on each side).',
  },
  {
    name: 'Top Quark Decay',
    reactants: ['top'],
    products: ['bottom', 'w-boson'],
    missingIndex: 0,
    missingSide: 'product',
    answer: 'bottom',
    options: ['bottom', 'strange', 'down', 'electron'],
    hint: 'The top quark decays via W emission. Check charge: +2/3 = ? + 1.',
  },
  {
    name: 'Muon Decay Product',
    reactants: ['muon'],
    products: ['electron', 'muon-neutrino', 'electron-antineutrino'],
    missingIndex: 1,
    missingSide: 'product',
    answer: 'muon-neutrino',
    options: ['muon-neutrino', 'electron-neutrino', 'tau-neutrino', 'photon'],
    hint: 'Muon lepton number must be conserved separately.',
  },
];

interface GameState {
  puzzleIndex: number;
  answered: boolean;
  selectedOption: string | null;
  score: number;
  total: number;
  revealProgress: number;
  shakeX: number;           // for wrong-answer shake
  pulseAlpha: number;       // for correct-answer pulse
}

export function ReactionBalancer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [game, setGame] = useState<GameState>({
    puzzleIndex: 0,
    answered: false,
    selectedOption: null,
    score: 0,
    total: 0,
    revealProgress: 0,
    shakeX: 0,
    pulseAlpha: 0,
  });

  const [hoverOption, setHoverOption] = useState<number | null>(null);
  const [hoverNext, setHoverNext] = useState(false);

  const puzzle = PUZZLES[game.puzzleIndex % PUZZLES.length];
  const isCorrect = game.selectedOption === puzzle.answer;

  // Option button layout
  const OPT_Y = 260;
  const OPT_W = 130;
  const OPT_H = 50;
  const OPT_GAP = 14;
  const totalOptW = puzzle.options.length * OPT_W + (puzzle.options.length - 1) * OPT_GAP;
  const OPT_START_X = (WIDTH - totalOptW) / 2;

  // Next button
  const NEXT_X = WIDTH / 2 - 65;
  const NEXT_Y = HEIGHT - 56;
  const NEXT_W = 130;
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

      if (!game.answered) {
        // Check option buttons
        for (let i = 0; i < puzzle.options.length; i++) {
          const bx = OPT_START_X + i * (OPT_W + OPT_GAP);
          if (x >= bx && x <= bx + OPT_W && y >= OPT_Y && y <= OPT_Y + OPT_H) {
            const correct = puzzle.options[i] === puzzle.answer;
            setGame((s) => ({
              ...s,
              answered: true,
              selectedOption: puzzle.options[i],
              score: s.score + (correct ? 1 : 0),
              total: s.total + 1,
              revealProgress: 0,
              shakeX: correct ? 0 : 1,
              pulseAlpha: correct ? 1 : 0,
            }));
            return;
          }
        }
      } else {
        // Next button
        if (x >= NEXT_X && x <= NEXT_X + NEXT_W && y >= NEXT_Y && y <= NEXT_Y + NEXT_H) {
          setGame((s) => ({
            ...s,
            puzzleIndex: s.puzzleIndex + 1,
            answered: false,
            selectedOption: null,
            revealProgress: 0,
            shakeX: 0,
            pulseAlpha: 0,
          }));
          setHoverOption(null);
          setHoverNext(false);
        }
      }
    },
    [getCanvasCoords, game.answered, puzzle, OPT_START_X, OPT_W, OPT_H, OPT_Y, OPT_GAP, NEXT_X, NEXT_Y, NEXT_W, NEXT_H],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);

      if (!game.answered) {
        let found = false;
        for (let i = 0; i < puzzle.options.length; i++) {
          const bx = OPT_START_X + i * (OPT_W + OPT_GAP);
          if (x >= bx && x <= bx + OPT_W && y >= OPT_Y && y <= OPT_Y + OPT_H) {
            setHoverOption(i);
            found = true;
            break;
          }
        }
        if (!found) setHoverOption(null);
        setHoverNext(false);
      } else {
        setHoverOption(null);
        setHoverNext(
          x >= NEXT_X && x <= NEXT_X + NEXT_W && y >= NEXT_Y && y <= NEXT_Y + NEXT_H,
        );
      }
    },
    [getCanvasCoords, game.answered, puzzle.options.length, OPT_START_X, OPT_W, OPT_H, OPT_Y, OPT_GAP, NEXT_X, NEXT_Y, NEXT_W, NEXT_H],
  );

  // --- Render loop ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;
    let revealT = 0;
    let shakeT = game.shakeX;

    const draw = () => {
      t += 0.014;
      if (game.answered) {
        revealT = Math.min(1, revealT + 0.02);
        if (shakeT > 0) shakeT = Math.max(0, shakeT - 0.04);
      }

      // Shake offset
      const shakeOffset = shakeT > 0 ? Math.sin(t * 40) * shakeT * 8 : 0;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title & score
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 16px sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('Reaction Balancer', 20, 14);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        `Score: ${game.score}/${game.total}  |  Puzzle ${(game.puzzleIndex % PUZZLES.length) + 1}/${PUZZLES.length}`,
        WIDTH - 20,
        16,
      );

      // Puzzle name
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'italic 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(puzzle.name, WIDTH / 2, 54);

      // --- Reaction equation ---
      const eqY = 120;
      const symbolW = 56;
      const plusW = 28;
      const arrowW = 44;

      // Build visible products (replace missing with "?")
      const visibleProducts = [...puzzle.products];
      visibleProducts[puzzle.missingIndex] = '__BLANK__';

      const rLen = puzzle.reactants.length;
      const pLen = visibleProducts.length;
      const totalEqW =
        rLen * symbolW + Math.max(0, rLen - 1) * plusW + arrowW + pLen * symbolW + Math.max(0, pLen - 1) * plusW;
      let eqX = (WIDTH - totalEqW) / 2 + shakeOffset;

      // Reactants
      for (let i = 0; i < puzzle.reactants.length; i++) {
        const p = getParticle(puzzle.reactants[i]);
        if (p) {
          const color = TYPE_COLOR[p.type] || '#888';
          drawParticleCircle(ctx, eqX + symbolW / 2, eqY, p.symbol, color, p.name);
        }
        eqX += symbolW;
        if (i < puzzle.reactants.length - 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', eqX + plusW / 2, eqY);
          eqX += plusW;
        }
      }

      // Arrow
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('\u2192', eqX + arrowW / 2, eqY);
      eqX += arrowW;

      // Products
      for (let i = 0; i < visibleProducts.length; i++) {
        const pid = visibleProducts[i];
        if (pid === '__BLANK__') {
          // Draw the blank or revealed answer
          if (game.answered) {
            const ansP = getParticle(puzzle.answer);
            if (ansP) {
              const c = TYPE_COLOR[ansP.type] || '#888';
              const alpha = Math.min(1, revealT * 2);
              ctx.globalAlpha = alpha;

              // Green pulse for correct, red for wrong
              if (isCorrect) {
                const pulseR = 24 + 6 * Math.sin(t * 5) * Math.max(0, 1 - revealT);
                const glow = ctx.createRadialGradient(eqX + symbolW / 2, eqY, 0, eqX + symbolW / 2, eqY, pulseR);
                glow.addColorStop(0, 'rgba(16, 185, 129, 0.5)');
                glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(eqX + symbolW / 2, eqY, pulseR, 0, Math.PI * 2);
                ctx.fill();
              }

              drawParticleCircle(ctx, eqX + symbolW / 2, eqY, ansP.symbol, c, ansP.name);
              ctx.globalAlpha = 1;
            }
          } else {
            // Pulsing "?"
            const qPulse = 0.6 + 0.2 * Math.sin(t * 3);
            ctx.strokeStyle = `rgba(255, 255, 255, ${qPulse})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(eqX + symbolW / 2, eqY, 18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = `rgba(255, 255, 255, ${qPulse})`;
            ctx.font = 'bold 22px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', eqX + symbolW / 2, eqY);
          }
        } else {
          const p = getParticle(pid);
          if (p) {
            const color = TYPE_COLOR[p.type] || '#888';
            drawParticleCircle(ctx, eqX + symbolW / 2, eqY, p.symbol, color, p.name);
          }
        }
        eqX += symbolW;
        if (i < visibleProducts.length - 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', eqX + plusW / 2, eqY);
          eqX += plusW;
        }
      }

      // Hint text
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Hint: ${puzzle.hint}`, WIDTH / 2, 190);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(60, 220);
      ctx.lineTo(WIDTH - 60, 220);
      ctx.stroke();

      // --- Option buttons ---
      if (!game.answered) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Which particle completes the reaction?', WIDTH / 2, 240);

        for (let i = 0; i < puzzle.options.length; i++) {
          const bx = OPT_START_X + i * (OPT_W + OPT_GAP);
          const p = getParticle(puzzle.options[i]);
          const hov = hoverOption === i;

          ctx.fillStyle = hov ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)';
          ctx.strokeStyle = hov ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.12)';
          ctx.lineWidth = hov ? 1.5 : 1;
          roundRect(ctx, bx, OPT_Y, OPT_W, OPT_H, 8, true, true);

          if (p) {
            const color = TYPE_COLOR[p.type] || '#888';
            // Small circle
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(bx + 24, OPT_Y + OPT_H / 2, 10, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 9px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            fillMathText(ctx, p.symbol, bx + 24, OPT_Y + OPT_H / 2);

            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(p.name, bx + 40, OPT_Y + OPT_H / 2);
          }
        }
      } else {
        // --- Answer feedback ---
        const fbY = 240;
        const fbAlpha = Math.min(1, revealT * 2);
        ctx.globalAlpha = fbAlpha;

        // Banner
        const bannerColor = isCorrect ? '#10b981' : '#ef4444';
        const glowA = 0.12 + 0.06 * Math.sin(t * 3);
        ctx.fillStyle = isCorrect
          ? `rgba(16, 185, 129, ${glowA})`
          : `rgba(239, 68, 68, ${glowA})`;
        roundRect(ctx, 80, fbY, WIDTH - 160, 34, 8, true, false);

        ctx.fillStyle = bannerColor;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          isCorrect ? 'Correct!' : `Incorrect -- The answer is ${getParticle(puzzle.answer)?.name || puzzle.answer}`,
          WIDTH / 2,
          fbY + 17,
        );
        ctx.globalAlpha = 1;

        // Show which quantum numbers determined the answer
        const helpY = fbY + 52;
        ctx.globalAlpha = Math.min(1, Math.max(0, revealT * 3 - 0.8));

        // Compute what the correct reaction gives
        const fullProducts = [...puzzle.products];
        const res = checkConservation(puzzle.reactants, fullProducts, true);

        // Show key quantum numbers
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Conservation check for the correct reaction:', WIDTH / 2, helpY);

        const qKeys = ['charge', 'baryonNumber', 'leptonNumber', 'strangeness'] as const;
        const qLabels = ['Q (Charge)', 'B (Baryon)', 'L (Lepton)', 'S (Strange)'];
        const miniColW = 140;
        const miniStartX = WIDTH / 2 - (qKeys.length * miniColW) / 2;

        for (let i = 0; i < qKeys.length; i++) {
          const entry = res[qKeys[i]];
          const cx = miniStartX + i * miniColW + miniColW / 2;

          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.font = '10px sans-serif';
          ctx.fillText(qLabels[i], cx, helpY + 22);

          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.font = '11px monospace';
          ctx.fillText(
            `${formatNum(entry.before)} \u2192 ${formatNum(entry.after)}`,
            cx,
            helpY + 38,
          );

          ctx.fillStyle = entry.conserved ? '#10b981' : '#ef4444';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(entry.conserved ? '\u2714' : '\u2718', cx, helpY + 54);
        }

        ctx.globalAlpha = 1;

        // Options with highlight
        for (let i = 0; i < puzzle.options.length; i++) {
          const bx = OPT_START_X + i * (OPT_W + OPT_GAP);
          const p = getParticle(puzzle.options[i]);
          const isAnswer = puzzle.options[i] === puzzle.answer;
          const isChosen = puzzle.options[i] === game.selectedOption;

          let bg: string;
          let border: string;
          if (isAnswer) {
            bg = 'rgba(16, 185, 129, 0.15)';
            border = '#10b981';
          } else if (isChosen && !isCorrect) {
            bg = 'rgba(239, 68, 68, 0.12)';
            border = '#ef4444';
          } else {
            bg = 'rgba(255,255,255,0.02)';
            border = 'rgba(255,255,255,0.08)';
          }

          ctx.fillStyle = bg;
          ctx.strokeStyle = border;
          ctx.lineWidth = isAnswer || isChosen ? 2 : 1;
          const optBtnY = helpY + 76;
          roundRect(ctx, bx, optBtnY, OPT_W, OPT_H, 8, true, true);

          if (p) {
            const color = TYPE_COLOR[p.type] || '#888';
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(bx + 24, optBtnY + OPT_H / 2, 10, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 9px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            fillMathText(ctx, p.symbol, bx + 24, optBtnY + OPT_H / 2);

            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(p.name, bx + 40, optBtnY + OPT_H / 2);
          }

          // Check / X
          if (isAnswer) {
            ctx.fillStyle = '#10b981';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('\u2714', bx + OPT_W - 14, optBtnY + OPT_H / 2);
          } else if (isChosen && !isCorrect) {
            ctx.fillStyle = '#ef4444';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('\u2718', bx + OPT_W - 14, optBtnY + OPT_H / 2);
          }
        }

        // Next button
        drawButton(ctx, NEXT_X, NEXT_Y, NEXT_W, NEXT_H, 'Next Puzzle \u2192', '#6366f1', hoverNext);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [game, hoverOption, hoverNext, puzzle, isCorrect, OPT_START_X, OPT_W, OPT_H, OPT_Y, OPT_GAP, NEXT_X, NEXT_Y, NEXT_W, NEXT_H]);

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

function drawParticleCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  symbol: string,
  color: string,
  name: string,
) {
  // Glow
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 24);
  glow.addColorStop(0, color + '44');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.fill();

  // Core
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fill();

  // Symbol
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fillMathText(ctx, symbol, x, y);

  // Name below
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '9px sans-serif';
  ctx.fillText(name, x, y + 28);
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
  ctx.font = 'bold 12px sans-serif';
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

function formatNum(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  const thirds = Math.round(n * 3);
  if (Math.abs(thirds / 3 - n) < 1e-9) {
    if (thirds < 0) return `\u2212${Math.abs(thirds)}/3`;
    return `${thirds}/3`;
  }
  return n.toFixed(2);
}
