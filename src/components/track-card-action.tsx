'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useDonePages, useLastVisited } from '@/lib/progress';

type Lesson = { url: string; title: string };

/**
 * Where a track's card takes you next, worked out from this browser's progress:
 * - nothing opened or done yet: Start, at the track's first page;
 * - otherwise: Continue, at the last lesson opened, or, if that one is done, the next lesson not done yet;
 * - every lesson done: Revise, at the track's last-minute revision page.
 */
export function TrackCardAction({
  track,
  lessons,
  revisionUrl,
}: {
  track: string;
  /** The track's pages, in sidebar order. */
  lessons: Lesson[];
  revisionUrl?: string;
}) {
  const done = useDonePages();
  const lastUrl = useLastVisited()[track];
  const target = nextStop(lessons, done, lastUrl, revisionUrl);
  if (!target) return null;

  return (
    <Link
      href={target.lesson.url}
      className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-lg bg-fd-primary px-3 py-1.5 text-sm font-medium text-fd-primary-foreground shadow-sm transition hover:bg-fd-primary/90"
    >
      <span className="shrink-0">{target.label}</span>
      {target.label === 'Continue' && <span className="truncate font-normal opacity-90">{target.lesson.title}</span>}
      <ArrowRight className="size-4 shrink-0" />
    </Link>
  );
}

function nextStop(lessons: Lesson[], done: Set<string>, lastUrl: string | undefined, revisionUrl: string | undefined) {
  if (lessons.length === 0) return undefined;
  const notDone = (lesson: Lesson) => !done.has(lesson.url);
  if (!lessons.some(notDone)) {
    const revision = lessons.find((lesson) => lesson.url === revisionUrl) ?? lessons[0];
    return { label: 'Revise', lesson: revision };
  }
  const last = lessons.findIndex((lesson) => lesson.url === lastUrl);
  if (last >= 0) {
    // The last lesson opened, unless it's done: then the next one not done, after it or else from the start.
    const after = notDone(lessons[last]) ? lessons[last] : lessons.slice(last + 1).find(notDone);
    return { label: 'Continue', lesson: after ?? lessons.find(notDone)! };
  }
  if (lessons.some((lesson) => done.has(lesson.url))) return { label: 'Continue', lesson: lessons.find(notDone)! };
  return { label: 'Start', lesson: lessons[0] };
}
