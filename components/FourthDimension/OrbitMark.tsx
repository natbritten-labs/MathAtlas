'use client';

import { useEffect, useState } from 'react';
import { initial, view } from '@/lib/fourth-dimension/lab';

// A brief double rotation on entry. Render the initial frame on the server
// without loading Three.js on the overview.
export function OrbitMark() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 4400);
      setPhase(180 * (1 - Math.cos(Math.PI * t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  const { points, edges } = view('box', { ...initial('box'), angles: [0, 0, phase / 2, phase, 0, 0] });
  return (
    <svg
      width="104"
      height="104"
      viewBox="-1.1 -1.1 2.2 2.2"
      aria-hidden
      className="drop-shadow-[0_0_8px_#22d3ee66]"
    >
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={points[a][0]}
          y1={-points[a][1]}
          x2={points[b][0]}
          y2={-points[b][1]}
          stroke={points[a][3] + points[b][3] > 0 ? '#67e8f9' : '#a78bfa'}
          strokeWidth=".035"
        />
      ))}
      {points.map(([x, y], i) => (
        <circle key={i} cx={x} cy={-y} r=".05" fill="#ecfeff" />
      ))}
    </svg>
  );
}
