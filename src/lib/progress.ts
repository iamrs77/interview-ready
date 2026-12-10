'use client';

import { useMemo, useSyncExternalStore } from 'react';

// Progress is saved in this browser only (localStorage). No login needed.
const STORAGE_KEY = 'interview-ready:done-pages';
const CHANGE_EVENT = 'interview-ready:progress-change';

function readRaw(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '[]';
  } catch {
    return '[]';
  }
}

// Pages that moved to a new address. A "done" mark saved under the old address counts for the new one.
// When a page moves again, add its old address here.
const MOVED_PAGES: Record<string, string> = {
  '/learn/system-design/core-concepts/caching': '/learn/system-design/caching/what-is-caching',
  '/learn/system-design/core-concepts/cap-theorem': '/learn/system-design/distributed-systems/cap-theorem',
  '/learn/system-design/key-technologies/redis': '/learn/system-design/caching/redis',
  '/learn/system-design/patterns/scaling-reads': '/learn/system-design/hld-basics/scaling-reads',
};

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((url) => MOVED_PAGES[url] ?? url);
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange); // other tabs
  window.addEventListener(CHANGE_EVENT, onChange); // this tab
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** URLs of all pages the user marked as done. */
export function useDonePages(): Set<string> {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '[]');
  return useMemo(() => new Set(parse(raw)), [raw]);
}

/** Marks these lessons as not done (one track's pages). Marks for other tracks stay. */
export function resetPages(pageUrls: string[]) {
  const pages = new Set(parse(readRaw()));
  for (const url of pageUrls) {
    pages.delete(url);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...pages]));
  } catch {
    // Storage can be blocked (private mode).
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function setPageDone(pageUrl: string, done: boolean) {
  const pages = new Set(parse(readRaw()));
  if (done) pages.add(pageUrl);
  else pages.delete(pageUrl);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...pages]));
  } catch {
    // Storage can be blocked (private mode). Progress just won't be saved.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// The last lesson opened in each track, for "Continue" on the home page. Saved in this browser only too.
const VISITED_KEY = 'interview-ready:last-visited';

function readVisited(): string {
  try {
    return localStorage.getItem(VISITED_KEY) ?? '{}';
  } catch {
    return '{}';
  }
}

function parseVisited(raw: string): Record<string, string> {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
        .map(([track, url]) => [track, MOVED_PAGES[url] ?? url]),
    );
  } catch {
    return {};
  }
}

/** The last lesson opened in each track: { 'system-design': '/learn/system-design/caching/redis', ... }. */
export function useLastVisited(): Record<string, string> {
  const raw = useSyncExternalStore(subscribe, readVisited, () => '{}');
  return useMemo(() => parseVisited(raw), [raw]);
}

export function setLastVisited(track: string, pageUrl: string) {
  const visited = parseVisited(readVisited());
  if (visited[track] === pageUrl) return;
  visited[track] = pageUrl;
  try {
    localStorage.setItem(VISITED_KEY, JSON.stringify(visited));
  } catch {
    // Storage can be blocked (private mode). Continue just starts from the beginning.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
