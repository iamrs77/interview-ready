'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { addComponentClasses, mermaidConfig } from '@/lib/diagram-config';
import { DiagramFrame } from './diagram-frame';

/*
 * Drawn diagrams, kept for as long as the tab is open (key: the chart text). Going back to a lesson
 * shows its diagrams at once, without drawing them again.
 */
const svgCache = new Map<string, string>();
const drawing = new Map<string, Promise<string>>(); // charts being drawn right now, so each is drawn once
const cacheListeners = new Set<() => void>();

function subscribeToCache(onChange: () => void) {
  cacheListeners.add(onChange);
  return () => {
    cacheListeners.delete(onChange);
  };
}

/*
 * Each drawing gets a new SVG id (Mermaid's styles and arrow heads refer to it), so a new drawing never
 * clashes with a diagram already on the page. The random part keeps ids new after a dev hot reload.
 */
const idPrefix = `mermaid-${Math.random().toString(36).slice(2, 7)}-`;
let drawCount = 0;

function drawChart(text: string): Promise<string> {
  let promise = drawing.get(text);
  if (!promise) {
    promise = (async () => {
      const { default: mermaid } = await import('mermaid');
      // Mermaid sizes each box from its text. Measured before the site font loads, the boxes come out
      // too small for the real font, and the right edge of the diagram gets cut off. So wait for fonts.
      await document.fonts.ready;
      mermaid.initialize(mermaidConfig);
      const { svg } = await mermaid.render(`${idPrefix}${++drawCount}`, text);
      svgCache.set(text, svg);
      cacheListeners.forEach((listener) => listener());
      return svg;
    })();
    drawing.set(text, promise);
    // A failed chart is tried again next time, not remembered.
    promise.catch(() => drawing.delete(text));
  }
  return promise;
}

/**
 * Draws a Mermaid diagram in the browser. Only for diagrams without a saved drawing (see components/mermaid.tsx):
 * a new or changed diagram before `npm run diagrams` is run, or one that failed to draw ahead of time.
 */
export function MermaidClient({ chart }: { chart: string }) {
  const text = addComponentClasses(chart);
  // On the server and while the page hydrates: nothing yet (the placeholder). Then the drawn SVG, if cached.
  const svg = useSyncExternalStore(subscribeToCache, () => svgCache.get(text), () => undefined);
  const [error, setError] = useState<{ text: string; message: string }>();

  useEffect(() => {
    if (svgCache.has(text)) return;
    let cancelled = false;
    drawChart(text).catch((err: unknown) => {
      if (!cancelled) setError({ text, message: err instanceof Error ? err.message : String(err) });
    });
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (error?.text === text) {
    return (
      <pre className="my-6 whitespace-pre-wrap rounded-lg border p-4 text-sm text-red-600">
        Diagram error: {error.message}
      </pre>
    );
  }

  if (!svg) {
    return (
      <div role="status" aria-label="Loading diagram" className="my-6 h-48 animate-pulse rounded-lg bg-fd-muted">
        <span className="sr-only">Loading diagram</span>
      </div>
    );
  }

  return <DiagramFrame svg={svg} />;
}
