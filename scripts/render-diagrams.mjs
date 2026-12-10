// Draws every ```mermaid diagram in /content ahead of time, as an SVG file in src/generated/diagrams.
// When the site is built, components/mermaid.tsx puts each saved drawing straight into the page, so readers
// don't download Mermaid (about 170 KB) and the page doesn't jump when a diagram appears.
//
// Run after adding or changing a diagram, and commit the new files:
//   npm run diagrams            draws what's missing, and deletes drawings no page uses any more
//   npm run diagrams -- --all   draws every diagram again
//   npm run diagrams -- --check only reports what's missing (exit code 1 if anything is)
//
// It uses the Chrome installed on this computer (or CHROME_PATH), because Mermaid measures text in a browser.
// A diagram without a drawing still works on the site: it's drawn in the reader's browser, as before.
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { addComponentClasses, diagramKey, mermaidConfig } from '../src/lib/diagram-config.ts';

const ROOT = process.cwd();
const CONTENT = join(ROOT, 'content');
const OUT = join(ROOT, 'src/generated/diagrams');
const args = new Set(process.argv.slice(2));
const MODULES = join(ROOT, 'node_modules');

/**
 * A smaller copy of a drawing that looks the same: shapes rounded to a tenth of a pixel (Mermaid writes
 * up to 15 decimals), and without the edge data Mermaid keeps for its own use (data-points). About a third smaller.
 */
function compact(svg) {
  return svg
    .replace(/ data-points="[^"]*"/g, '')
    .replace(/ (d|points|transform)="([^"]*)"/g, (_, name, value) =>
      ` ${name}="${value.replace(/-?\d*\.\d{2,}/g, (n) => String(Math.round(Number(n) * 10) / 10))}"`,
    );
}

/** Every .mdx file under a folder. */
function mdxFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return mdxFiles(path);
    return name.endsWith('.mdx') ? [path] : [];
  });
}

/** The ```mermaid blocks in one file, with the line each starts on. Fences may be indented (inside <Tabs>). */
function mermaidBlocks(file) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^(\s*)(`{3,}|~{3,})\s*mermaid\b/);
    if (!open) continue;
    const fence = open[2];
    const body = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      const close = lines[j].match(/^\s*(`{3,}|~{3,})\s*$/);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) break;
      body.push(lines[j]);
    }
    blocks.push({ chart: body.join('\n'), line: i + 1 });
    i = j;
  }
  return blocks;
}

// 1. Find every diagram, and the name its drawing is saved under.
const charts = new Map(); // key -> { chart, where }
let total = 0;
for (const file of mdxFiles(CONTENT)) {
  for (const { chart, line } of mermaidBlocks(file)) {
    total++;
    const key = await diagramKey(chart);
    if (!charts.has(key)) charts.set(key, { chart, where: `${relative(ROOT, file)}:${line}` });
  }
}
mkdirSync(OUT, { recursive: true });
const saved = new Set(readdirSync(OUT).filter((name) => name.endsWith('.svg')).map((name) => name.slice(0, -4)));
const missing = [...charts.keys()].filter((key) => args.has('--all') || !saved.has(key));
const unused = [...saved].filter((key) => !charts.has(key));

console.log(`${total} diagrams (${charts.size} different), ${saved.size} drawings saved.`);
if (args.has('--check')) {
  for (const key of missing) console.log(`  not drawn: ${charts.get(key).where}`);
  for (const key of unused) console.log(`  not used: ${key}.svg`);
  console.log(missing.length ? `${missing.length} to draw: run npm run diagrams` : 'Every diagram is drawn.');
  process.exit(missing.length ? 1 : 0);
}

// 2. Draw the missing ones, in one browser page set up like the site: the Inter font, and Tailwind's
// reset (Mermaid measures each label in a hidden box on the page, so the page's styles matter).
const failed = [];
if (missing.length) {
  const { chromium } = await import('playwright-core');
  const font = readFileSync(join(MODULES, '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'));
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html><head><style>
      @font-face { font-family: 'Inter'; font-weight: 100 900; font-display: block;
        src: url(data:font/woff2;base64,${font.toString('base64')}) format('woff2'); }
      *, ::before, ::after { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; }
      html { font-family: 'Inter', sans-serif; line-height: 1.5; }
    </style></head><body></body></html>`);
    await page.addScriptTag({ path: join(MODULES, 'mermaid/dist/mermaid.min.js') });
    await page.evaluate(async (config) => {
      await document.fonts.load('15px Inter');
      await document.fonts.ready;
      const mermaid = window.mermaid ?? window.__esbuild_esm_mermaid_nm.mermaid.default;
      mermaid.initialize(config);
      window.drawChart = async (id, text) => (await mermaid.render(id, text)).svg;
    }, mermaidConfig);

    for (const [n, key] of missing.entries()) {
      const { chart, where } = charts.get(key);
      try {
        // The id names the SVG's styles and arrow heads; one per chart, so diagrams on a page never clash.
        const svg = await page.evaluate(([id, text]) => window.drawChart(id, text), [`d${key}`, addComponentClasses(chart)]);
        writeFileSync(join(OUT, `${key}.svg`), compact(svg));
      } catch (error) {
        failed.push(`${where}: ${String(error.message ?? error).split('\n')[0]}`);
      }
      if ((n + 1) % 50 === 0) console.log(`  drawn ${n + 1} of ${missing.length}`);
    }
  } finally {
    await browser.close();
  }
}

// 3. Delete drawings that no diagram uses any more.
for (const key of unused) unlinkSync(join(OUT, `${key}.svg`));

const bytes = readdirSync(OUT).reduce((sum, name) => sum + statSync(join(OUT, name)).size, 0);
console.log(
  `Drew ${missing.length - failed.length}, deleted ${unused.length}. ${readdirSync(OUT).length} drawings, ${Math.round(bytes / 1024)} KB.`,
);
if (failed.length) {
  console.log(`${failed.length} failed (they'll be drawn in the browser instead):`);
  for (const line of failed) console.log(`  ${line}`);
  process.exit(1);
}
