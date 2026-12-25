import type { Frame } from '@/lib/cosmology/web';

/** Put the picture of a flat box, made where the box was grown, on a canvas. */
export function paintBox(b: Frame, cv: HTMLCanvasElement) {
  cv.width = cv.height = b.mesh;
  cv.getContext('2d')?.putImageData(new ImageData(b.picture, b.mesh, b.mesh), 0, 0);
}
