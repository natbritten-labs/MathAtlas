'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

// ---------------------------------------------------------------------------
// Ryu–Takayanagi Explorer
// ---------------------------------------------------------------------------
// Pick an interval on the boundary circle of an AdS time slice. The
// entanglement entropy of that interval in the boundary theory equals the
// length of the bulk minimal geodesic anchored to its endpoints, divided by
// 4 G Newton. Drag the endpoints and watch the geodesic and the entropy
// respond. Lengths are regularized with a UV cutoff (schematic units).
// ---------------------------------------------------------------------------

const EPSILON = 0.05; // UV cutoff for the regularized geodesic length

function normalizeAngle(a: number): number {
  let x = a;
  while (x > Math.PI) x -= 2 * Math.PI;
  while (x < -Math.PI) x += 2 * Math.PI;
  return x;
}

export function RyuTakayanagiExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef<0 | 1 | 2>(0);
  const geomRef = useRef({ cx: 0, cy: 0, R: 1 });

  const [theta1, setTheta1] = useState(0.6);
  const [theta2, setTheta2] = useState(2.4);

  // Interval = the shorter boundary arc between the endpoints
  const delta = Math.abs(normalizeAngle(theta2 - theta1));

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 440;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) / 2 - 30;
    geomRef.current = { cx, cy, R };

    const toPx = (x: number, y: number): [number, number] => [cx + x * R, cy - y * R];
    const boundaryPt = (th: number): [number, number] => toPx(Math.cos(th), Math.sin(th));

    // Signed short-way difference and geodesic geometry
    const d = normalizeAngle(theta2 - theta1);
    const half = Math.abs(d) / 2;
    const mid = theta1 + d / 2;

    // Sample the minimal geodesic (circle orthogonal to the boundary)
    const geoPts: Array<[number, number]> = [];
    const samples = 60;
    if (half > Math.PI / 2 - 0.015) {
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = (1 - t) * Math.cos(theta1) + t * Math.cos(theta2);
        const y = (1 - t) * Math.sin(theta1) + t * Math.sin(theta2);
        geoPts.push(toPx(x, y));
      }
    } else {
      const cDist = 1 / Math.cos(half);
      const gr = Math.tan(half);
      const gx = cDist * Math.cos(mid);
      const gy = cDist * Math.sin(mid);
      const a1 = Math.atan2(Math.sin(theta1) - gy, Math.cos(theta1) - gx);
      const a2raw = Math.atan2(Math.sin(theta2) - gy, Math.cos(theta2) - gx);
      let da = a2raw - a1;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      for (let i = 0; i <= samples; i++) {
        const a = a1 + da * (i / samples);
        geoPts.push(toPx(gx + gr * Math.cos(a), gy + gr * Math.sin(a)));
      }
    }

    // Entanglement wedge: boundary arc from theta1 to theta2 (short way),
    // then back along the geodesic
    ctx.beginPath();
    const arcSamples = 40;
    for (let i = 0; i <= arcSamples; i++) {
      const th = theta1 + d * (i / arcSamples);
      const [px, py] = boundaryPt(th);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = geoPts.length - 1; i >= 0; i--) {
      ctx.lineTo(geoPts[i][0], geoPts[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(99, 102, 241, 0.18)';
    ctx.fill();

    // Bulk disk outline
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Boundary interval A (short arc), highlighted
    ctx.beginPath();
    for (let i = 0; i <= arcSamples; i++) {
      const th = theta1 + d * (i / arcSamples);
      const [px, py] = boundaryPt(th);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Minimal geodesic
    ctx.beginPath();
    for (let i = 0; i < geoPts.length; i++) {
      const [px, py] = geoPts[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Endpoint handles
    for (const th of [theta1, theta2]) {
      const [px, py] = boundaryPt(th);
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#a5b4fc';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Labels
    const [lx, ly] = boundaryPt(mid);
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('interval A', cx + (lx - cx) * 1.14, cy + (ly - cy) * 1.14);

    const gm = geoPts[Math.floor(geoPts.length / 2)];
    ctx.fillStyle = '#22d3ee';
    ctx.font = '12px sans-serif';
    ctx.fillText('minimal geodesic γ', gm[0], gm[1] + 18);

    ctx.fillStyle = '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.fillText('bulk (AdS time slice)', cx, cy + R * 0.55);
    ctx.fillText('boundary (CFT)', cx, cy - R - 12);
  }, [theta1, theta2]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  const angleFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): number => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const { cx, cy } = geomRef.current;
    const x = e.clientX - rect.left - cx;
    const y = cy - (e.clientY - rect.top);
    return Math.atan2(y, x);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { cx, cy, R } = geomRef.current;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = (th: number): boolean => {
      const hx = cx + R * Math.cos(th);
      const hy = cy - R * Math.sin(th);
      return Math.hypot(px - hx, py - hy) < 20;
    };
    if (hit(theta1)) draggingRef.current = 1;
    else if (hit(theta2)) draggingRef.current = 2;
    else return;
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current === 0) return;
    const a = angleFromEvent(e);
    if (draggingRef.current === 1) setTheta1(a);
    else setTheta2(a);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = 0;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  // Regularized geodesic length and entropy (schematic units, cutoff EPSILON)
  const sinHalf = Math.sin(Math.max(delta, 0.02) / 2);
  const length = Math.max(2 * Math.log((2 / EPSILON) * sinHalf), 0);
  const entropy = length / 4; // in units of 1 / G_Newton

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas
          ref={canvasRef}
          className="w-full cursor-pointer"
          style={{ height: 440, touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">Interval size</span>
            <span className="text-indigo-500 dark:text-indigo-400">
              {((delta / (2 * Math.PI)) * 100).toFixed(0)}% of boundary
            </span>
          </div>
          <div>
            <span className="text-gray-500 block">Geodesic length (regularized)</span>
            <span className="text-cyan-600 dark:text-cyan-400">{length.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Entropy S = Length / 4G</span>
            <span className="text-foreground">{entropy.toFixed(2)}</span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          <strong>Drag the two handles</strong> to move the endpoints of the boundary
          interval. The cyan curve is the bulk geodesic of minimal length anchored to those
          endpoints; the Ryu–Takayanagi formula says the interval&apos;s entanglement entropy
          is this length divided by 4G. A bigger interval means a geodesic that dives deeper
          into the bulk — entanglement literally probes bulk geometry. Note the symmetry: an
          interval and its complement share the same geodesic, so S(A) = S(complement of A),
          exactly as required for a pure global state. The length is regularized with a UV
          cutoff &epsilon; = {EPSILON}; units are schematic.
        </p>
      </div>
    </div>
  );
}
