/**
 * The course of the sea over the sheet. Along it the chart has its own places (u, v):
 * u runs with the current, and v across it, which is the direction of the columns.
 */

/** Half the width of the sheet, its near edge and its far edge */
export const SHEET_HALF = 23.2, NEAR = -1.6, FAR = 32.6;
/** Half the width of the water, in the chart's own units */
export const BANK = 4.5;
/** Each reach: where it ends across the sheet, and how large the chart is drawn there */
const REACHES: [number, number][] = [[15.2, 0.64], [-14.6, 0.56], [14.9, 0.49], [-14.9, 0.43], [13.5, 0.38]];
const BEGIN = -14.6, FIRST = 4.1, PITCH = 12.6;
/** The chart's own measure at the start of the course, the samples kept of it, and the distance between them */
export const U0 = -7, SAMPLES = 2048;

const line: [number, number, number][] = [];
{
  let [x, y] = [BEGIN, FIRST];
  REACHES.forEach(([to, size], i) => {
    const step = 0.03 * Math.sign(to - x), n = Math.round((to - x) / step), before = i ? (REACHES[i - 1][1] + size) / 2 : size, after = REACHES[i + 1] ? (size + REACHES[i + 1][1]) / 2 : size;
    for (let j = 0; j < n; j++) { const q = j / n; line.push([x + step * j, y, q < 0.5 ? before + (size - before) * 2 * q : size + (after - size) * (2 * q - 1)]); }
    x = to;
    if (i === REACHES.length - 1) return;
    const r = (PITCH * after) / 2, turns = Math.round((Math.PI * r) / 0.03);
    for (let j = 0; j < turns; j++) { const a = (Math.PI * j) / turns; line.push([x + Math.sign(step) * r * Math.sin(a) * 1.04, y + r * (1 - Math.cos(a)), after]); }
    y += 2 * r;
  });
}
/** No river runs straight: the long reaches sway a little, and the bends keep their round shape */
const sway = ([x, y, k]: [number, number, number]): [number, number, number] => {
  const free = 1 / (1 + Math.exp((Math.abs(x) - 11) / 1.2));
  return [x, y + free * (0.62 * Math.sin(0.27 * x + 0.11 * y + 0.9) + 0.24 * Math.sin(0.61 * x - 0.2 * y)), k];
};
const course = line.map(sway);
const measure = [U0];
for (let i = 1; i < course.length; i++) measure.push(measure[i - 1] + (2 * Math.hypot(course[i][0] - course[i - 1][0], course[i][1] - course[i - 1][1])) / (course[i][2] + course[i - 1][2]));
/** The measure at the end of the course */
export const U1 = measure[measure.length - 1];
export const DU = (U1 - U0) / (SAMPLES - 1);

/** For each sample: its place on the sheet, the direction of the current, and the size of the chart there */
export const WAY = new Float32Array(SAMPLES * 4);
for (let i = 0, j = 0; i < SAMPLES; i++) {
  const u = U0 + i * DU;
  while (j < course.length - 2 && measure[j + 1] < u) j++;
  const q = Math.min(1, (u - measure[j]) / (measure[j + 1] - measure[j])), a = course[j], b = course[j + 1];
  WAY.set([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 0, a[2] + (b[2] - a[2]) * q], i * 4);
}
for (let i = 0, last = 0; i < SAMPLES; i++) {
  const a = Math.max(0, i - 3) * 4, b = Math.min(SAMPLES - 1, i + 3) * 4;
  let turn = Math.atan2(WAY[b + 1] - WAY[a + 1], WAY[b] - WAY[a]);
  while (turn - last > Math.PI) turn -= 2 * Math.PI;
  while (turn - last < -Math.PI) turn += 2 * Math.PI;
  WAY[i * 4 + 2] = last = turn;
}

export interface Place { x: number; y: number; turn: number; size: number }
/** Where a place on the chart lies on the sheet */
export function onSheet(u: number, v: number): Place {
  const f = Math.min(SAMPLES - 1.001, Math.max(0, (u - U0) / DU)), i = Math.floor(f), q = f - i;
  const [x, y, turn, size] = [0, 1, 2, 3].map((c) => WAY[i * 4 + c] + (WAY[i * 4 + 4 + c] - WAY[i * 4 + c]) * q);
  return { x: x - Math.sin(turn) * v * size, y: y + Math.cos(turn) * v * size, turn, size };
}
/** The place on the chart that lies nearest to a place on the sheet */
export function onChart(x: number, y: number): { u: number; v: number; size: number } {
  let best = 0, least = Infinity;
  for (let i = 0; i < SAMPLES; i++) { const d = Math.hypot(WAY[i * 4] - x, WAY[i * 4 + 1] - y) / WAY[i * 4 + 3]; if (d < least) { least = d; best = i; } }
  const o = best * 4, [cx, cy, turn, size] = [WAY[o], WAY[o + 1], WAY[o + 2], WAY[o + 3]];
  return { u: U0 + best * DU + ((x - cx) * Math.cos(turn) + (y - cy) * Math.sin(turn)) / size, v: (-(x - cx) * Math.sin(turn) + (y - cy) * Math.cos(turn)) / size, size };
}
