'use client';

import React, { useRef, useEffect, useCallback } from 'react';

const WIDTH = 700;
const HEIGHT = 600;

// The Penrose diagram for flat Minkowski spacetime is a diamond (rhombus).
// Conformal coordinates: T in [-pi, pi], R in [0, pi], with T+R <= pi, T-R >= -pi.
// We draw it as a diamond with vertices:
//   i+ (future timelike infinity) at top
//   i- (past timelike infinity) at bottom
//   i0 (spatial infinity) at right (and left, but they're the same point; we show right)
// The left edge is R=0 (the spatial origin / time axis).
// The right vertex is i0 at (R=pi, T=0).

// Diamond center in canvas coords
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const HALF_W = 240; // half-width of diamond (horizontal extent)
const HALF_H = 240; // half-height of diamond (vertical extent)

/**
 * Penrose Diagram (Flat Spacetime)
 *
 * Draws the conformal compactification of Minkowski space: a diamond shape
 * with all five infinities labeled (i+, i-, i0, scri+, scri-). Sample
 * worldlines show how timelike, null, and spacelike curves reach different
 * infinities on the conformal boundary.
 */
export function PenroseDiagramFlat() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Convert conformal coordinates (T, R) to canvas pixels.
  // T in [-pi, pi], R in [0, pi].
  // The diamond has vertices at:
  //   top:    (CX, CY - HALF_H)  -> (T=pi, R=0)    i+
  //   bottom: (CX, CY + HALF_H)  -> (T=-pi, R=0)   i-
  //   right:  (CX + HALF_W, CY)  -> (T=0, R=pi)    i0
  //   left:   (CX - HALF_W, CY)  -> reflection (R=0 axis, origin side)
  //
  // Actually for the standard Penrose diagram the diamond is:
  //   top vertex: i+
  //   bottom vertex: i-
  //   right vertex: i0
  //   left edge: R=0 (time axis)
  //
  // But traditionally, the full diagram is a diamond symmetric about both axes.
  // Left vertex = i0 as well (for the "other side" in maximal extension, but
  // for simple flat spacetime it's the same i0). We'll draw the full diamond
  // for clarity, with the left edge being the R=0 origin axis.
  //
  // We use null coordinates: u = T - R, v = T + R
  // u goes from -pi to pi along left edge, v goes from -pi to pi along right edge
  //
  // Simpler approach: map (T, R) directly.
  // Let's define the diamond where:
  //   Left edge (R=0): from i- (bottom) to i+ (top) along center-left
  //   Right vertex: i0
  //   Top-right edge: scri+ (future null infinity)
  //   Bottom-right edge: scri- (past null infinity)
  //
  // Standard mapping for half-diamond (R >= 0):
  //   px = CX + (R / pi) * HALF_W
  //   py = CY - (T / pi) * HALF_H
  // But constrained to the diamond: |T| + R <= pi

  const conformalToPixel = useCallback((T: number, R: number) => {
    // Map to diamond coordinates
    // The diamond in (R, T) space has vertices at:
    // (0, pi), (pi, 0), (0, -pi) -- right half-diamond
    // We linearly map: x = R/pi * HALF_W, y = -T/pi * HALF_H
    const px = CX + (R / Math.PI) * HALF_W;
    const py = CY - (T / Math.PI) * HALF_H;
    return { px, py };
  }, []);

  const drawDiagram = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.fillStyle = '#d1d5db';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Penrose Diagram (Flat Minkowski Spacetime)', WIDTH / 2, 24);

    // --- Draw diamond outline ---
    // Vertices
    const iPlus = conformalToPixel(Math.PI, 0);   // top: i+
    const iMinus = conformalToPixel(-Math.PI, 0);  // bottom: i-
    const iZero = conformalToPixel(0, Math.PI);     // right: i0

    // The left edge is the R=0 line (time axis).
    // For a standard Penrose diagram of Minkowski space,
    // the diagram is a right triangle / half-diamond:
    //   left edge vertical from i- to i+ (R=0)
    //   top-right diagonal from i+ to i0 (scri+)
    //   bottom-right diagonal from i- to i0 (scri-)

    // Diamond fill (subtle)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.04)';
    ctx.beginPath();
    ctx.moveTo(iPlus.px, iPlus.py);
    ctx.lineTo(iZero.px, iZero.py);
    ctx.lineTo(iMinus.px, iMinus.py);
    ctx.lineTo(CX, CY); // back to left vertex at R=0, T=0, but actually left edge
    // The left edge goes from i- to i+ through origin
    // Close by going back up
    ctx.closePath();
    ctx.fill();

    // Actually, let's draw the full half-diamond properly:
    // Left edge: straight line from i- (bottom) to i+ (top) at R=0
    // Top-right edge: from i+ to i0 (this is scri+)
    // Bottom-right edge: from i- to i0 (this is scri-)

    // Fill the full half-diamond
    ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
    ctx.beginPath();
    ctx.moveTo(iPlus.px, iPlus.py);
    ctx.lineTo(iZero.px, iZero.py);
    ctx.lineTo(iMinus.px, iMinus.py);
    ctx.closePath();
    ctx.fill();

    // --- Draw boundary edges ---

    // Left edge: R=0 (time axis), from i- to i+ -- solid line
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(iMinus.px, iMinus.py);
    ctx.lineTo(iPlus.px, iPlus.py);
    ctx.stroke();

    // scri+ (future null infinity): from i+ to i0 -- wavy/solid amber
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(iPlus.px, iPlus.py);
    ctx.lineTo(iZero.px, iZero.py);
    ctx.stroke();

    // scri- (past null infinity): from i- to i0 -- wavy/solid amber
    ctx.beginPath();
    ctx.moveTo(iMinus.px, iMinus.py);
    ctx.lineTo(iZero.px, iZero.py);
    ctx.stroke();

    // --- Label the infinities ---

    // i+ (future timelike infinity)
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 14px serif';
    ctx.textAlign = 'center';
    ctx.fillText('i\u207A', iPlus.px, iPlus.py - 16);
    ctx.font = '10px monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('future timelike \u221E', iPlus.px, iPlus.py - 3);

    // i- (past timelike infinity)
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 14px serif';
    ctx.fillText('i\u207B', iMinus.px, iMinus.py + 26);
    ctx.font = '10px monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('past timelike \u221E', iMinus.px, iMinus.py + 40);

    // i0 (spatial infinity)
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 14px serif';
    ctx.textAlign = 'left';
    ctx.fillText('i\u2070', iZero.px + 10, iZero.py + 5);
    ctx.font = '10px monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('spatial \u221E', iZero.px + 10, iZero.py + 19);

    // scri+ label (future null infinity) -- on the upper-right edge
    const scriPlusMid = conformalToPixel(Math.PI / 2, Math.PI / 2);
    ctx.save();
    ctx.translate(scriPlusMid.px + 14, scriPlusMid.py - 14);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u2110\u207A', 0, 0);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('future null \u221E', 0, 13);
    ctx.restore();

    // scri- label (past null infinity) -- on the lower-right edge
    const scriMinusMid = conformalToPixel(-Math.PI / 2, Math.PI / 2);
    ctx.save();
    ctx.translate(scriMinusMid.px + 14, scriMinusMid.py + 14);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u2110\u207B', 0, 0);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('past null \u221E', 0, 13);
    ctx.restore();

    // R=0 label
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('R = 0', iPlus.px - 10, CY);
    ctx.fillText('(origin)', iPlus.px - 10, CY + 13);

    // --- Draw vertex dots ---
    const vertices = [
      { pt: iPlus, color: '#f59e0b' },
      { pt: iMinus, color: '#f59e0b' },
      { pt: iZero, color: '#f59e0b' },
    ];
    for (const v of vertices) {
      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.arc(v.pt.px, v.pt.py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // --- Draw constant-T lines (spacelike hypersurfaces) ---
    ctx.strokeStyle = 'rgba(75, 85, 99, 0.3)';
    ctx.lineWidth = 0.5;
    for (let tFrac = -0.8; tFrac <= 0.8; tFrac += 0.2) {
      const T = tFrac * Math.PI;
      const rMax = Math.PI - Math.abs(T); // constraint |T| + R <= pi
      ctx.beginPath();
      let first = true;
      for (let r = 0; r <= rMax; r += 0.02) {
        const { px, py } = conformalToPixel(T, r);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }

    // --- Draw constant-R lines (timelike worldlines of static observers) ---
    ctx.strokeStyle = 'rgba(75, 85, 99, 0.3)';
    for (let rFrac = 0.2; rFrac <= 0.8; rFrac += 0.2) {
      const R = rFrac * Math.PI;
      const tMax = Math.PI - R; // constraint |T| + R <= pi, so T in [-tMax, tMax]
      ctx.beginPath();
      let first = true;
      for (let t = -tMax; t <= tMax; t += 0.02) {
        const { px, py } = conformalToPixel(t, R);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }

    // --- Sample worldlines ---

    // 1. Timelike worldline: a massive particle at r = const (static observer)
    // In conformal coords, a static observer at some finite r follows a curved
    // path from i- to i+. For simplicity, draw a worldline at R = 0.3*pi
    // which curves from near i- to near i+.
    // Actually, constant-r worldlines in conformal coords are already the
    // constant-R grid lines we drew. Let's draw a prominent one.
    {
      const R_static = 0.3 * Math.PI;
      const tMax = Math.PI - R_static;
      ctx.strokeStyle = '#06b6d4'; // cyan for timelike
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let first = true;
      for (let t = -tMax + 0.01; t <= tMax - 0.01; t += 0.02) {
        const { px, py } = conformalToPixel(t, R_static);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Arrow at midpoint
      const midPt = conformalToPixel(0, R_static);
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(midPt.px, midPt.py - 8);
      ctx.lineTo(midPt.px - 4, midPt.py + 2);
      ctx.lineTo(midPt.px + 4, midPt.py + 2);
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = '#06b6d4';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('timelike', midPt.px + 8, midPt.py + 3);
      ctx.fillText('(i\u207B \u2192 i\u207A)', midPt.px + 8, midPt.py + 15);
    }

    // 2. Another timelike worldline closer to origin
    {
      const R_static2 = 0.1 * Math.PI;
      const tMax = Math.PI - R_static2;
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      let first = true;
      for (let t = -tMax + 0.01; t <= tMax - 0.01; t += 0.02) {
        const { px, py } = conformalToPixel(t, R_static2);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Null worldline (light ray): goes at 45 degrees in the Penrose diagram.
    // A radial outgoing null ray: T = R + const. Starting from near i- along R=0,
    // it goes to scri+ at 45 degrees.
    // In conformal coords: T + R = const for ingoing, T - R = const for outgoing.
    // Outgoing from (T0, R=0): T - R = T0, so T = R + T0.
    // Start at T0 = -pi/2 (halfway down the left edge):
    {
      const T0 = -Math.PI / 2;
      ctx.strokeStyle = '#f59e0b'; // amber for null
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let first = true;
      // T = R + T0, constrained by T + R <= pi => 2R + T0 <= pi => R <= (pi - T0)/2
      const rMax = (Math.PI - T0) / 2;
      for (let r = 0; r <= rMax; r += 0.02) {
        const T = r + T0;
        const { px, py } = conformalToPixel(T, r);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Arrow
      const arrowR = rMax * 0.5;
      const arrowT = arrowR + T0;
      const arrowPt = conformalToPixel(arrowT, arrowR);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      // Arrow pointing up-right at 45 degrees
      const a = Math.PI / 4;
      ctx.moveTo(arrowPt.px + 8 * Math.cos(-a), arrowPt.py + 8 * Math.sin(-a));
      ctx.lineTo(
        arrowPt.px + 5 * Math.cos(-a + 2.4),
        arrowPt.py + 5 * Math.sin(-a + 2.4)
      );
      ctx.lineTo(
        arrowPt.px + 5 * Math.cos(-a - 2.4),
        arrowPt.py + 5 * Math.sin(-a - 2.4)
      );
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('null (light ray)', arrowPt.px - 8, arrowPt.py + 4);
      ctx.fillText('(\u2192 \u2110\u207A)', arrowPt.px - 8, arrowPt.py + 16);
    }

    // 4. Another null ray (ingoing): T + R = const
    {
      const sum = Math.PI / 2; // T + R = pi/2
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      let first = true;
      // R ranges from 0 to sum (since T = sum - R >= -pi and R >= 0)
      // Also T + R <= pi is already satisfied since sum <= pi
      for (let r = 0; r <= sum; r += 0.02) {
        const T = sum - r;
        const { px, py } = conformalToPixel(T, r);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const labelR = sum * 0.6;
      const labelPt = conformalToPixel(sum - labelR, labelR);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('ingoing null', labelPt.px + 6, labelPt.py - 6);
    }

    // 5. Spacelike curve: a curve that goes from i0 on one side. In the Penrose
    // diagram, a constant-T=0 line is spacelike. Draw it prominently.
    {
      ctx.strokeStyle = '#f43f5e'; // rose for spacelike
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const T_sp = 0; // constant T = 0
      const rMax = Math.PI; // full extent at T=0
      let first = true;
      for (let r = 0; r <= rMax; r += 0.02) {
        const { px, py } = conformalToPixel(T_sp, r);
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Label
      const slPt = conformalToPixel(0, Math.PI * 0.55);
      ctx.fillStyle = '#f43f5e';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('spacelike', slPt.px, slPt.py + 16);
      ctx.fillText('(\u2192 i\u2070)', slPt.px, slPt.py + 28);
    }

    // --- Legend ---
    const legendX = 20;
    const legendY = HEIGHT - 80;
    ctx.fillStyle = 'rgba(17, 24, 39, 0.85)';
    ctx.fillRect(legendX, legendY, 200, 70);
    ctx.strokeStyle = 'rgba(75, 85, 99, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(legendX, legendY, 200, 70);

    ctx.font = '10px monospace';
    ctx.textAlign = 'left';

    // Timelike
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(legendX + 10, legendY + 16);
    ctx.lineTo(legendX + 30, legendY + 16);
    ctx.stroke();
    ctx.fillStyle = '#06b6d4';
    ctx.fillText('Timelike (i\u207B \u2192 i\u207A)', legendX + 36, legendY + 20);

    // Null
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(legendX + 10, legendY + 34);
    ctx.lineTo(legendX + 30, legendY + 34);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('Null (\u2192 \u2110\u207A or \u2110\u207B)', legendX + 36, legendY + 38);

    // Spacelike
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(legendX + 10, legendY + 52);
    ctx.lineTo(legendX + 30, legendY + 52);
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('Spacelike (\u2192 i\u2070)', legendX + 36, legendY + 56);

    // --- Explanatory note ---
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Conformal compactification brings all of infinity to finite distance.',
      WIDTH / 2,
      HEIGHT - 8
    );
  }, [conformalToPixel]);

  // Draw on mount
  useEffect(() => {
    drawDiagram();
  }, [drawDiagram]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Conformal Boundaries
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <div className="bg-gray-800 rounded-md p-2">
            <p className="text-amber-400 font-bold">i&#8314;</p>
            <p className="text-gray-400">Future timelike infinity</p>
            <p className="text-gray-500">Where massive particles end up</p>
          </div>
          <div className="bg-gray-800 rounded-md p-2">
            <p className="text-amber-400 font-bold">i&#8315;</p>
            <p className="text-gray-400">Past timelike infinity</p>
            <p className="text-gray-500">Where massive particles came from</p>
          </div>
          <div className="bg-gray-800 rounded-md p-2">
            <p className="text-amber-400 font-bold">i&#8304;</p>
            <p className="text-gray-400">Spatial infinity</p>
            <p className="text-gray-500">Where spacelike curves end</p>
          </div>
          <div className="bg-gray-800 rounded-md p-2">
            <p className="text-amber-400 font-bold">&#8464;&#8314;</p>
            <p className="text-gray-400">Future null infinity</p>
            <p className="text-gray-500">Where outgoing light rays end</p>
          </div>
          <div className="bg-gray-800 rounded-md p-2">
            <p className="text-amber-400 font-bold">&#8464;&#8315;</p>
            <p className="text-gray-400">Past null infinity</p>
            <p className="text-gray-500">Where incoming light rays originate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
