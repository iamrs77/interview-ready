import Link from 'next/link';
import { flattenTree } from 'fumadocs-core/page-tree';
import {
  AppWindow,
  Atom,
  Binary,
  Bot,
  Boxes,
  BrainCircuit,
  Clock,
  Database,
  FileCode,
  GitBranch,
  Hexagon,
  Globe,
  Network,
  type LucideIcon,
} from 'lucide-react';
import { getTrackFolder, source, type Track } from '@/lib/source';
import { TrackProgress } from '@/components/track-progress';
import { ResetProgressButton } from '@/components/reset-progress-button';
import { TrackCardAction } from '@/components/track-card-action';
import { formatReadingTime, wordsOnPages, WORDS_PER_MINUTE } from '@/lib/reading-time';

/**
 * The tracks shown on the home page, four to a row: the core four first (DSA, JavaScript, System Design,
 * Low-Level Design), then the rest, and the newest last.
 */
const TRACK_CARDS: { track: Track; title: string; icon: LucideIcon; iconClass: string }[] = [
  {
    track: 'dsa',
    title: 'DSA',
    icon: Binary,
    iconClass: 'bg-amber-500/10 text-amber-700',
  },
  {
    track: 'javascript',
    title: 'JavaScript',
    icon: FileCode,
    iconClass: 'bg-yellow-500/15 text-yellow-700',
  },
  {
    track: 'system-design',
    title: 'System Design',
    icon: Network,
    iconClass: 'bg-indigo-500/10 text-indigo-600',
  },
  {
    track: 'low-level-design',
    title: 'Low-Level Design',
    icon: Boxes,
    iconClass: 'bg-teal-500/10 text-teal-700',
  },
  {
    track: 'react',
    title: 'React',
    icon: Atom,
    iconClass: 'bg-cyan-500/10 text-cyan-700',
  },
  {
    track: 'git',
    title: 'Git',
    icon: GitBranch,
    iconClass: 'bg-orange-500/10 text-orange-700',
  },
  {
    track: 'ai-engineering',
    title: 'AI Engineering',
    icon: BrainCircuit,
    iconClass: 'bg-violet-500/10 text-violet-700',
  },
  {
    track: 'ai-interviews',
    title: 'AI Interviews',
    icon: Bot,
    iconClass: 'bg-rose-500/10 text-rose-700',
  },
  {
    track: 'web-fundamentals',
    title: 'Web Fundamentals',
    icon: Globe,
    iconClass: 'bg-sky-500/10 text-sky-700',
  },
  {
    track: 'frontend-system-design',
    title: 'Frontend System Design',
    icon: AppWindow,
    iconClass: 'bg-fuchsia-500/10 text-fuchsia-700',
  },
  {
    track: 'sql-dbms',
    title: 'SQL and DBMS',
    icon: Database,
    iconClass: 'bg-emerald-500/10 text-emerald-700',
  },
  {
    track: 'node-express',
    title: 'Node.js and Express',
    icon: Hexagon,
    iconClass: 'bg-lime-500/15 text-lime-700',
  },
];

/** A track's pages in sidebar order. Links to other places (the canvas, NeetCode) are left out. */
function pagesOf(track: Track) {
  const folder = getTrackFolder(track);
  if (!folder) return [];
  const pagesByUrl = new Map(source.getPages().map((page) => [page.url, page]));
  return flattenTree([folder]).flatMap((item) => {
    const page = pagesByUrl.get(item.url);
    return page ? [page] : [];
  });
}

export default function HomePage() {

  return (
    <main className="relative mx-auto w-full max-w-6xl px-4 py-16 md:py-24">
      {/* Soft color glow behind the title */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_at_top,var(--color-indigo-200),transparent_65%)] opacity-50"
      />

      <section className="text-center">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
          Get ready for your{' '}
          <span className="bg-linear-to-r from-indigo-600 via-violet-600 to-rose-500 bg-clip-text text-transparent">
            tech interviews
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground md:text-lg">
          Twelve tracks, from data structures to AI engineering, each written for the interview, with a summary to
          remember at the end of every lesson. Your progress is saved in this browser, no sign-up needed.
        </p>
      </section>

      {/* Four cards per row on laptops, two on tablets, one on phones. */}
      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TRACK_CARDS.map(({ track, title, icon: Icon, iconClass }) => {
          const pages = pagesOf(track);
          const lessons = pages.map((page) => ({ url: page.url, title: page.data.title }));
          const pageUrls = lessons.map((lesson) => lesson.url);
          // Worked out from the words on every page, when the site is built: see lib/reading-time.ts.
          const words = wordsOnPages(pages);
          return (
            // The whole card opens the track (the title link stretches over it).
            // The buttons sit above that link, so each can be clicked on its own.
            <div
              key={track}
              className="group relative flex flex-col rounded-xl border bg-fd-card p-4 shadow-sm transition hover:border-fd-primary/40 hover:shadow-md"
            >
              <div className="flex items-center gap-2.5">
                <span className={`shrink-0 rounded-lg p-2 ${iconClass}`}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold leading-snug transition-colors group-hover:text-fd-primary">
                    <Link href={`/learn/${track}`} className="after:absolute after:inset-0 after:rounded-xl">
                      {title}
                    </Link>
                  </h2>
                  <p className="text-xs text-fd-muted-foreground">
                    {lessons.length} lessons
                    <span aria-hidden className="mx-1.5">
                      ·
                    </span>
                    <span
                      title={`About ${formatReadingTime(words)} of reading: ${words.toLocaleString('en-US')} words at ${WORDS_PER_MINUTE} words a minute, the average adult reading speed (Brysbaert, 2019). Working through the code and practice takes longer.`}
                    >
                      {/* Inline, and 0.125em below the baseline: an icon as tall as the text then sits centered on the digits. */}
                      <Clock className="mr-1 inline-block size-3 align-[-0.125em]" aria-hidden />
                      <span className="sr-only">Reading time: </span>
                      {formatReadingTime(words)}
                    </span>
                  </p>
                </div>
              </div>
              <div className="mt-auto">
                <TrackProgress pageUrls={pageUrls} trackName={title} />
                <div className="relative z-10 mt-2.5 flex items-center justify-between gap-2">
                  <TrackCardAction
                    lessons={lessons}
                    revisionUrl={lessons.find((lesson) => lesson.url.endsWith('/revision'))?.url}
                  />
                  {/* Resets only this track's done marks. */}
                  <ResetProgressButton pageUrls={pageUrls} trackName={title} />
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
