/** Reads the measurements in lib/chaos/data, stored as little-endian 16-bit integers in base64. */
export function unpack(text: string, scale = 1): Float64Array {
  const raw = atob(text);
  const out = new Float64Array(raw.length >> 1);
  for (let i = 0; i < out.length; i++) {
    const v = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8);
    out[i] = (v >= 32768 ? v - 65536 : v) / scale;
  }
  return out;
}
