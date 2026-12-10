import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The average silent reading speed of adults for non-fiction, in words per minute. From Brysbaert (2019),
 * "How many words do we read per minute? A review and meta-analysis of reading rate", Journal of Memory and
 * Language: 190 studies, about 18,000 readers.
 */
export const WORDS_PER_MINUTE = 238;

/**
 * The words a reader reads on a page: the prose, headings, lists, tables, callout titles, code, and the
 * labels in diagrams. Not the frontmatter, the markup, link addresses or diagram syntax. A "word" is anything
 * between spaces with at least one letter or digit in it, so `|`, `**` and `-->` don't count.
 */
export function wordsToRead(mdx: string): number {
  const count = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  let words = 0;
  const prose = mdx
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '') // frontmatter
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '') // MDX comments
    // Code blocks are counted as written (a `<` in code is code, not a tag). Diagrams: only their labels.
    .replace(/^[ \t]*(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)\n[ \t]*\1[ \t]*$/gm, (_block, _fence, info: string, code: string) => {
      const isDiagram = info.trim().split(/\s/)[0] === 'mermaid';
      words += count(isDiagram ? (code.match(/"[^"]*"/g) ?? []).join(' ').replace(/<br\s*\/?>/g, ' ') : code);
      return '';
    })
    .replace(/`([^`\n]+)`/g, (_span, code: string) => ` ${code.replace(/[<>]/g, ' ')} `) // inline code
    // components and HTML: keep the titles shown on screen, drop the rest of the tag
    .replace(/<\/?[A-Za-z][^>]*>/g, (tag) => (tag.match(/title="([^"]*)"/)?.[1] ?? ''))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'); // links: the text, not the address
  return words + count(prose);
}

/** The words on a set of pages, read from their files (paths relative to /content). */
export function wordsOnPages(pages: { path: string; absolutePath?: string }[]): number {
  return pages.reduce((sum, page) => {
    const file = page.absolutePath ?? join(process.cwd(), 'content', page.path);
    return sum + wordsToRead(readFileSync(file, 'utf8'));
  }, 0);
}

/** How long reading that many words takes, rounded: "45 min", "1.5 h", "22 h". */
export function formatReadingTime(words: number): string {
  const minutes = words / WORDS_PER_MINUTE;
  if (minutes < 60) return `${Math.max(5, Math.round(minutes / 5) * 5)} min`;
  if (minutes < 600) return `${Math.round(minutes / 30) / 2} h`;
  return `${Math.round(minutes / 60)} h`;
}
