'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 700;

/** Detector layer radii and colors */
const DETECTOR_LAYERS = [
  { name: 'Pixel Detector', innerR: 40, outerR: 65, color: 'rgba(139, 92, 246, 0.15)', labelColor: '#a78bfa' },
  { name: 'Silicon Tracker', innerR: 65, outerR: 130, color: 'rgba(59, 130, 246, 0.10)', labelColor: '#60a5fa' },
  { name: 'ECAL', innerR: 130, outerR: 190, color: 'rgba(34, 197, 94, 0.10)', labelColor: '#4ade80' },
  { name: 'HCAL', innerR: 190, outerR: 260, color: 'rgba(249, 115, 22, 0.10)', labelColor: '#fb923c' },
  { name: 'Solenoid', innerR: 260, outerR: 270, color: 'rgba(255, 255, 255, 0.06)', labelColor: '#9ca3af' },
  { name: 'Muon Chambers', innerR: 270, outerR: 330, color: 'rgba(244, 63, 94, 0.08)', labelColor: '#fb7185' },
];

type ParticleTrackType = 'electron' | 'muon' | 'hadron' | 'photon' | 'neutrino';

interface DetectorTrack {
  type: ParticleTrackType;
  angle: number; // radians from center
  charge: number; // -1, 0, +1
  energy: number; // arbitrary 0..1
  color: string;
  label: string;
}

function randomAngle(): number {
  return Math.random() * 2 * Math.PI;
}

function generateDetectorEvent(): DetectorTrack[] {
  const tracks: DetectorTrack[] = [];

  // Electrons (1-3)
  const nElectrons = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < nElectrons; i++) {
    tracks.push({
      type: 'electron',
      angle: randomAngle(),
      charge: Math.random() > 0.5 ? -1 : 1,
      energy: 0.3 + Math.random() * 0.7,
      color: PARTICLE_COLORS.lepton,
      label: Math.random() > 0.5 ? 'e\u207B' : 'e\u207A',
    });
  }

  // Muons (1-2)
  const nMuons = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < nMuons; i++) {
    tracks.push({
      type: 'muon',
      angle: randomAngle(),
      charge: Math.random() > 0.5 ? -1 : 1,
      energy: 0.4 + Math.random() * 0.6,
      color: '#60a5fa',
      label: Math.random() > 0.5 ? '\u03BC\u207B' : '\u03BC\u207A',
    });
  }

  // Hadron jets (2-4)
  const nJets = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < nJets; i++) {
    const jetAngle = randomAngle();
    const nTracks = 2 + Math.floor(Math.random() * 4);
    for (let j = 0; j < nTracks; j++) {
      tracks.push({
        type: 'hadron',
        angle: jetAngle + (Math.random() - 0.5) * 0.25,
        charge: [-1, 0, 1][Math.floor(Math.random() * 3)],
        energy: 0.2 + Math.random() * 0.5,
        color: PARTICLE_COLORS.quark,
        label: ['\u03C0\u207A', '\u03C0\u207B', '\u03C0\u2070', 'K\u207A', 'K\u207B', 'p'][Math.floor(Math.random() * 6)],
      });
    }
  }

  // Photons (1-2)
  const nPhotons = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < nPhotons; i++) {
    tracks.push({
      type: 'photon',
      angle: randomAngle(),
      charge: 0,
      energy: 0.3 + Math.random() * 0.7,
      color: '#fde68a',
      label: '\u03B3',
    });
  }

  // Neutrino (0-1, shown as missing ET)
  if (Math.random() > 0.3) {
    tracks.push({
      type: 'neutrino',
      angle: randomAngle(),
      charge: 0,
      energy: 0.4 + Math.random() * 0.6,
      color: '#9ca3af',
      label: '\u03BD',
    });
  }

  return tracks;
}

/**
 * DetectorEventDisplay -- ATLAS/CMS-style concentric ring detector cross-section.
 * Particle tracks radiate from the center outward through pixel detector, tracker,
 * ECAL, HCAL, and muon chambers with realistic energy deposit rendering.
 */
export function DetectorEventDisplay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [tracks, setTracks] = useState<DetectorTrack[]>(() => generateDetectorEvent());
  const [resetKey, setResetKey] = useState(0);

  const handleNewEvent = useCallback(() => {
    setTracks(generateDetectorEvent());
    setResetKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw detector layers (concentric rings)
      for (const layer of DETECTOR_LAYERS) {
        // Fill ring
        ctx.beginPath();
        ctx.arc(cx, cy, layer.outerR, 0, Math.PI * 2);
        ctx.arc(cx, cy, layer.innerR, 0, Math.PI * 2, true);
        ctx.fillStyle = layer.color;
        ctx.fill();

        // Ring borders
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(cx, cy, layer.outerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, layer.innerR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Layer labels (at 11 o'clock position)
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'left';
      for (const layer of DETECTOR_LAYERS) {
        const labelR = (layer.innerR + layer.outerR) / 2;
        const labelAngle = -Math.PI * 0.75; // upper-left
        const lx = cx + Math.cos(labelAngle) * labelR;
        const ly = cy + Math.sin(labelAngle) * labelR;
        ctx.fillStyle = layer.labelColor + '88';
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(labelAngle + Math.PI);
        fillMathText(ctx, layer.name, -ctx.measureText(layer.name).width / 2, 3);
        ctx.restore();
      }

      // Animation progress (tracks grow outward)
      const animProgress = Math.min(time * 0.8, 1);

      // Draw tracks
      for (const track of tracks) {
        drawTrack(ctx, cx, cy, track, animProgress);
      }

      // Central interaction point glow
      const ipGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 15);
      ipGlow.addColorStop(0, `rgba(255, 255, 255, ${0.8 * Math.max(0, 1 - time * 0.5)})`);
      ipGlow.addColorStop(0.5, `rgba(200, 200, 255, ${0.3 * Math.max(0, 1 - time * 0.5)})`);
      ipGlow.addColorStop(1, 'rgba(200, 200, 255, 0)');
      ctx.fillStyle = ipGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.fill();

      // IP marker
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 2, 0, Math.PI * 2);
      ctx.fill();

      // Title
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(139, 92, 246, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Detector Event Display', 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('ATLAS/CMS-style cross-section view', 16, 46);

      // Track count
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      fillMathText(ctx, `Tracks: ${tracks.length}`, WIDTH - 130, 28);

      // Legend
      const legend: { label: string; color: string; desc: string }[] = [
        { label: 'e^{\u00B1}', color: PARTICLE_COLORS.lepton, desc: 'Electron: curved, stops in ECAL' },
        { label: '\u03BC^{\u00B1}', color: '#60a5fa', desc: 'Muon: through all layers' },
        { label: 'h^{\u00B1}', color: PARTICLE_COLORS.quark, desc: 'Hadron jet: ECAL + HCAL' },
        { label: '\u03B3', color: '#fde68a', desc: 'Photon: straight, ECAL deposit' },
        { label: '\u03BD', color: '#9ca3af', desc: 'Neutrino: missing E_T (dashed)' },
      ];

      ctx.font = '10px sans-serif';
      legend.forEach((item, i) => {
        const ly = HEIGHT - 90 + i * 16;
        ctx.fillStyle = item.color;
        ctx.font = 'bold 11px monospace';
        fillMathText(ctx, item.label, 16, ly + 9);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px sans-serif';
        fillMathText(ctx, item.desc, 36, ly + 9);
      });

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [tracks, resetKey]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <ActionButton primary tone="violet" onClick={handleNewEvent}>
          New Event
        </ActionButton>
        <span className="text-gray-500 text-xs">
          Each event shows randomized particle tracks through detector layers
        </span>
      </div>
    </div>
  );
}

/** Draw a single particle track with detector-appropriate behavior */
function drawTrack(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  track: DetectorTrack,
  animProgress: number,
) {
  const ecalInner = 130;
  const ecalOuter = 190;
  const hcalInner = 190;
  const hcalOuter = 260;
  const muonOuter = 330;

  // Determine how far the track extends
  let maxR: number;
  switch (track.type) {
    case 'electron':
      maxR = ecalInner + 20; // stops in ECAL
      break;
    case 'muon':
      maxR = muonOuter; // goes through everything
      break;
    case 'hadron':
      maxR = hcalOuter - 10; // stops in HCAL
      break;
    case 'photon':
      maxR = ecalInner + 20; // stops in ECAL
      break;
    case 'neutrino':
      maxR = muonOuter + 20; // escapes
      break;
    default:
      maxR = ecalOuter;
  }

  const currentMaxR = maxR * animProgress;
  const steps = 120;
  const curvature = track.charge * 0.003 * (1 / (track.energy + 0.3));

  // Neutrinos are dashed
  if (track.type === 'neutrino') {
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = track.color + '88';
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const r = t * currentMaxR;
      const angle = track.angle;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // "Missing ET" arrow at end
    if (animProgress > 0.8) {
      const endR = currentMaxR;
      const endX = cx + Math.cos(track.angle) * endR;
      const endY = cy + Math.sin(track.angle) * endR;

      // Arrow head
      const arrowLen = 12;
      const arrowAngle = 0.4;
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(
        endX - Math.cos(track.angle - arrowAngle) * arrowLen,
        endY - Math.sin(track.angle - arrowAngle) * arrowLen,
      );
      ctx.lineTo(endX, endY);
      ctx.lineTo(
        endX - Math.cos(track.angle + arrowAngle) * arrowLen,
        endY - Math.sin(track.angle + arrowAngle) * arrowLen,
      );
      ctx.stroke();

      // Label
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px monospace';
      ctx.save();
      ctx.translate(endX, endY);
      const labelAngle = track.angle;
      ctx.rotate(labelAngle > Math.PI / 2 || labelAngle < -Math.PI / 2 ? labelAngle + Math.PI : labelAngle);
      fillMathText(ctx, 'missing E_T', 5, -6);
      ctx.restore();
    }
    return;
  }

  // Draw curved/straight track through inner detector
  ctx.lineWidth = track.type === 'muon' ? 2 : 1.5;

  // Track path points
  const points: { x: number; y: number; r: number }[] = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const r = t * currentMaxR;
    // Sagitta curvature: transverse displacement proportional to r^2
    const sag = curvature * r * r * 0.01;
    const perpAngle = track.angle + Math.PI / 2;
    const x = cx + Math.cos(track.angle) * r + Math.cos(perpAngle) * sag;
    const y = cy + Math.sin(track.angle) * r + Math.sin(perpAngle) * sag;
    points.push({ x, y, r });
  }

  // Glow layer
  ctx.strokeStyle = track.color + '30';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    if (i === 0) ctx.moveTo(points[i].x, points[i].y);
    else ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Core track
  ctx.strokeStyle = track.color + 'cc';
  ctx.lineWidth = track.type === 'muon' ? 2 : 1.5;
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    if (points[i].r > currentMaxR) break;
    if (i === 0) ctx.moveTo(points[i].x, points[i].y);
    else ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Energy deposits
  if (animProgress > 0.5) {
    const depositAlpha = Math.min(1, (animProgress - 0.5) * 3);

    // ECAL deposit (electrons, photons, hadrons)
    if (track.type === 'electron' || track.type === 'photon' || track.type === 'hadron') {
      const depositR = (ecalInner + ecalOuter) / 2;
      const depositSize = 12 + track.energy * 18;
      const dx = cx + Math.cos(track.angle) * depositR;
      const dy = cy + Math.sin(track.angle) * depositR;

      const depColor = track.type === 'hadron' ? '#fb923c' : '#4ade80';
      const depGlow = ctx.createRadialGradient(dx, dy, 0, dx, dy, depositSize);
      depGlow.addColorStop(0, depColor + Math.round(depositAlpha * 200).toString(16).padStart(2, '0'));
      depGlow.addColorStop(0.4, depColor + Math.round(depositAlpha * 100).toString(16).padStart(2, '0'));
      depGlow.addColorStop(1, depColor + '00');
      ctx.fillStyle = depGlow;
      ctx.beginPath();
      ctx.arc(dx, dy, depositSize, 0, Math.PI * 2);
      ctx.fill();
    }

    // HCAL deposit (hadrons only)
    if (track.type === 'hadron') {
      const depositR = (hcalInner + hcalOuter) / 2;
      const depositSize = 15 + track.energy * 20;
      const dx = cx + Math.cos(track.angle) * depositR;
      const dy = cy + Math.sin(track.angle) * depositR;

      const depGlow = ctx.createRadialGradient(dx, dy, 0, dx, dy, depositSize);
      depGlow.addColorStop(0, '#f97316' + Math.round(depositAlpha * 180).toString(16).padStart(2, '0'));
      depGlow.addColorStop(0.4, '#f97316' + Math.round(depositAlpha * 80).toString(16).padStart(2, '0'));
      depGlow.addColorStop(1, '#f9731600');
      ctx.fillStyle = depGlow;
      ctx.beginPath();
      ctx.arc(dx, dy, depositSize, 0, Math.PI * 2);
      ctx.fill();
    }

    // Muon chamber hits
    if (track.type === 'muon') {
      const hitCount = 3;
      for (let h = 0; h < hitCount; h++) {
        const hitR = 280 + h * 18;
        const hx = cx + Math.cos(track.angle) * hitR;
        const hy = cy + Math.sin(track.angle) * hitR;

        ctx.fillStyle = '#fb7185' + Math.round(depositAlpha * 200).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.arc(hx, hy, 3, 0, Math.PI * 2);
        ctx.fill();

        // Hit glow
        const mGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 8);
        mGlow.addColorStop(0, '#fb7185' + Math.round(depositAlpha * 80).toString(16).padStart(2, '0'));
        mGlow.addColorStop(1, '#fb718500');
        ctx.fillStyle = mGlow;
        ctx.beginPath();
        ctx.arc(hx, hy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Track label near start
  if (animProgress > 0.3) {
    const labelR = 50;
    const lx = cx + Math.cos(track.angle) * labelR;
    const ly = cy + Math.sin(track.angle) * labelR;
    ctx.fillStyle = track.color + 'aa';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    fillMathText(ctx, track.label, lx, ly - 6);
    ctx.textAlign = 'left';
  }
}
