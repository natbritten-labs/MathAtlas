import * as THREE from 'three';
import { chance } from './place';

/** Chance numbers that the shaders smooth into noise */
export function grainOf(): THREE.DataTexture {
  const data = new Uint8Array(256 * 256 * 4);
  let s = 20261231;
  for (let i = 0; i < data.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; data[i] = s >>> 24; }
  const t = new THREE.DataTexture(data, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Four sprays of leaves. Red is how light a leaf is and green how much sun comes through it. */
export function sprays(): THREE.CanvasTexture {
  const wide = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = wide;
  const g = canvas.getContext('2d')!;
  const cell = wide / 2;
  for (let n = 0; n < 4; n++) {
    g.save();
    g.beginPath();
    g.rect((n % 2) * cell, Math.floor(n / 2) * cell, cell, cell);
    g.clip();
    g.translate(((n % 2) + 0.5) * cell, (Math.floor(n / 2) + 0.5) * cell);
    for (let i = 0; i < 26; i++) {
      const s = n * 100 + i;
      const a = i * 2.4 + chance(s);
      const r = cell * 0.37 * Math.sqrt((i + 0.5) / 26);
      const long = cell * (0.115 + 0.05 * chance(s + 0.3));
      g.save();
      g.translate(r * Math.cos(a), r * Math.sin(a));
      g.rotate(a + (chance(s + 0.6) - 0.5) * 1.8);
      const [light, thin] = [90 + 165 * chance(s + 0.8), 60 + 195 * chance(s + 0.9)];
      g.fillStyle = `rgb(${light} ${thin} 0)`;
      g.beginPath();
      g.moveTo(-long, 0);
      g.bezierCurveTo(-long * 0.3, -long * 0.75, long * 0.5, -long * 0.55, long, 0);
      g.bezierCurveTo(long * 0.5, long * 0.55, -long * 0.3, long * 0.75, -long, 0);
      g.fill();
      g.strokeStyle = `rgb(${light * 0.72} ${thin} 0)`;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-long, 0);
      g.lineTo(long, 0);
      g.stroke();
      g.restore();
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.premultiplyAlpha = false;
  t.anisotropy = 4;
  return t;
}
