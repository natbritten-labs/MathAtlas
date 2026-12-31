import * as THREE from 'three';

/** The figures and marks on the clock face, in white on black: 100 at the top, falling to 0 as the hand goes round */
export function drawFigures(size: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  const unit = size / 2.2; // the radius of the face
  g.fillStyle = g.strokeStyle = '#fff';
  for (let price = 0; price <= 100; price++) {
    const a = ((100 - price) / 100) * (11 / 12) * 2 * Math.PI;
    const [s, c] = [Math.sin(a), -Math.cos(a)];
    const [from, wide] = price % 10 === 0 ? [0.80, 0.016] : price % 5 === 0 ? [0.835, 0.009] : [0.852, 0.0042];
    g.lineWidth = wide * unit;
    g.beginPath();
    g.moveTo(s * from * unit, c * from * unit);
    g.lineTo(s * 0.88 * unit, c * 0.88 * unit);
    g.stroke();
    if (price % 10) continue;
    g.font = `${price % 50 ? 0.150 * unit : 0.175 * unit}px Didot, "Bodoni 72", "Playfair Display", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(price), s * 0.665 * unit, c * 0.665 * unit + 0.01 * unit);
  }
  g.lineWidth = 0.004 * unit;
  for (const r of [0.88, 0.40]) { g.beginPath(); g.arc(0, 0, r * unit, 0, 2 * Math.PI); g.stroke(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}
