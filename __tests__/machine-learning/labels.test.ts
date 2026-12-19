import { describe, expect, it } from 'vitest';
import { placeLabels } from '@/components/MachineLearning/shared/labels';

describe('placeLabels', () => {
  const font = 11;
  const box = (p: { x: number; y: number }, l: ReturnType<typeof placeLabels>[number], text: string) => {
    const w = text.length * font * 0.6;
    const x0 = l.anchor === 'start' ? l.x : l.x - w;
    return { x0, x1: x0 + w, y0: l.y - font - 2, y1: l.y, px: p.x, py: p.y };
  };

  it('keeps labels apart from each other and from other words’ markers in a tight cluster', () => {
    const words = ['bread', 'apples', 'fish', 'cheese', 'man', 'boy', 'king', 'prince'];
    const pts = words.map((text, i) => ({ x: 100 + (i % 3) * 6, y: 100 + Math.floor(i / 3) * 5, text }));
    const placed = placeLabels(pts, 300, 300, font);
    const boxes = pts.map((p, i) => box(p, placed[i], p.text));
    for (let i = 0; i < boxes.length; i++)
      for (let j = 0; j < boxes.length; j++) {
        if (i === j) continue;
        const a = boxes[i];
        const b = boxes[j];
        expect(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1, `${words[i]} overlaps ${words[j]}`).toBe(false);
        const hitsMarker = b.px > a.x0 - 5 && b.px < a.x1 + 5 && b.py > a.y0 - 5 && b.py < a.y1 + 5;
        expect(hitsMarker, `${words[i]} covers the marker of ${words[j]}`).toBe(false);
      }
  });

  it('places an isolated label beside its own point without a leader line', () => {
    const [l] = placeLabels([{ x: 50, y: 50, text: 'cat' }], 200, 200, font);
    expect(l.anchor).toBe('start');
    expect(l.moved).toBe(false);
  });
});
