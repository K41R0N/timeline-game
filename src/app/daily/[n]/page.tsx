import { connection } from 'next/server';
import { DailyRound, currentTime, parseScore } from '@/lib';
import { dailyPuzzle, dailyToday, parsePuzzleParam } from '@/lib/server/daily';
import { dailyMetadata } from './metadata';
import { NotOut } from './NotOut';

/** One daily puzzle, played Hard. Rendered per request, so a puzzle exists only once its UTC date arrives. */
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function generateMetadata({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return dailyMetadata('hard', params, searchParams);
}

export default async function DailyPuzzlePage({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  await connection();
  const { n: raw } = await params;
  const toBeat = parseScore((await searchParams).vs);
  const now = currentTime();
  const today = dailyToday(now);
  const n = parsePuzzleParam(raw);
  const puzzle = n === null ? null : dailyPuzzle(n, now);
  if (!puzzle) return <NotOut n={n} today={today} />;
  return <DailyRound key={puzzle.number} puzzle={puzzle} todayNumber={today.number ?? puzzle.number} nextSwitchAt={today.nextSwitchAt} toBeat={toBeat} />;
}
