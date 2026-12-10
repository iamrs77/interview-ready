import { savedDrawing } from '@/lib/diagrams';
import { DiagramFrame } from './diagram-frame';
import { MermaidClient } from './mermaid-client';

/**
 * A Mermaid diagram. Lessons use it through ```mermaid code blocks.
 * Drawn ahead of time by `npm run diagrams`, the SVG goes into the page when the site is built: no Mermaid
 * download for readers, and no jump when it appears. A diagram without a saved drawing is drawn in the browser.
 */
export async function Mermaid({ chart }: { chart: string }) {
  const svg = await savedDrawing(chart);
  return svg ? <DiagramFrame svg={svg} /> : <MermaidClient chart={chart} />;
}
