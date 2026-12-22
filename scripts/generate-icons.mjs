import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';

const asset = path => new URL('../' + path, import.meta.url);
const svg = readFileSync(asset('public/icon.svg'), 'utf8');
const maskable = svg.replace('viewBox="0 0 64 64">', 'viewBox="-4 -4 72 72">\n  <rect x="-4" y="-4" width="72" height="72" fill="#4338ca"/>');
if (svg === maskable) throw new Error('Check the maskable icon viewBox');
writeFileSync(asset('public/icon-maskable.svg'), maskable);

const png = (size, source = svg) => sharp(Buffer.from(source)).resize(size, size).png().toBuffer();
for (const size of [48, 72, 96, 144, 192, 384, 512]) {
  writeFileSync(asset(`public/icon-${size}.png`), await png(size));
}
for (const size of [192, 512]) {
  writeFileSync(asset(`public/icon-${size}-maskable.png`), await png(size, maskable));
}

// Next serves app/favicon.ico. Store each PNG at its native resolution in
// one ICO directory so browsers needn't downsample a large app icon.
const sizes = [16, 32, 48, 64, 96, 256];
const images = await Promise.all(sizes.map(size => png(size)));
writeFileSync(asset('public/favicon-32.png'), images[sizes.indexOf(32)]);
const directory = Buffer.alloc(6 + sizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
for (const [i, image] of images.entries()) {
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = sizes[i] % 256; // 0 denotes 256px
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(image.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += image.length;
}
writeFileSync(asset('app/favicon.ico'), Buffer.concat([directory, ...images]));
