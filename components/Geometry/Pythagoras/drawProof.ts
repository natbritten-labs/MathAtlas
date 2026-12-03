'use client';

import { type Vec, midpoint, polygonCentroid, sub } from '@/lib/geometry/core';
import type { Piece, ProofFigure, ProofKind, Region } from '@/lib/geometry/pythagoras';
import type { Board } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';

/** Fill for a copy of the triangle: opaque, so what it covers is hidden. */
export const PIECE_FILL = '#1e293b';

const SOFT: Record<string, string> = {
  a: 'rgba(56, 189, 248, 0.28)',
  b: 'rgba(251, 113, 133, 0.28)',
  c: 'rgba(251, 191, 36, 0.26)',
  core: INK.otherSoft,
  rect: 'rgba(167, 139, 250, 0.2)',
  iso: 'rgba(251, 191, 36, 0.26)',
};

const STROKE: Record<string, string> = {
  a: SIDES[0],
  b: SIDES[1],
  c: SIDES[2],
  core: INK.other,
  rect: INK.angle,
  iso: SIDES[2],
};

/** Fills for the moving squares and the small central square: stronger than a region's. */
const SOLID: Record<string, string> = {
  a: 'rgba(56, 189, 248, 0.5)',
  b: 'rgba(251, 113, 133, 0.5)',
  core: 'rgba(163, 230, 53, 0.45)',
};

const sideColour = (side: 'a' | 'b' | 'c') => SIDES[side === 'a' ? 0 : side === 'b' ? 1 : 2];

function drawRegion(b: Board, region: Region, alpha: number, showLabel: boolean) {
  if (alpha <= 0.01) return;
  b.ctx.save();
  b.ctx.globalAlpha = alpha;
  b.polygon(region.points, { fill: SOFT[region.role], colour: STROKE[region.role], width: 1, dash: [5, 4] });
  b.ctx.restore();
  if (showLabel) b.text(polygonCentroid(region.points), region.label, { colour: STROKE[region.role], align: 'center', dy: 4 });
}

function drawPiece(b: Board, piece: Piece) {
  if (piece.role === 'triangle') {
    b.polygon(piece.points, { fill: PIECE_FILL, colour: 'none' });
    piece.points.forEach((p, i) => {
      const q = piece.points[(i + 1) % piece.points.length];
      const side = piece.sides?.[i];
      b.segment(p, q, side ? { colour: sideColour(side), width: 2.5 } : { colour: INK.measured, width: 1.5 });
    });
    return;
  }
  b.polygon(piece.points, { fill: SOLID[piece.role], colour: STROKE[piece.role], width: 2 });
}

/** A side's name just outside its midpoint, pushed away from `inside`. */
function sideLabel(b: Board, p: Vec, q: Vec, inside: Vec, text: string, colour: string) {
  const m = midpoint(p, q);
  const away = sub(m, inside);
  const len = Math.hypot(away.x, away.y) || 1;
  b.text(m, text, { colour, align: 'center', dx: (away.x / len) * 14, dy: (-away.y / len) * 14 + 4 });
}

/** Draw one proof's figure at its moment t. */
export function drawProof(b: Board, kind: ProofKind, figure: ProofFigure, t: number) {
  const early = t < 0.12;
  const late = t > 0.88;
  for (const frame of figure.frames) b.polygon(frame, { colour: INK.construct, width: 1.25 });

  if (kind === 'windmill') {
    // Where the squares on a and b started, and the rectangles they will fill.
    figure.start.forEach((r) => drawRegion(b, r, 0.55, false));
    figure.end.forEach((r) => drawRegion(b, r, 0.35, false));
  } else {
    figure.start.forEach((r) => drawRegion(b, r, 1 - t, early));
    figure.end.forEach((r) => drawRegion(b, r, kind === 'garfield' ? (late ? 1 : 0) : t, late));
  }
  for (const [p, q] of figure.lines) b.segment(p, q, { colour: INK.construct, width: 1.25, dash: [6, 5] });

  if (kind === 'windmill') b.polygon(figure.triangle, { fill: PIECE_FILL, colour: 'none' });
  figure.pieces.forEach((piece) => drawPiece(b, piece));

  const [C, B, A] = figure.triangle;
  const centre = polygonCentroid(figure.triangle);
  if (kind === 'windmill') {
    figure.pieces.forEach((piece) => b.text(polygonCentroid(piece.points), piece.role === 'a' ? 'a^2' : 'b^2', { colour: STROKE[piece.role], align: 'center', dy: 4 }));
    b.segment(C, B, { colour: SIDES[0], width: 2.5 });
    b.segment(C, A, { colour: SIDES[1], width: 2.5 });
    b.segment(A, B, { colour: SIDES[2], width: 2.5 });
    b.angle(C, B, A, { colour: INK.angle, radiusPx: 14 });
    b.text(C, 'C', { colour: INK.text, dx: -14, dy: 14 });
    b.text(B, 'B', { colour: INK.text, dx: 6, dy: 16 });
    b.text(A, 'A', { colour: INK.text, dx: -16, dy: -4 });
    const [, B2, A2] = figure.frames[1];
    sideLabel(b, B2, A2, midpoint(A, B), 'c^2', SIDES[2]);
    return;
  }

  if (kind === 'similar') {
    const H = figure.lines[0][1];
    b.angle(C, B, A, { colour: INK.angle, radiusPx: 14 });
    b.angle(H, B, C, { colour: INK.angle, radiusPx: 10 });
    sideLabel(b, A, C, centre, 'b', SIDES[1]);
    sideLabel(b, C, B, centre, 'a', SIDES[0]);
    b.text(midpoint(A, H), 'q', { colour: INK.measured, align: 'center', dy: 16 });
    b.text(midpoint(H, B), 'p', { colour: INK.measured, align: 'center', dy: 16 });
    b.text(C, 'C', { colour: INK.text, align: 'center', dy: -12 });
    b.text(A, 'A', { colour: INK.text, align: 'right', dx: -6, dy: 4 });
    b.text(B, 'B', { colour: INK.text, dx: 6, dy: 4 });
    b.text(H, 'H', { colour: INK.text, align: 'center', dy: 18, dx: 10 });
    if (late) {
      for (const piece of figure.pieces) {
        const k = piece.sides!.findIndex((s) => s !== null);
        const side = piece.sides![k]!;
        const p = piece.points[k];
        const q = piece.points[(k + 1) % 3];
        sideLabel(b, p, q, polygonCentroid(piece.points), side, sideColour(side));
      }
    }
    return;
  }

  // The triangles' copies: mark the right angle of the reference copy and name its sides once.
  b.angle(C, B, A, { colour: INK.angle, radiusPx: 12 });
  sideLabel(b, C, B, centre, 'a', SIDES[0]);
  sideLabel(b, C, A, centre, 'b', SIDES[1]);
  if (kind === 'garfield') {
    figure.pieces.forEach((piece) => b.text(polygonCentroid(piece.points), '½ab', { colour: INK.measured, align: 'center', dy: 4 }));
    const [P0, P1, P2] = figure.frames[0];
    b.text(midpoint(P1, P2), 'a', { colour: SIDES[0], dx: 10, dy: 4 });
    b.text(midpoint(P0, P1), 'a + b', { colour: INK.text, align: 'center', dy: 18 });
  }
}
