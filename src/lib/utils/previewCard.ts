/**
 * What a pasted link's preview card says: the puzzle, its two targets with their years and the
 * score to beat. Targets are shown at the start of every round, so the card gives nothing away.
 * A daily that is not out, or a challenge the game cannot read, gets the generic card.
 */
import type { PuzzlePerson } from '../data/dailySchedule';
import type { RosterPerson } from '../data/roster';
import { challengeFromCode } from './challenge';
import { formatLifespan, type Difficulty } from './GameLogic';
import { puzzleLabel } from './share';

export interface CardPerson {
  name: string;
  years: string;
}

export interface PreviewCard {
  label: string;
  targets: [CardPerson, CardPerson] | null;
  toBeat: { value: number; unit: string } | null;
}

export const GENERIC_CARD: PreviewCard = { label: 'History Links', targets: null, toBeat: null };

const UNIT: Record<Difficulty, [string, string]> = { easy: ['Check', 'Checks'], medium: ['miss', 'misses'], hard: ['stroke', 'strokes'] };

function toBeat(style: Difficulty, value: number | null): PreviewCard['toBeat'] {
  return value === null ? null : { value, unit: UNIT[style][value === 1 ? 0 : 1] };
}

function cardTargets(a: PuzzlePerson, b: PuzzlePerson): [CardPerson, CardPerson] {
  const [first, second] = a.birthYear <= b.birthYear ? [a, b] : [b, a];
  return [first, second].map(p => ({ name: p.name, years: formatLifespan(p) })) as [CardPerson, CardPerson];
}

/** A daily puzzle's card, or the generic card when the puzzle is not out (`puzzle` null). */
export function dailyCard(style: Difficulty, number: number, puzzle: { targetA: PuzzlePerson; targetB: PuzzlePerson } | null, score: number | null): PreviewCard {
  if (!puzzle) return GENERIC_CARD;
  return { label: puzzleLabel(style, number), targets: cardTargets(puzzle.targetA, puzzle.targetB), toBeat: toBeat(style, score) };
}

export function challengeCard(roster: RosterPerson[], code: string, score: number | null): PreviewCard {
  const result = challengeFromCode(roster, code);
  if (!result.ok) return GENERIC_CARD;
  const { challenge } = result;
  const [a, b] = challenge.style === 'hard' ? [challenge.a, challenge.b] : [challenge.puzzle.a, challenge.puzzle.b];
  const label = puzzleLabel(challenge.style, null).replace('History Links', 'History Links challenge');
  return { label, targets: cardTargets(a, b), toBeat: toBeat(challenge.style, score) };
}

/** The page description that goes with a card. */
export function cardDescription(card: PreviewCard): string {
  if (!card.targets) return 'Link two famous people through others whose lives overlapped.';
  const line = `Link ${card.targets[0].name} to ${card.targets[1].name} through people alive at the same time.`;
  return card.toBeat ? `${line} Beat ${card.toBeat.value} ${card.toBeat.unit}.` : line;
}

/** The preview image's address: a daily's number and style, or a challenge's code, plus the score to beat. */
export function previewImagePath({ daily, style, code, toBeat: score }: { daily: number | null; style: Difficulty; code: string | null; toBeat: number | null }): string {
  const params = new URLSearchParams();
  if (code !== null) params.set('c', code);
  else if (daily !== null) {
    params.set('n', String(daily));
    params.set('s', style);
  }
  if (score !== null) params.set('vs', String(score));
  return `/og?${params.toString()}`;
}

/** Page metadata for a card: title, description, and the Open Graph and X image. */
export function pageMetadata(card: PreviewCard, imagePath: string) {
  const description = cardDescription(card);
  const image = { url: imagePath, width: 1200, height: 630, alt: card.label };
  return {
    title: card.label,
    description,
    openGraph: { title: card.label, description, images: [image], type: 'website' as const, siteName: 'History Links' },
    twitter: { card: 'summary_large_image' as const, title: card.label, description, images: [imagePath] },
  };
}
