import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { diagramKey } from './diagram-config';

/** Where `npm run diagrams` saves each diagram's SVG, named by diagramKey(). Read when the site is built. */
const DRAWINGS = join(process.cwd(), 'src/generated/diagrams');
const reported = new Set<string>();

/** The saved drawing of a chart, or undefined if it hasn't been drawn yet (it's then drawn in the browser). */
export async function savedDrawing(chart: string): Promise<string | undefined> {
  const key = await diagramKey(chart);
  try {
    return await readFile(join(DRAWINGS, `${key}.svg`), 'utf8');
  } catch {
    if (!reported.has(key)) {
      reported.add(key);
      console.warn(`A diagram has no saved drawing (${key}), so readers' browsers will draw it. Run: npm run diagrams`);
    }
    return undefined;
  }
}
