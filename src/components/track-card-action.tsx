'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useDonePages } from '@/lib/progress';

type Lesson = { url: string; title: string };

/**
 * Where a track's card takes you next, from the lessons marked done (not from where you've been):
 * - nothing done yet: Start, at the track's first page;
 * - some done: Continue, at the lesson after the furthest one done (in sidebar order), or the next one not done;
 * - every lesson done: Revise, at the track's last-minute revision page.
 */
export function TrackCardAction({
  lessons,
  revisionUrl,
}: {
  /** The track's pages, in sidebar order. */
  lessons: Lesson[];
  revisionUrl?: string;
}) {
  const done = useDonePages();
  const target = nextStop(lessons, done, revisionUrl);
  if (!target) return null;

  return (
    <Link
      href={target.lesson.url}
      className="inline-block rounded-lg bg-fd-primary px-2.5 pt-[7px] pb-[5px] text-[13px] font-medium leading-none text-fd-primary-foreground shadow-sm transition hover:bg-fd-primary/90"
    >
      {target.label}
      {/*
        leading-none: the line is exactly as tall as the font. The padding is 1px heavier on top (7px over 5px), at the
        owner's request. The arrow: inline, as tall as the text and 0.125em below the baseline, so it
        sits centered on the letters (like the clock on the cards).
      */}
      <ArrowRight className="ml-1 inline-block size-[1em] align-[-0.125em]" aria-hidden />
    </Link>
  );
}

function nextStop(lessons: Lesson[], done: Set<string>, revisionUrl: string | undefined) {
  if (lessons.length === 0) return undefined;
  const notDone = (lesson: Lesson) => !done.has(lesson.url);
  const furthestDone = lessons.findLastIndex((lesson) => done.has(lesson.url));
  if (furthestDone < 0) return { label: 'Start', lesson: lessons[0] };
  if (!lessons.some(notDone)) {
    return { label: 'Revise', lesson: lessons.find((lesson) => lesson.url === revisionUrl) ?? lessons[0] };
  }
  const next = lessons.slice(furthestDone + 1).find(notDone) ?? lessons.find(notDone)!;
  return { label: 'Continue', lesson: next };
}
