'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Superpartner Carousel
// ---------------------------------------------------------------------------
// A spin-spectrum chart of Standard Model particles. Toggling SUSY overlays
// the superpartner spectrum (each partner shifted by half a unit of spin),
// with connecting arcs. A carousel below steps through each pair.
// ---------------------------------------------------------------------------

interface PartnerPair {
  particle: string;
  sparticle: string;
  particleSpin: number;
  sparticleSpin: number;
  kind: 'fermion' | 'boson';
  note: string;
}

const PAIRS: PartnerPair[] = [
  {
    particle: 'electron',
    sparticle: 'selectron',
    particleSpin: 0.5,
    sparticleSpin: 0,
    kind: 'fermion',
    note: 'The electron (a matter fermion) is paired with the selectron, a spin-0 boson carrying the same charge.',
  },
  {
    particle: 'quark',
    sparticle: 'squark',
    particleSpin: 0.5,
    sparticleSpin: 0,
    kind: 'fermion',
    note: 'Each quark flavor gets a scalar squark partner. None has been seen — SUSY must be broken at accessible energies.',
  },
  {
    particle: 'neutrino',
    sparticle: 'sneutrino',
    particleSpin: 0.5,
    sparticleSpin: 0,
    kind: 'fermion',
    note: 'The nearly massless neutrino pairs with the sneutrino, a neutral scalar.',
  },
  {
    particle: 'photon',
    sparticle: 'photino',
    particleSpin: 1,
    sparticleSpin: 0.5,
    kind: 'boson',
    note: 'The photon (a force boson) is paired with the photino, a spin-1/2 fermion — a candidate ingredient of dark matter.',
  },
  {
    particle: 'gluon',
    sparticle: 'gluino',
    particleSpin: 1,
    sparticleSpin: 0.5,
    kind: 'boson',
    note: 'The eight gluons of the strong force pair with fermionic gluinos.',
  },
  {
    particle: 'Higgs',
    sparticle: 'higgsino',
    particleSpin: 0,
    sparticleSpin: 0.5,
    kind: 'boson',
    note: 'The scalar Higgs pairs with the higgsino. SUSY actually stabilizes the Higgs mass against quantum corrections.',
  },
  {
    particle: 'graviton',
    sparticle: 'gravitino',
    particleSpin: 2,
    sparticleSpin: 1.5,
    kind: 'boson',
    note: 'The graviton of spin 2 pairs with the spin-3/2 gravitino — the signature of supergravity.',
  },
];

const FERMION_COLOR = '#22d3ee'; // cyan
const BOSON_COLOR = '#a78bfa'; // violet
const SPARTNER_COLOR = '#f472b6'; // pink

function spinLabel(s: number): string {
  if (s === 0.5) return '1/2';
  if (s === 1.5) return '3/2';
  return s.toString();
}

export function SuperpartnerCarousel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const susyAlphaRef = useRef(0); // animated 0..1
  const susyOnRef = useRef(false);
  const selectedRef = useRef(0);

  const [susyOn, setSusyOn] = useState(false);
  const [selected, setSelected] = useState(0);

  useEffect(() => { susyOnRef.current = susyOn; }, [susyOn]);
  useEffect(() => { selectedRef.current = selected; }, [selected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    let W = parent.clientWidth;
    const H = 340;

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

      // Ease susy overlay alpha toward target
      const target = susyOnRef.current ? 1 : 0;
      susyAlphaRef.current += (target - susyAlphaRef.current) * 0.08;
      const a = susyAlphaRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const pad = { top: 34, right: 30, bottom: 44, left: 30 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      // Spin axis: 0 .. 2 mapped horizontally
      const toX = (spin: number) => pad.left + (spin / 2) * plotW;

      // Grid columns for each spin value
      const spins = [0, 0.5, 1, 1.5, 2];
      ctx.strokeStyle = '#1e1e3a';
      ctx.lineWidth = 1;
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      for (const s of spins) {
        const x = toX(s);
        ctx.beginPath();
        ctx.moveTo(x, pad.top);
        ctx.lineTo(x, pad.top + plotH);
        ctx.stroke();
        ctx.fillStyle = '#6b7280';
        ctx.fillText(`spin ${spinLabel(s)}`, x, H - 18);
      }

      // Title row
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Standard Model particles', pad.left, 20);
      if (a > 0.02) {
        ctx.fillStyle = `rgba(244, 114, 182, ${a})`;
        ctx.textAlign = 'right';
        ctx.fillText('superpartners (SUSY)', W - pad.right, 20);
      }

      // Rows: one per pair
      const rowH = plotH / PAIRS.length;
      const sel = selectedRef.current;

      PAIRS.forEach((pair, i) => {
        const y = pad.top + rowH * (i + 0.5);
        const isSel = i === sel;
        const px = toX(pair.particleSpin);
        const sx = toX(pair.sparticleSpin);

        // Connecting arc (only when SUSY visible)
        if (a > 0.02) {
          ctx.strokeStyle = `rgba(244, 114, 182, ${0.35 * a * (isSel ? 1.6 : 1)})`;
          ctx.lineWidth = isSel ? 1.6 : 1;
          ctx.beginPath();
          ctx.moveTo(px, y);
          ctx.quadraticCurveTo((px + sx) / 2, y - rowH * 0.5, sx, y);
          ctx.stroke();
        }

        // Particle dot
        const baseColor = pair.kind === 'fermion' ? FERMION_COLOR : BOSON_COLOR;
        const r = isSel ? 7 : 5;
        if (isSel) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 4);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.12 + 0.12 * pulse})`;
          ctx.beginPath();
          ctx.arc(px, y, r + 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.arc(px, y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isSel ? '#ffffff' : '#9ca3af';
        ctx.font = isSel ? 'bold 11px sans-serif' : '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pair.particle, px, y - r - 6);

        // Superpartner dot (fades in)
        if (a > 0.02) {
          ctx.globalAlpha = a;
          if (isSel) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 4);
            ctx.fillStyle = `rgba(244, 114, 182, ${0.15 + 0.12 * pulse})`;
            ctx.beginPath();
            ctx.arc(sx, y, r + 6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.strokeStyle = SPARTNER_COLOR;
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.arc(sx, y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = `rgba(244, 114, 182, 0.35)`;
          ctx.beginPath();
          ctx.arc(sx, y, r - 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isSel ? '#f9a8d4' : '#9d5a7c';
          ctx.font = isSel ? 'bold 11px sans-serif' : '11px sans-serif';
          ctx.fillText(pair.sparticle, sx, y + r + 14);
          ctx.globalAlpha = 1;
        }
      });
    };

    draw();

    const handleResize = () => setup();
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const pair = PAIRS[selected];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 340 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={susyOn} onPressedChange={() => setSusyOn(!susyOn)} size="default">
            {susyOn ? 'SUSY: ON' : 'SUSY: OFF'}
          </ToggleButton>
          <span className="text-xs text-muted-foreground">
            Toggle supersymmetry to overlay the superpartner spectrum
          </span>
        </div>

        {/* Carousel */}
        <div className="flex items-center gap-3">
          <ActionButton
            onClick={() => setSelected((selected + PAIRS.length - 1) % PAIRS.length)}
            size="default"
            aria-label="Previous pair"
          >
            &larr;
          </ActionButton>
          <div className="flex-1 bg-gray-100 dark:bg-gray-900/60 rounded-md p-3">
            <div className="flex flex-wrap items-baseline gap-x-3 text-sm font-mono">
              <span className="text-cyan-500 dark:text-cyan-400 font-bold">{pair.particle}</span>
              <span className="text-gray-500">spin {spinLabel(pair.particleSpin)}</span>
              <span className="text-gray-400">&harr;</span>
              <span className="text-pink-500 dark:text-pink-400 font-bold">{pair.sparticle}</span>
              <span className="text-gray-500">spin {spinLabel(pair.sparticleSpin)}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{pair.note}</p>
          </div>
          <ActionButton
            onClick={() => setSelected((selected + 1) % PAIRS.length)}
            size="default"
            aria-label="Next pair"
          >
            &rarr;
          </ActionButton>
        </div>

        <p className="text-xs text-gray-500">
          Supersymmetry pairs every boson with a fermion of spin differing by 1/2, and vice versa.
          Cyan dots are fermions, violet dots are bosons; dashed pink circles are the hypothetical
          superpartners. On the string, this same pairing is what removes the tachyon and drops
          the critical dimension from 26 to 10.
        </p>
      </div>
    </div>
  );
}
