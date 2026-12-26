/** Dark through violet and amber to nearly white: brighter always means more. */
const STOPS = [[10, 10, 26], [59, 28, 110], [190, 50, 90], [251, 170, 36], [255, 248, 220]];
const TABLE = new Uint8Array(256 * 3);
for (let i = 0; i < 256; i++) {
  const u = (i / 255) * (STOPS.length - 1);
  const k = Math.min(STOPS.length - 2, Math.floor(u));
  for (let c = 0; c < 3; c++) TABLE[i * 3 + c] = STOPS[k][c] + (STOPS[k + 1][c] - STOPS[k][c]) * (u - k);
}
export const paintSmooth = (v: number, data: Uint8ClampedArray, at: number) => {
  const i = Math.max(0, Math.min(255, Math.round(v * 255))) * 3;
  data[at] = TABLE[i];
  data[at + 1] = TABLE[i + 1];
  data[at + 2] = TABLE[i + 2];
};
