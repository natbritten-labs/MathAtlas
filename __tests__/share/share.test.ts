// @vitest-environment node
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { GET, generateStaticParams } from '@/app/og/[[...path]]/route';
import { MATH_MODULES } from '@/lib/modules';
import { lessonMetadata, moduleSearchTitle, moduleShareMetadata, shareImagePath } from '@/lib/share/metadata';
import { plainText } from '@/lib/share/plain-text';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('plainText', () => {
  it('turns notation into Unicode where it can', () => {
    expect(plainText('Why A_n is simple')).toBe('Why Aₙ is simple');
    expect(plainText('GF(p^n) construction')).toBe('GF(pⁿ) construction');
    expect(plainText('S_4 and x^2')).toBe('S₄ and x²');
  });

  it('drops the marker when Unicode has no matching script', () => {
    expect(plainText('Hom_Grp')).toBe('HomGrp');
    expect(plainText('user_id stays')).toBe('user_id stays');
  });
});

describe('share metadata', () => {
  it('gives a lesson its own title, canonical URL and preview card', () => {
    const meta = lessonMetadata('fractals', 'mandelbrot');
    expect(meta.title).toBe('The Mandelbrot Set | Fractals | MathAtlas');
    expect(meta.alternates?.canonical).toBe('/fractals/mandelbrot');
    expect(meta.openGraph).toMatchObject({
      title: 'The Mandelbrot Set | Fractals',
      url: '/fractals/mandelbrot',
      images: [{ url: '/og/fractals/mandelbrot', width: 1200, height: 630 }],
    });
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image' });
  });

  it('rejects a lesson the registry does not have', () => {
    expect(() => lessonMetadata('fractals', 'no-such-lesson')).toThrow(/no-such-lesson/);
  });

  it('uses each module’s live demo count and a unique, readable title', () => {
    const titles = MATH_MODULES.map(mod => {
      const title = moduleSearchTitle(mod.id);
      const count = mod.pages.reduce((sum, lesson) => sum + lesson.demoCount, 0);
      expect(title).toContain(` in ${count} Interactive Demos | MathAtlas`);
      expect(title).not.toContain('\u00ad');
      return title;
    });
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('gives a module overview its own canonical URL and card', () => {
    const meta = moduleShareMetadata('fractals');
    expect(meta.alternates?.canonical).toBe('/fractals');
    expect(meta.openGraph).toMatchObject({ images: [{ url: '/og/fractals' }] });
  });
});

describe('drift', () => {
  it('every lesson folder exports its metadata from a layout', () => {
    for (const m of MATH_MODULES) {
      for (const { slug } of m.pages) {
        const file = `app/${m.id}/${slug}/layout.tsx`;
        expect(fs.existsSync(path.join(root, file)), `${file} is missing; copy another lesson's layout.tsx`).toBe(true);
        expect(read(file), file).toContain(`lessonMetadata('${m.id}', '${slug}')`);
      }
    }
  });

  it('every module overview spreads its share metadata', () => {
    for (const m of MATH_MODULES) {
      expect(read(`app/${m.id}/page.tsx`), m.id).toContain(`...moduleShareMetadata('${m.id}')`);
    }
  });
});

describe('preview card route', () => {
  const call = (segments: string[]) => GET(new Request('http://x/og'), { params: Promise.resolve({ path: segments }) });

  it('prebuilds a card for the homepage and every module', () => {
    const paths = generateStaticParams().map((p) => p.path.join('/'));
    expect(paths).toContain('');
    for (const m of MATH_MODULES) expect(paths).toContain(shareImagePath(m.id).replace('/og/', ''));
  });

  it('draws a PNG', async () => {
    const res = await call(['p-adic-numbers', 'convergence-in-q-p']);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(10_000);
  }, 30_000);

  it('has no card for an unknown module, lesson or deeper path', async () => {
    await expect(call(['no-such-module'])).rejects.toThrow();
    await expect(call(['fractals', 'no-such-lesson'])).rejects.toThrow();
    await expect(call(['fractals', 'mandelbrot', 'extra'])).rejects.toThrow();
  });
});
