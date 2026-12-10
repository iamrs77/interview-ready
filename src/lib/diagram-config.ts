/*
 * How Mermaid diagrams look, shared by three places that must agree:
 * - scripts/render-diagrams.mjs, which draws every diagram ahead of time into src/generated/diagrams;
 * - components/mermaid.tsx, which puts the drawn SVG into the page when the site is built;
 * - components/mermaid-client.tsx, which draws a diagram in the browser when no drawing was saved for it.
 * No imports, and only types that Node can strip, so the script can load this file as it is.
 */

// Soft colors that match the site theme and are easy on the eyes.
const themeVariables = {
  fontFamily: 'inherit',
  fontSize: '15px',
  background: '#fdfcf9',
  primaryColor: '#eceefa',
  primaryTextColor: '#2a2f45',
  primaryBorderColor: '#8189d4',
  secondaryColor: '#f7edf1',
  tertiaryColor: '#f6f4ee',
  lineColor: '#8f95b8',
  edgeLabelBackground: '#fdfcf9',
  clusterBkg: '#f6f4ee',
  clusterBorder: '#d8d2c4',
  actorBkg: '#eceefa',
  actorBorder: '#8189d4',
  actorTextColor: '#2a2f45',
  signalColor: '#5d6390',
  signalTextColor: '#2a2f45',
  labelBoxBkgColor: '#eceefa',
  labelBoxBorderColor: '#8189d4',
  noteBkgColor: '#fbf3e2',
  noteBorderColor: '#d8b878',
  altBackground: '#f6f4ee',
};

/*
 * Architecture diagram colors. Use them in flowcharts with ":::name", for example:
 *   Browser["Browser"]:::client --> LB["Load Balancer"]:::lb --> App["App Server"]:::service
 *   App --> DB[("Database")]:::db
 * One color per kind of component, the same on every page.
 */
const componentClasses = [
  'classDef client fill:#e7f0fc,stroke:#6a98d8,color:#1e2b45,stroke-width:1.5px', // users, browsers, phones
  'classDef lb fill:#efe9fb,stroke:#8a73d6,color:#2a2145,stroke-width:1.5px', // load balancers, gateways, proxies
  'classDef service fill:#eceefa,stroke:#7f88d2,color:#22263f,stroke-width:1.5px', // app servers, services, workers
  'classDef db fill:#fcf1de,stroke:#cf9a40,color:#3d2c10,stroke-width:1.5px', // databases
  'classDef cache fill:#fce8ec,stroke:#d9728a,color:#43202a,stroke-width:1.5px', // caches (Redis)
  'classDef queue fill:#e3f4f0,stroke:#46a08e,color:#13342d,stroke-width:1.5px', // queues, Kafka
  'classDef storage fill:#e8f5e6,stroke:#62a85c,color:#1d3a1b,stroke-width:1.5px', // file storage, S3, CDN
  'classDef external fill:#f2f1ee,stroke:#9b978d,color:#3a3833,stroke-width:1.5px,stroke-dasharray:4 3', // outside services
  'classDef network fill:#edf2f6,stroke:#8aa0b5,color:#26323d,stroke-width:1.5px', // routers, ISPs, DNS
].join('\n');

/*
 * Class diagram (UML) colors for Low-Level Design. Use them with ":::name" on a class, for example:
 *   class PaymentMethod:::iface
 *   class Vehicle:::abstract
 *   class Car:::concrete
 * One color per kind of class, the same on every page.
 */
const umlClasses = [
  'classDef iface fill:#e3f4f0,stroke:#46a08e,color:#13342d,stroke-width:1.5px', // interfaces
  'classDef abstract fill:#efe9fb,stroke:#8a73d6,color:#2a2145,stroke-width:1.5px', // abstract classes
  'classDef concrete fill:#eceefa,stroke:#7f88d2,color:#22263f,stroke-width:1.5px', // normal classes
  'classDef enum fill:#fcf1de,stroke:#cf9a40,color:#3d2c10,stroke-width:1.5px', // enums (fixed values)
  'classDef external fill:#f2f1ee,stroke:#9b978d,color:#3a3833,stroke-width:1.5px,stroke-dasharray:4 3', // outside code
].join('\n');

/** The chart as Mermaid draws it: with the site's color classes added. */
export function addComponentClasses(chart: string): string {
  if (/^\s*(flowchart|graph)\b/.test(chart)) return `${chart}\n${componentClasses}`;
  if (/^\s*classDiagram\b/.test(chart)) return `${chart}\n${umlClasses}`;
  return chart;
}

export const mermaidConfig = {
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  themeVariables,
  flowchart: { curve: 'basis', padding: 14, nodeSpacing: 45, rankSpacing: 55 },
  // Narrow boxes and no repeated boxes at the bottom, so step-by-step diagrams fit without shrinking.
  sequence: { mirrorActors: false, width: 130, actorMargin: 40, boxMargin: 8, messageFontSize: 14, actorFontSize: 14, noteFontSize: 14 },
} as const;

/*
 * Bump this to draw every diagram again, for example after upgrading Mermaid or changing the font.
 * A change to the config or the color classes above redraws them by itself.
 */
const DRAWING_VERSION = 'mermaid-12.3.0/inter-1';

/**
 * The same chart, written down one way: no indentation they all share (a diagram inside <Tabs> is
 * indented in the file), no spaces at line ends, no blank lines around it. Mermaid ignores all of these.
 */
function normalizeChart(chart: string): string {
  const lines = chart.replace(/\r\n?/g, '\n').split('\n').map((line) => line.replace(/\s+$/, ''));
  while (lines.length && lines[0] === '') lines.shift();
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  const indents = lines.filter((line) => line !== '').map((line) => line.match(/^[ \t]*/)![0].length);
  const shared = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(shared)).join('\n');
}

/**
 * The name a chart's drawing is saved under: 16 hex characters of a SHA-256 of the chart, the colors and
 * the config. The same chart on two pages is drawn once. Uses Web Crypto, which Node and Next.js both have.
 */
export async function diagramKey(chart: string): Promise<string> {
  const text = [DRAWING_VERSION, JSON.stringify(mermaidConfig), normalizeChart(addComponentClasses(chart))].join('\n');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)]
    .slice(0, 8)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
