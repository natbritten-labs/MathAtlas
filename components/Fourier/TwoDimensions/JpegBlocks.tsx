'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/components/Fourier/shared/plot';
import { dctBasisImage, estimatedBytes, jpegRoundTrip, psnr } from '@/lib/fourier/dct';
import { phantom, scene, shapes, stretch } from '@/lib/fourier/image';
import { ImageCanvas } from './ImageCanvas';

/**
 * JPEG's core, computed: cut the image into 8 × 8 blocks, write each block as a sum of 64 cosine
 * patterns (the DCT), divide the weights by a quality-dependent table and round. Most weights
 * round to zero, and zeros are nearly free to store.
 */

const N = 128;
const BLOCKS = N / 8;
const CELL = 9; // each basis pattern is 8 px plus a 1 px gap
const GRID = 8 * CELL - 1;

/** The 64 basis patterns laid out 8 × 8, u across and v down, each stretched to 0–1. */
const BASIS_SHEET: Float64Array = (() => {
  const out = new Float64Array(GRID * GRID);
  for (let v = 0; v < 8; v++) {
    for (let u = 0; u < 8; u++) {
      const b = stretch(dctBasisImage(u, v));
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) out[(v * CELL + y) * GRID + u * CELL + x] = b[y * 8 + x];
    }
  }
  return out;
})();

type ImageId = 'scene' | 'shapes' | 'phantom';

export function JpegBlocks() {
  const [id, setId] = useState<ImageId>('scene');
  const [quality, setQuality] = useState(50);
  const [block, setBlock] = useState<[number, number]>([4, 9]);

  const original = useMemo(() => {
    const img = id === 'scene' ? scene(N) : id === 'shapes' ? shapes(N) : phantom(N);
    return Float64Array.from(img, (v) => v * 255);
  }, [id]);
  const result = useMemo(() => jpegRoundTrip(original, N, N, quality), [original, quality]);
  const decoded = useMemo(() => Float64Array.from(result.pixels, (v) => v / 255), [result]);
  const shownOriginal = useMemo(() => Float64Array.from(original, (v) => v / 255), [original]);
  const errorImage = useMemo(() => Float64Array.from(result.pixels, (v, i) => 0.5 + (4 * (v - original[i])) / 255), [result, original]);

  const raw = N * N;
  const bytes = estimatedBytes(result);
  const ratio = raw / bytes;
  const psnrDb = psnr(original, result.pixels);
  const total = N * N;
  const [bx, by] = block;
  const coeffs = result.quantized.subarray((by * BLOCKS + bx) * 64, (by * BLOCKS + bx) * 64 + 64);
  const used = coeffs.reduce((s, v) => s + (v !== 0 ? 1 : 0), 0);

  const tintBlock = (i: number, rgb: [number, number, number]) => {
    const x = Math.floor((i % N) / 8);
    const y = Math.floor(Math.floor(i / N) / 8);
    const onEdge = (i % N) % 8 === 0 || (i % N) % 8 === 7 || Math.floor(i / N) % 8 === 0 || Math.floor(i / N) % 8 === 7;
    if (x === bx && y === by && onEdge) {
      rgb[0] = 253;
      rgb[1] = 224;
      rgb[2] = 71;
    }
  };

  const tintSheet = (i: number, rgb: [number, number, number]) => {
    const gx = i % GRID;
    const gy = Math.floor(i / GRID);
    if (gx % CELL === 8 || gy % CELL === 8) {
      rgb[0] = 10;
      rgb[1] = 10;
      rgb[2] = 26;
      return;
    }
    const u = Math.floor(gx / CELL);
    const v = Math.floor(gy / CELL);
    if (coeffs[v * 8 + u] === 0) {
      rgb[0] *= 0.18;
      rgb[1] *= 0.18;
      rgb[2] *= 0.22;
    }
  };

  const message =
    quality >= 90
      ? `At quality ${quality} the table divides by small numbers, so ${fmt((100 * result.nonzero) / total, 1)}% of the weights survive. The file is ${fmt(bytes / 1024, 1)} KB, ${fmt(ratio, 1)} times smaller than raw, and hard to tell from the original.`
      : quality <= 15
        ? `At quality ${quality} most blocks keep only their average and a couple of slow patterns: the 8 × 8 tiles show. Only ${fmt((100 * result.nonzero) / total, 1)}% of the weights are nonzero, so the file is ${fmt(ratio, 0)} times smaller than raw.`
        : `At quality ${quality}, ${fmt((100 * result.nonzero) / total, 1)}% of the weights are nonzero and the estimated file is ${fmt(bytes / 1024, 1)} KB against ${fmt(raw / 1024, 0)} KB raw. The block you picked uses ${used} of its 64 patterns: the lit ones on the right.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 sm:p-4">
        <ImageCanvas values={shownOriginal} size={N} label="The original image" caption="original" />
        <ImageCanvas
          values={decoded}
          size={N}
          tint={tintBlock}
          onPixel={(x, y) => setBlock([Math.floor(x / 8), Math.floor(y / 8)])}
          label="The image after compression; click a block to inspect it"
          caption="after JPEG (click a block)"
        />
        <ImageCanvas values={errorImage} size={N} label="The error, magnified four times about mid-grey" caption="error × 4" />
        <ImageCanvas values={BASIS_SHEET} size={GRID} tint={tintSheet} label={`The 64 cosine patterns; the ${used} the chosen block uses are lit`} caption={`patterns used by the block: ${used} of 64`} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(bytes / 1024, 1)} KB`} label={`estimated size (raw ${fmt(raw / 1024, 0)} KB)`} />
          <DemoStat value={`${fmt(ratio, 1)} : 1`} label="compression" />
          <DemoStat value={`${fmt((100 * result.nonzero) / total, 1)}%`} label="weights not rounded to 0" />
          <DemoStat value={`${fmt(psnrDb, 1)} dB`} label="PSNR (higher is closer)" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="overflow-x-auto">
          <table className="mx-auto font-mono text-[11px] tabular-nums" aria-label="The chosen block's rounded weights">
            <tbody>
              {Array.from({ length: 8 }, (_, v) => (
                <tr key={v}>
                  {Array.from({ length: 8 }, (_, u) => {
                    const q = coeffs[v * 8 + u];
                    return (
                      <td key={u} className={`w-9 px-1 py-0.5 text-right ${q === 0 ? 'text-muted-foreground/50' : 'text-module'}`}>
                        {String(q).replace('-', '−')}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            rounded weights of block ({bx}, {by}): slow patterns top left, fine ones bottom right
          </p>
        </div>
        <LabeledSlider label="quality" value={quality} min={1} max={100} onValueChange={setQuality} />
        <OptionGroup
          aria-label="Image"
          options={[
            { value: 'scene', label: 'Landscape' },
            { value: 'shapes', label: 'Shapes' },
            { value: 'phantom', label: 'Head phantom' },
          ]}
          value={id}
          onValueChange={setId}
        />
        <DemoNote>
          A grayscale {N} × {N} image, 8 bits a pixel raw. Each block’s orthonormal 2D DCT-II is divided by the JPEG standard’s example luminance table, scaled
          for quality as the libjpeg library does, and rounded. The size is an estimate of baseline JPEG’s Huffman coding (zig-zag order, runs of zeros, an
          end-of-block code) plus about 600 bytes of headers and tables, not a real file. For these three images it lands within about a fifth of the size the libjpeg
          library writes at the same quality.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
