import Link from 'next/link';
import { flattenTree } from 'fumadocs-core/page-tree';
import {
  Atom,
  Binary,
  Bot,
  Boxes,
  BrainCircuit,
  FileCode,
  GitBranch,
  Network,
  type LucideIcon,
} from 'lucide-react';
import { getTrackFolder, source, type Track } from '@/lib/source';
import { TrackProgress } from '@/components/track-progress';
import { ResetProgressButton } from '@/components/reset-progress-button';
import { TrackCardAction } from '@/components/track-card-action';

/** The tracks shown on the home page, in the owner's chosen order, each with a line on what's in it. */
const TRACK_CARDS: { track: Track; title: string; about: string; icon: LucideIcon; iconClass: string }[] = [
  {
    track: 'dsa',
    title: 'DSA',
    about: 'The patterns behind the problems, from arrays to dynamic programming. Every solution in JavaScript, mapped to the NeetCode 150.',
    icon: Binary,
    iconClass: 'bg-amber-500/10 text-amber-700',
  },
  {
    track: 'javascript',
    title: 'JavaScript',
    about: 'Closures, this, prototypes, the event loop and promises, with guess-the-output puzzles and polyfills to write yourself.',
    icon: FileCode,
    iconClass: 'bg-yellow-500/15 text-yellow-700',
  },
  {
    track: 'system-design',
    title: 'System Design',
    about: 'A plan for the round, the building blocks from caching to consensus, and 30 classic questions like Uber, WhatsApp and YouTube.',
    icon: Network,
    iconClass: 'bg-indigo-500/10 text-indigo-600',
  },
  {
    track: 'low-level-design',
    title: 'Low-Level Design',
    about: 'OOP, SOLID and design patterns, then 20 practice problems, from a parking lot and an elevator to Splitwise and chess.',
    icon: Boxes,
    iconClass: 'bg-teal-500/10 text-teal-700',
  },
  {
    track: 'react',
    title: 'React',
    about: 'Hooks, rendering, state and performance, plus machine-coding tasks to build and predict-the-output puzzles.',
    icon: Atom,
    iconClass: 'bg-cyan-500/10 text-cyan-700',
  },
  {
    track: 'git',
    title: 'Git',
    about: 'The everyday commands, branching, merging and rebasing, and how to undo almost anything.',
    icon: GitBranch,
    iconClass: 'bg-orange-500/10 text-orange-700',
  },
  {
    track: 'ai-engineering',
    title: 'AI Engineering',
    about: 'A deep dive, from how LLMs work to prompting, RAG, agents, evals and shipping AI apps, with code in JavaScript and Python.',
    icon: BrainCircuit,
    iconClass: 'bg-violet-500/10 text-violet-700',
  },
  {
    track: 'ai-interviews',
    title: 'AI Interviews',
    about: 'The questions AI engineer interviews ask, AI system design and coding rounds, with crisp answers to give.',
    icon: Bot,
    iconClass: 'bg-rose-500/10 text-rose-700',
  },
];

/** A track's pages in sidebar order, with their titles. Links to other places (the canvas, NeetCode) are left out. */
function lessonsOf(track: Track) {
  const folder = getTrackFolder(track);
  if (!folder) return [];
  const pagesByUrl = new Map(source.getPages().map((page) => [page.url, page]));
  return flattenTree([folder]).flatMap((item) => {
    const page = pagesByUrl.get(item.url);
    return page ? [{ url: page.url, title: page.data.title }] : [];
  });
}

export default function HomePage() {

  return (
    <main className="relative mx-auto w-full max-w-5xl px-4 py-16 md:py-24">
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
          Eight tracks, from data structures to AI engineering, each written for the interview, with a summary to
          remember at the end of every lesson. Your progress is saved in this browser, no sign-up needed.
        </p>
      </section>

      {/* Two cards per row; one per row on phones. */}
      <section className="mx-auto mt-16 grid max-w-4xl gap-4 md:grid-cols-2">
        {TRACK_CARDS.map(({ track, title, about, icon: Icon, iconClass }) => {
          const lessons = lessonsOf(track);
          const pageUrls = lessons.map((lesson) => lesson.url);
          return (
            // The whole card opens the track (the title link stretches over it).
            // The buttons sit above that link, so each can be clicked on its own.
            <div
              key={track}
              className="group relative flex flex-col rounded-2xl border bg-fd-card p-6 shadow-sm transition hover:border-fd-primary/40 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <span className={`rounded-xl p-2.5 ${iconClass}`}>
                  <Icon className="size-5" />
                </span>
                <h2 className="text-lg font-semibold transition-colors group-hover:text-fd-primary">
                  <Link href={`/learn/${track}`} className="after:absolute after:inset-0 after:rounded-2xl">
                    {title}
                  </Link>
                </h2>
                <span className="ml-auto shrink-0 text-xs text-fd-muted-foreground">{lessons.length} lessons</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-fd-muted-foreground">{about}</p>
              <div className="mt-auto">
                <TrackProgress pageUrls={pageUrls} trackName={title} />
                <div className="relative z-10 mt-4 flex items-center justify-between gap-3">
                  <TrackCardAction
                    track={track}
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
