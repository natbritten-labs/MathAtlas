/**
 * Feynman Diagram Utilities
 * Rendering helpers and validation for Feynman diagrams
 */

import { PropagatorType, FeynmanDiagram } from './types';

/**
 * Draw a propagator line on a Canvas 2D context
 */
export function drawPropagator(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number,
  x2: number, y2: number,
  type: PropagatorType,
  color: string = '#fff',
  lineWidth: number = 2,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';

  switch (type) {
    case 'fermion':
      drawSolidLine(ctx, x1, y1, x2, y2);
      drawArrow(ctx, x1, y1, x2, y2, color);
      break;
    case 'photon':
      drawWavyLine(ctx, x1, y1, x2, y2);
      break;
    case 'gluon':
      drawCoiledLine(ctx, x1, y1, x2, y2);
      break;
    case 'weak_boson':
      drawWavyLine(ctx, x1, y1, x2, y2);
      break;
    case 'higgs':
      drawDashedLine(ctx, x1, y1, x2, y2);
      break;
    case 'scalar':
      drawDashedLine(ctx, x1, y1, x2, y2);
      break;
  }

  ctx.restore();
}

function drawSolidLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const arrowSize = 8;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(
    mx + arrowSize * Math.cos(angle),
    my + arrowSize * Math.sin(angle),
  );
  ctx.lineTo(
    mx - arrowSize * Math.cos(angle) + arrowSize * 0.5 * Math.cos(angle + Math.PI / 2),
    my - arrowSize * Math.sin(angle) + arrowSize * 0.5 * Math.sin(angle + Math.PI / 2),
  );
  ctx.lineTo(
    mx - arrowSize * Math.cos(angle) - arrowSize * 0.5 * Math.cos(angle + Math.PI / 2),
    my - arrowSize * Math.sin(angle) - arrowSize * 0.5 * Math.sin(angle + Math.PI / 2),
  );
  ctx.closePath();
  ctx.fill();
}

export function drawWavyLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const amplitude = 6;
  const frequency = Math.max(4, Math.round(dist / 12));
  const nx = -dy / dist;
  const ny = dx / dist;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i <= frequency * 2; i++) {
    const t = i / (frequency * 2);
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    const offset = Math.sin(i * Math.PI) * amplitude;
    ctx.lineTo(px + nx * offset, py + ny * offset);
  }
  ctx.stroke();
}

function drawCoiledLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const loops = Math.max(4, Math.round(dist / 10));
  const amplitude = 7;
  const nx = -dy / dist;
  const ny = dx / dist;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const steps = loops * 20;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    const loopAngle = t * loops * 2 * Math.PI;
    const offset = Math.sin(loopAngle) * amplitude * (1 - 0.3 * Math.cos(loopAngle));
    ctx.lineTo(px + nx * offset, py + ny * offset);
  }
  ctx.stroke();
}

function drawDashedLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * Draw a vertex dot
 */
export function drawVertex(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number = 4, color: string = '#fff') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Common Feynman diagram templates
 */
export const COMMON_DIAGRAMS: FeynmanDiagram[] = [
  {
    name: 'Electron-Electron Scattering (M\u00F8ller)',
    description: 'Two electrons exchange a virtual photon',
    vertices: [
      { id: 'v1', x: 0.3, y: 0.3, type: 'interaction' },
      { id: 'v2', x: 0.7, y: 0.7, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p2', from: 'v1', to: 'out1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p3', from: 'in2', to: 'v2', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p4', from: 'v2', to: 'out2', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p5', from: 'v1', to: 'v2', particleId: 'photon', type: 'photon', label: '\u03B3' },
    ],
  },
  {
    name: 'Electron-Positron Annihilation',
    description: 'e\u207Be\u207A \u2192 \u03B3\u03B3',
    vertices: [
      { id: 'v1', x: 0.4, y: 0.5, type: 'interaction' },
      { id: 'v2', x: 0.6, y: 0.5, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p2', from: 'v1', to: 'in2', particleId: 'electron', type: 'fermion', label: 'e\u207A' },
      { id: 'p3', from: 'v1', to: 'v2', particleId: 'electron', type: 'fermion' },
      { id: 'p4', from: 'v2', to: 'out1', particleId: 'photon', type: 'photon', label: '\u03B3' },
      { id: 'p5', from: 'v2', to: 'out2', particleId: 'photon', type: 'photon', label: '\u03B3' },
    ],
  },
  {
    name: 'Beta Decay',
    description: 'Neutron decays via W boson: n \u2192 p + e\u207B + \u03BD\u0304\u2091',
    vertices: [
      { id: 'v1', x: 0.35, y: 0.5, type: 'interaction' },
      { id: 'v2', x: 0.65, y: 0.5, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'down', type: 'fermion', label: 'd' },
      { id: 'p2', from: 'v1', to: 'out1', particleId: 'up', type: 'fermion', label: 'u' },
      { id: 'p3', from: 'v1', to: 'v2', particleId: 'w-boson', type: 'weak_boson', label: 'W\u207B' },
      { id: 'p4', from: 'v2', to: 'out2', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p5', from: 'out3', to: 'v2', particleId: 'electron-neutrino', type: 'fermion', label: '\u03BD\u0304\u2091' },
    ],
  },
  {
    name: 'Quark-Gluon Scattering',
    description: 'A quark scatters off another quark via gluon exchange',
    vertices: [
      { id: 'v1', x: 0.3, y: 0.3, type: 'interaction' },
      { id: 'v2', x: 0.7, y: 0.7, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'up', type: 'fermion', label: 'q' },
      { id: 'p2', from: 'v1', to: 'out1', particleId: 'up', type: 'fermion', label: 'q' },
      { id: 'p3', from: 'in2', to: 'v2', particleId: 'up', type: 'fermion', label: 'q' },
      { id: 'p4', from: 'v2', to: 'out2', particleId: 'up', type: 'fermion', label: 'q' },
      { id: 'p5', from: 'v1', to: 'v2', particleId: 'gluon', type: 'gluon', label: 'g' },
    ],
  },
  {
    name: 'Higgs to Two Photons',
    description: 'H \u2192 \u03B3\u03B3 via top quark loop',
    vertices: [
      { id: 'v1', x: 0.3, y: 0.5, type: 'interaction' },
      { id: 'v2', x: 0.5, y: 0.3, type: 'interaction' },
      { id: 'v3', x: 0.5, y: 0.7, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'higgs', type: 'higgs', label: 'H' },
      { id: 'p2', from: 'v1', to: 'v2', particleId: 'top', type: 'fermion', label: 't' },
      { id: 'p3', from: 'v2', to: 'v3', particleId: 'top', type: 'fermion', label: 't' },
      { id: 'p4', from: 'v3', to: 'v1', particleId: 'top', type: 'fermion', label: 't' },
      { id: 'p5', from: 'v2', to: 'out1', particleId: 'photon', type: 'photon', label: '\u03B3' },
      { id: 'p6', from: 'v3', to: 'out2', particleId: 'photon', type: 'photon', label: '\u03B3' },
    ],
  },
];
