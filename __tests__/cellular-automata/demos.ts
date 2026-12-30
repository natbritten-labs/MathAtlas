import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type React from 'react';

const ROOT = join(process.cwd(), 'components/CellularAutomata');

/** Every demo of the module as [folder, name], read from disk so that a new one cannot be forgotten. */
export const DEMOS: [string, string][] = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'shared' && d.name !== 'Room')
  .flatMap((d) =>
    readdirSync(join(ROOT, d.name))
      .filter((f) => f.endsWith('.tsx'))
      .map((f): [string, string] => [d.name, f.replace('.tsx', '')]),
  );

export async function loadDemo(folder: string, name: string): Promise<React.ComponentType> {
  const file = (await import(`../../components/CellularAutomata/${folder}/${name}.tsx`)) as Record<string, React.ComponentType>;
  return file[name];
}
