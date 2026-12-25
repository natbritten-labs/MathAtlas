/** Colours of the microwave sky from cold to warm, three bytes each for 256 steps. */
const STOPS = [[-1, 12, 30, 110], [-0.55, 40, 130, 220], [-0.2, 170, 215, 235], [0, 250, 240, 215], [0.2, 252, 200, 120], [0.55, 235, 100, 30], [1, 120, 10, 10]] as const;
export const SHADES = (() => {
  const out = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const v = i / 127.5 - 1;
    let j = 0;
    while (j < STOPS.length - 2 && STOPS[j + 1][0] < v) j++;
    const [a, b] = [STOPS[j], STOPS[j + 1]];
    const f = (v - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 3; c++) out[3 * i + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
  }
  return out;
})();
