/** Little-endian 16-bit integers from base64, in the browser and in Node alike. */
export function decodeInt16(base64: string): Int16Array {
  const bin = atob(base64);
  const out = new Int16Array(bin.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = (bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)) << 16 >> 16;
  return out;
}
