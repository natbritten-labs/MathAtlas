'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

type TilingType = 'triangles' | 'squares' | 'hexagons';

interface TilingInfo {
  label: string;
  vertex: string;
  schlafli: string;
  p: number;
  q: number;
}

const TILING_DATA: Record<TilingType, TilingInfo> = {
  triangles: { label: '3.3.3.3.3.3', vertex: '3.3.3.3.3.3', schlafli: '{3, 6}', p: 3, q: 6 },
  squares: { label: '4.4.4.4', vertex: '4.4.4.4', schlafli: '{4, 4}', p: 4, q: 4 },
  hexagons: { label: '6.6.6', vertex: '6.6.6', schlafli: '{6, 3}', p: 6, q: 3 },
};

const COLORS_TRI = ['#0e7490', '#155e75', '#06b6d4', '#0891b2', '#22d3ee', '#67e8f9'];
const COLORS_SQ = ['#0e7490', '#06b6d4', '#155e75', '#22d3ee'];
const COLORS_HEX = ['#0e7490', '#06b6d4', '#155e75'];

/**
 * The Three Regular Tilings
 * Shows the 3 Platonic tilings (triangles, squares, hexagons) with
 * an expanding-from-center animation and hover highlighting.
 */
export function RegularTilingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tilingType, setTilingType] = useState<TilingType>('hexagons');
  const [hoveredTile, setHoveredTile] = useState<number>(-1);
  const animProgressRef = useRef(0);
  const animFrameRef = useRef<number>(0);
  const tilesRef = useRef<{ cx: number; cy: number; dist: number; verts: [number, number][]; colorIdx: number }[]>([]);
  const prevTypeRef = useRef<TilingType>(tilingType);

  const WIDTH = 700;
  const HEIGHT = 400;

  // Build tile list for current type
  const buildTiles = useCallback((type: TilingType) => {
    const tiles: { cx: number; cy: number; dist: number; verts: [number, number][]; colorIdx: number }[] = [];
    const midX = WIDTH / 2;
    const midY = HEIGHT / 2;

    if (type === 'squares') {
      const size = 40;
      const cols = Math.ceil(WIDTH / size) + 2;
      const rows = Math.ceil(HEIGHT / size) + 2;
      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const x = c * size;
          const y = r * size;
          const cx = x + size / 2;
          const cy = y + size / 2;
          const dist = Math.sqrt((cx - midX) ** 2 + (cy - midY) ** 2);
          const colorIdx = (((r % 2) + 2) % 2) * 2 + (((c % 2) + 2) % 2);
          tiles.push({
            cx, cy, dist, colorIdx,
            verts: [[x, y], [x + size, y], [x + size, y + size], [x, y + size]],
          });
        }
      }
    } else if (type === 'triangles') {
      const size = 40;
      const h = size * Math.sqrt(3) / 2;
      const cols = Math.ceil(WIDTH / size) + 4;
      const rows = Math.ceil(HEIGHT / h) + 4;
      let idx = 0;
      for (let r = -2; r < rows; r++) {
        for (let c = -2; c < cols; c++) {
          const xOff = (r % 2) * (size / 2);
          // Upward triangle
          const x0 = c * size + xOff;
          const y0 = r * h;
          const upVerts: [number, number][] = [
            [x0, y0 + h],
            [x0 + size / 2, y0],
            [x0 + size, y0 + h],
          ];
          const ucx = (upVerts[0][0] + upVerts[1][0] + upVerts[2][0]) / 3;
          const ucy = (upVerts[0][1] + upVerts[1][1] + upVerts[2][1]) / 3;
          tiles.push({
            cx: ucx, cy: ucy,
            dist: Math.sqrt((ucx - midX) ** 2 + (ucy - midY) ** 2),
            colorIdx: idx % COLORS_TRI.length,
            verts: upVerts,
          });
          idx++;
          // Downward triangle
          const downVerts: [number, number][] = [
            [x0 + size / 2, y0],
            [x0 + size, y0 + h],
            [x0 + size * 1.5, y0],
          ];
          const dcx = (downVerts[0][0] + downVerts[1][0] + downVerts[2][0]) / 3;
          const dcy = (downVerts[0][1] + downVerts[1][1] + downVerts[2][1]) / 3;
          tiles.push({
            cx: dcx, cy: dcy,
            dist: Math.sqrt((dcx - midX) ** 2 + (dcy - midY) ** 2),
            colorIdx: idx % COLORS_TRI.length,
            verts: downVerts,
          });
          idx++;
        }
      }
    } else {
      // Hexagons
      const size = 30;
      const w = size * 2;
      const h = size * Math.sqrt(3);
      const cols = Math.ceil(WIDTH / (w * 0.75)) + 3;
      const rows = Math.ceil(HEIGHT / h) + 3;
      let idx = 0;
      for (let r = -2; r < rows; r++) {
        for (let c = -2; c < cols; c++) {
          const cx = c * w * 0.75;
          const cy = r * h + (c % 2 !== 0 ? h / 2 : 0);
          const verts: [number, number][] = [];
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            verts.push([cx + size * Math.cos(angle), cy + size * Math.sin(angle)]);
          }
          const dist = Math.sqrt((cx - midX) ** 2 + (cy - midY) ** 2);
          tiles.push({
            cx, cy, dist,
            colorIdx: idx % COLORS_HEX.length,
            verts: verts as [number, number][],
          });
          idx++;
        }
      }
    }

    // Sort by distance from center for animation
    tiles.sort((a, b) => a.dist - b.dist);
    return tiles;
  }, []);

  const draw = useCallback((progress: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const tiles = tilesRef.current;
    if (tiles.length === 0) { ctx.restore(); return; }

    const maxDist = tiles[tiles.length - 1].dist;
    const colors = tilingType === 'triangles' ? COLORS_TRI : tilingType === 'squares' ? COLORS_SQ : COLORS_HEX;

    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      const threshold = maxDist > 0 ? t.dist / maxDist : 0;
      if (progress < threshold) continue;

      const localProgress = maxDist > 0 ? Math.min(1, (progress - threshold) / 0.15) : 1;
      const scale = localProgress;

      const isHovered = i === hoveredTile;

      ctx.save();
      ctx.translate(t.cx, t.cy);
      ctx.scale(scale, scale);
      ctx.translate(-t.cx, -t.cy);

      ctx.beginPath();
      ctx.moveTo(t.verts[0][0], t.verts[0][1]);
      for (let v = 1; v < t.verts.length; v++) {
        ctx.lineTo(t.verts[v][0], t.verts[v][1]);
      }
      ctx.closePath();

      ctx.fillStyle = isHovered ? '#fbbf24' : colors[t.colorIdx % colors.length];
      ctx.globalAlpha = scale * (isHovered ? 1 : 0.85);
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#f59e0b' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = isHovered ? 2.5 : 1;
      ctx.globalAlpha = scale;
      ctx.stroke();

      // Show vertex figure for hovered tile
      if (isHovered && scale > 0.9) {
        ctx.globalAlpha = 1;
        for (const v of t.verts) {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(v[0], v[1], 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // Info overlay
    const info = TILING_DATA[tilingType];
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(10, 10, 26, 0.75)';
    ctx.fillRect(10, 10, 210, 58);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 210, 58);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`Schlafli: ${info.schlafli}`, 20, 32);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '13px monospace';
    ctx.fillText(`Vertex config: ${info.vertex}`, 20, 52);

    ctx.restore();
  }, [tilingType, hoveredTile]);

  // DPR setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  // Rebuild tiles and animate when tiling changes
  useEffect(() => {
    tilesRef.current = buildTiles(tilingType);
    animProgressRef.current = 0;
    prevTypeRef.current = tilingType;

    const startTime = performance.now();
    const duration = 1200;

    const animate = (time: number) => {
      const elapsed = time - startTime;
      animProgressRef.current = Math.min(1, elapsed / duration);
      draw(animProgressRef.current);
      if (animProgressRef.current < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      }
    };
    animFrameRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animFrameRef.current);
  }, [tilingType, buildTiles, draw]);

  // Redraw when hover changes (after animation complete)
  useEffect(() => {
    if (animProgressRef.current >= 1) {
      draw(1);
    }
  }, [hoveredTile, draw]);

  const handleCanvasInteraction = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    // Point-in-polygon test
    const tiles = tilesRef.current;
    let found = -1;
    for (let i = tiles.length - 1; i >= 0; i--) {
      const verts = tiles[i].verts;
      let inside = false;
      for (let j = 0, k = verts.length - 1; j < verts.length; k = j++) {
        const [xj, yj] = verts[j];
        const [xk, yk] = verts[k];
        if (((yj > my) !== (yk > my)) && (mx < ((xk - xj) * (my - yj)) / (yk - yj) + xj)) {
          inside = !inside;
        }
      }
      if (inside) { found = i; break; }
    }
    setHoveredTile(found);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          The Three Regular Tilings
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          The only three ways to tile the plane with a single regular polygon. Hover over a tile to highlight its vertex figure.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg cursor-pointer border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
            onMouseMove={handleCanvasInteraction}
            onClick={handleCanvasInteraction}
            onMouseLeave={() => setHoveredTile(-1)}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm font-medium text-foreground/80">Tiling:</span>
          {(['triangles', 'squares', 'hexagons'] as TilingType[]).map((t) => (
            <label key={t} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="tilingType"
                value={t}
                checked={tilingType === t}
                onChange={() => setTilingType(t)}
                className="accent-primary"
              />
              <span className="text-sm text-foreground/80 capitalize">
                {t} ({TILING_DATA[t].label})
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
