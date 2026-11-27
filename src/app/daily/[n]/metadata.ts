import type { Metadata } from 'next';
import { GENERIC_CARD, currentTime, dailyCard, pageMetadata, parseScore, previewImagePath, type Difficulty } from '@/lib';
import { dailyPuzzle, dailyStylePuzzle, parsePuzzleParam } from '@/lib/server/daily';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** A daily page's title, description and preview card, gated by the puzzle's UTC date like the page itself. */
export async function dailyMetadata(style: Difficulty, params: Promise<{ n: string }>, searchParams: SearchParams): Promise<Metadata> {
  const n = parsePuzzleParam((await params).n);
  const score = parseScore((await searchParams).vs);
  if (n === null) return pageMetadata(GENERIC_CARD, previewImagePath({ daily: null, style, code: null, toBeat: null }));
  const now = currentTime();
  const puzzle = style === 'hard' ? dailyPuzzle(n, now) : dailyStylePuzzle(style, n, now);
  return pageMetadata(dailyCard(style, n, puzzle, score), previewImagePath({ daily: n, style, code: null, toBeat: score }));
}
