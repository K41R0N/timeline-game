import { describe, expect, it } from 'vitest';
import { fromRosterRow, type RosterFile } from '../data/roster';
import rosterFile from '../data/roster.json';
import { encodeChallenge } from './challenge';
import { cardDescription, challengeCard, dailyCard, GENERIC_CARD, previewImagePath } from './previewCard';

const roster = (rosterFile as unknown as RosterFile).people.map(fromRosterRow);
const person = (id: string) => roster.find(p => p.id === id)!;
const napoleon = person('Q517');
const einstein = person('Q937');

describe('preview cards', () => {
  it('shows a published Easy daily with its number, style and both targets', () => {
    const card = dailyCard('easy', 21, { targetA: napoleon, targetB: einstein }, null);
    expect(card.label).toBe('History Links #21 · Easy');
    expect(card.targets?.map(t => t.name)).toEqual(['Napoleon', 'Albert Einstein']);
    expect(card.targets?.[0].years).toBe('1769 CE – 1821 CE');
    expect(card.toBeat).toBeNull();
  });

  it('shows nothing of a daily that is not out', () => {
    expect(dailyCard('hard', 400, null, 3)).toEqual(GENERIC_CARD);
  });

  it('shows a challenge with its score to beat in the style’s words', () => {
    const code = encodeChallenge({ style: 'hard', targets: ['Q517', 'Q937'], chain: [], decoys: [] });
    const card = challengeCard(roster, code, 4);
    expect(card.label).toBe('History Links challenge · Hard');
    expect(card.targets?.map(t => t.name)).toEqual(['Napoleon', 'Albert Einstein']);
    expect(card.toBeat).toEqual({ value: 4, unit: 'strokes' });
  });

  it('shows the generic card for an unreadable challenge', () => {
    expect(challengeCard(roster, 'garbage', 4)).toEqual(GENERIC_CARD);
  });

  it('describes the puzzle without naming anyone but the targets', () => {
    const card = dailyCard('medium', 3, { targetA: napoleon, targetB: einstein }, 2);
    expect(cardDescription(card)).toBe('Link Napoleon to Albert Einstein through people alive at the same time. Beat 2 misses.');
    expect(cardDescription(GENERIC_CARD)).toBe('Link two famous people through others whose lives overlapped.');
  });

  it('builds the image address from the same parameters', () => {
    expect(previewImagePath({ daily: 21, style: 'easy', code: null, toBeat: 2 })).toBe('/og?n=21&s=easy&vs=2');
    expect(previewImagePath({ daily: null, style: 'hard', code: 'h-ed-q1', toBeat: null })).toBe('/og?c=h-ed-q1');
  });
});
