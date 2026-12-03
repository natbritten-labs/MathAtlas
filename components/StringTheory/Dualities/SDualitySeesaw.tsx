'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// S-Duality Seesaw
// ---------------------------------------------------------------------------
// A seesaw balancing fundamental strings (mass ~ 1/alpha', independent of g)
// against solitonic objects (mass ~ 1/g). As the coupling g crosses 1 the
// two trade places as "the light, easy degrees of freedom", and the easy
// description flips from perturbative strings to the S-dual theory.
// ---------------------------------------------------------------------------

export function SDualitySeesaw() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const logGRef = useRef(-1);
  const tiltRef = useRef(0); // animated tilt

  const [logG, setLogG] = useState(-1); // g = 10^logG
  useEffect(() => { logGRef.current = logG; }, [logG]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    let W = parent.clientWidth;
    const H = 380;

    const setup = () => {
      W = parent.clientWidth;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
    };
    setup();

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      t += 1 / 60;

      const lg = logGRef.current;
      const g = Math.pow(10, lg);

      // String mass ~ 1 (fixed); soliton mass ~ 1/g. Tilt toward the heavier side.
      // Positive tilt = right (soliton) side down.
      const targetTilt = Math.max(-1, Math.min(1, -lg / 1.5)) * 0.16;
      tiltRef.current += (targetTilt - tiltRef.current) * 0.08;
      const tilt = tiltRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H * 0.52;
      const beamLen = Math.min(W * 0.68, 480);

      // Pivot
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 26, cy + 60);
      ctx.lineTo(cx + 26, cy + 60);
      ctx.closePath();
      ctx.fill();

      // Ground
      ctx.strokeStyle = '#1e1e3a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - beamLen * 0.7, cy + 60);
      ctx.lineTo(cx + beamLen * 0.7, cy + 60);
      ctx.stroke();

      // Beam
      const lx = cx - (beamLen / 2) * Math.cos(tilt);
      const ly = cy - (beamLen / 2) * Math.sin(tilt);
      const rx = cx + (beamLen / 2) * Math.cos(tilt);
      const ry = cy + (beamLen / 2) * Math.sin(tilt);
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // Masses (log scale radii)
      const stringMass = 1;
      const solitonMass = 1 / g;
      const massRadius = (m: number) => 14 + 13 * Math.max(0, Math.min(3, Math.log10(m) + 2));

      const wob = Math.sin(t * 2) * 2;

      // Left pan: fundamental string (wiggly loop icon)
      const srad = massRadius(stringMass);
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const rr = srad + 3.5 * Math.sin(4 * a + t * 3);
        const px = lx + Math.cos(a) * rr;
        const py = ly - srad - 12 + wob + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#a5b4fc';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('fundamental string', lx, ly + 26);
      ctx.font = '10px monospace';
      ctx.fillStyle = '#818cf8';
      ctx.fillText('mass ~ 1  (fixed)', lx, ly + 42);

      // Right pan: solitonic object (filled blob with spikes)
      const drad = massRadius(solitonMass);
      const grad = ctx.createRadialGradient(rx, ry - drad - 12 - wob, 2, rx, ry - drad - 12 - wob, drad + 6);
      grad.addColorStop(0, 'rgba(244, 114, 182, 0.95)');
      grad.addColorStop(1, 'rgba(244, 114, 182, 0.15)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rx, ry - drad - 12 - wob, drad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, ry - drad - 12 - wob, drad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f9a8d4';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('solitonic object (D-brane)', rx, ry + 26);
      ctx.font = '10px monospace';
      ctx.fillStyle = '#f472b6';
      ctx.fillText(`mass ~ 1/g = ${solitonMass >= 100 ? solitonMass.toFixed(0) : solitonMass.toFixed(2)}`, rx, ry + 42);

      // Coupling readout
      ctx.fillStyle = '#9ca3af';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`coupling g = ${g >= 100 ? g.toFixed(0) : g >= 10 ? g.toFixed(1) : g.toFixed(3)}`, cx, 28);

      // "Which description is easy?" indicator
      let verdict: string;
      let verdictColor: string;
      if (lg < -0.15) {
        verdict = 'Weak coupling: perturbative strings are the easy description';
        verdictColor = '#818cf8';
      } else if (lg > 0.15) {
        verdict = 'Strong coupling: switch to the S-dual theory — solitons become light strings';
        verdictColor = '#f472b6';
      } else {
        verdict = 'g near 1: neither description is easy — dualities are the only guide';
        verdictColor = '#fbbf24';
      }
      ctx.fillStyle = verdictColor;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(verdict, cx, H - 44);

      ctx.fillStyle = '#6b7280';
      ctx.font = '11px sans-serif';
      ctx.fillText('S-duality: g  ↔  1/g     |     IIB ↔ IIB (self-dual)     |     Type I ↔ heterotic SO(32)', cx, H - 22);
    };

    draw();

    const handleResize = () => setup();
    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const g = Math.pow(10, logG);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 380 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              String coupling g: {g >= 100 ? g.toFixed(0) : g >= 10 ? g.toFixed(1) : g.toFixed(3)}
              <span className="text-muted-foreground ml-2 text-xs">(log scale)</span>
            </label>
            <RangeInput
              min={-2}
              max={2}
              step={0.02}
              value={logG}
              onChange={(e) => setLogG(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex gap-3">
            <ActionButton onClick={() => setLogG(0)} size="default">
              g = 1 (balance point)
            </ActionButton>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          The fundamental string&apos;s mass scale is set by the tension 1/&#945;&#8242; and does not
          care about the coupling. Solitonic objects — like D-branes — have mass proportional to
          1/g, so at weak coupling they are enormously heavy and ignorable, while at strong
          coupling they become the <em>lightest</em> objects in the theory. S-duality says the
          strongly coupled theory, described in terms of its light solitons, is exactly a weakly
          coupled string theory again: IIB maps to itself, and Type I trades places with
          heterotic SO(32).
        </p>
      </div>
    </div>
  );
}
