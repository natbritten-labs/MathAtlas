/**
 * Greedy label placement for scatter plots: each label sits to the right of its point (or to the
 * left near the right edge) and is pushed down, then up, until it no longer overlaps a label
 * already placed. Good enough for a few dozen words.
 */

export interface PlacedLabel {
  x: number;
  y: number;
  anchor: 'start' | 'end';
  /** True when the label moved far enough from its point to need a leader line. */
  moved: boolean;
}

export function placeLabels(points: readonly { x: number; y: number; text: string }[], width: number, height: number, fontSize: number): PlacedLabel[] {
  const charW = fontSize * 0.6;
  const lineH = fontSize + 2;
  const boxes: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const order = points.map((_, i) => i).sort((a, b) => points[a].y - points[b].y);
  const out: PlacedLabel[] = new Array(points.length);
  for (const i of order) {
    const p = points[i];
    const w = p.text.length * charW;
    const anchor = p.x + 8 + w > width - 2 ? 'end' : 'start';
    const x0 = anchor === 'start' ? p.x + 7 : p.x - 7 - w;
    const free = (y: number) => y - lineH >= 0 && y <= height && !boxes.some((b) => b.x0 < x0 + w && x0 < b.x1 && b.y0 < y && y - lineH < b.y1);
    let y = p.y + fontSize / 2 - 1;
    for (let k = 1; k < 40 && !free(y); k++) {
      const down = p.y + fontSize / 2 - 1 + Math.ceil(k / 2) * lineH * (k % 2 ? 1 : -1);
      if (free(down)) {
        y = down;
        break;
      }
    }
    boxes.push({ x0, x1: x0 + w, y0: y - lineH, y1: y });
    out[i] = { x: anchor === 'start' ? p.x + 7 : p.x - 7, y, anchor, moved: Math.abs(y - (p.y + fontSize / 2 - 1)) > lineH * 0.9 };
  }
  return out;
}
