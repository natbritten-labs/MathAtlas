import * as THREE from 'three';
import { nameOf } from '@/lib/set-theory/gates';

/** Gates in each row whose numbers can be read, and the sheet they are written on */
const NAMED = 40;
const ROWS = 3;
const SHEET = { across: 8, down: 15 };
const GREAT_SHEET = { across: 4, down: 2 };

/** A sheet of short texts for the boards on the gates, in cells of the same size */
function sheet({ across, down }: { across: number; down: number }, wide: number, high: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [across * wide, down * high];
  const pen = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return {
    texture,
    cells: new THREE.Vector2(across, down),
    write(texts: string[], size: number) {
      pen.fillStyle = '#000';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.fillStyle = '#fff';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      texts.forEach((text, i) => {
        // Long names are written smaller
        pen.font = `${size}px Georgia, serif`;
        const fit = Math.min(1, (wide * 0.82) / pen.measureText(text).width);
        pen.font = `${size * fit}px Georgia, serif`;
        pen.fillText(text, ((i % across) + 0.5) * wide, (Math.floor(i / across) + 0.54) * high);
      });
      texture.needsUpdate = true;
    },
  };
}

/** Where a gate's name is on its sheet, for the rows near the walker (−1, 0 and 1), or −1 */
export const cellOf = (row: number, step: number) => (row >= -1 && row < ROWS - 1 && step < NAMED ? (row + 1) * NAMED + step : -1);
export const greatCellOf = (row: number) => (row >= -1 && row <= 5 ? row + 1 : -1);
export const SUMMIT_CELL = 7;

export function createNames(small: boolean) {
  const k = small ? 0.5 : 1;
  const plain = sheet(SHEET, 256 * k, 128 * k);
  const great = sheet(GREAT_SHEET, 512 * k, 512 * k);
  return {
    plain, great,
    /** Write the names again, for when `first` rows have been left behind */
    from(first: number) {
      const name = (row: number, step: number) => (row + first < 0 ? '' : nameOf({ row: row + first, step }));
      plain.write(Array.from({ length: ROWS * NAMED }, (_, i) => name(Math.floor(i / NAMED) - 1, i % NAMED)), 92 * k);
      great.write([...Array.from({ length: 7 }, (_, i) => name(i - 1, 0)), 'ω²'], 330 * k);
    },
    dispose() { plain.texture.dispose(); great.texture.dispose(); },
  };
}
