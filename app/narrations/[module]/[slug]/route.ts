import { readFile, readdir } from 'fs/promises';
import path from 'path';

/**
 * Serves each lesson's narration script as plain text, prerendered at build
 * time, so the page can offer a transcript of the audio guide.
 * Example: /narrations/homotopy-type-theory/transport
 */

export const dynamic = 'force-static';
export const dynamicParams = false;

const NARRATIONS_DIR = path.join(process.cwd(), 'narrations');

export async function generateStaticParams() {
  const modules = await readdir(NARRATIONS_DIR, { withFileTypes: true });
  const dirs = modules.filter((dir) => dir.isDirectory());
  // Each module's directory listing is independent, so read them concurrently.
  const listings = await Promise.all(
    dirs.map((dir) => readdir(path.join(NARRATIONS_DIR, dir.name)))
  );
  const params: { module: string; slug: string }[] = [];
  dirs.forEach((dir, i) => {
    for (const file of listings[i]) {
      if (file.endsWith('.txt')) {
        params.push({ module: dir.name, slug: file.slice(0, -'.txt'.length) });
      }
    }
  });
  return params;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ module: string; slug: string }> }
) {
  const { module, slug } = await params;
  const text = await readFile(path.join(NARRATIONS_DIR, module, `${slug}.txt`), 'utf8');
  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
