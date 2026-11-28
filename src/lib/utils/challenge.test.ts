import { describe, expect, it } from 'vitest';
import { fromRosterRow, type RosterFile, type RosterPerson } from '../data/roster';
import rosterFile from '../data/roster.json';
import { buildStylePuzzle, type ChainStyle } from './chainPuzzle';
import { challengeFromCode, compareScores, decodeChallenge, encodeChallenge, parseScore, type ChallengeIds } from './challenge';
import { seededRandom } from './random';

const roster: RosterPerson[] = (rosterFile as unknown as RosterFile).people.map(fromRosterRow);

describe('challenge codes', () => {
  it('round-trips a Hard pair', () => {
    const ids: ChallengeIds = { style: 'hard', targets: ['Q517', 'Q937'], chain: [], decoys: [] };
    const code = encodeChallenge(ids);
    expect(code).toMatch(/^[a-z0-9.-]+$/);
    expect(decodeChallenge(code)).toEqual(ids);
  });

  it.each<ChainStyle>(['easy', 'medium'])('rebuilds the same %s puzzle from its code', style => {
    for (let seed = 1; seed <= 50; seed++) {
      const puzzle = buildStylePuzzle(style, roster, seededRandom(seed));
      expect(puzzle).not.toBeNull();
      const code = encodeChallenge({
        style,
        targets: [puzzle!.a.id, puzzle!.b.id],
        chain: puzzle!.chain.map(p => p.id),
        decoys: puzzle!.decoys.map(p => p.id),
      });
      const rebuilt = challengeFromCode(roster, code);
      expect(rebuilt.ok).toBe(true);
      if (!rebuilt.ok || rebuilt.challenge.style === 'hard') throw new Error('expected a chain puzzle');
      expect(rebuilt.challenge.puzzle).toEqual(puzzle);
    }
  });

  it('keeps Easy codes short enough to paste', () => {
    const puzzle = buildStylePuzzle('easy', roster, seededRandom(7))!;
    const code = encodeChallenge({ style: 'easy', targets: [puzzle.a.id, puzzle.b.id], chain: puzzle.chain.map(p => p.id), decoys: puzzle.decoys.map(p => p.id) });
    expect(code.length).toBeLessThanOrEqual(70);
  });

  it.each([
    ['an unknown style letter', 'x-ed-q1'],
    ['a Hard code with a chain', 'h-ed-q1-zz'],
    ['an Easy code without decoys', 'e-ed-q1-zz-yy'],
    ['a Medium code with decoys', 'm-ed-q1-zz-yy.aa-bb'],
    ['too many chain people', 'm-ed-q1-a1-a2-a3-a4-a5'],
    ['a repeated person', 'h-ed-ed'],
    ['illegal characters', 'h-ED-q1'],
    ['an empty id', 'h--q1'],
    ['nothing at all', ''],
    ['an inherited object key as the style', 'constructor-ed-q1-zz-yy'],
    ['a prototype key as the style', '__proto__-ed-q1-zz-yy'],
  ])('rejects %s', (_label, code) => {
    expect(decodeChallenge(code)).toBeNull();
    expect(challengeFromCode(roster, code)).toEqual({ ok: false, reason: 'malformed' });
  });

  it('reports a person the roster does not have', () => {
    const code = encodeChallenge({ style: 'hard', targets: ['Q517', 'Q999999999'], chain: [], decoys: [] });
    expect(challengeFromCode(roster, code)).toEqual({ ok: false, reason: 'unknown_person' });
  });

  it('rebuilds a Hard pair as roster people', () => {
    const [a, b] = [roster[100], roster[900]];
    const result = challengeFromCode(roster, encodeChallenge({ style: 'hard', targets: [a.id, b.id], chain: [], decoys: [] }));
    expect(result).toEqual({ ok: true, challenge: { style: 'hard', a, b } });
  });
});

describe('scores in links', () => {
  it.each([
    ['2', 2],
    ['0', 0],
    ['99', 99],
    ['100', 100],
    ['999', 999],
  ])('reads %s', (raw, expected) => {
    expect(parseScore(raw)).toBe(expected);
  });

  it.each(['-1', '3.5', 'abc', '1000', '007', '', ' 2'])('ignores %j', raw => {
    expect(parseScore(raw)).toBeNull();
  });

  it('ignores a missing or repeated parameter', () => {
    expect(parseScore(undefined)).toBeNull();
    expect(parseScore(null)).toBeNull();
    expect(parseScore(['2', '3'])).toBeNull();
  });

  it('compares with lower as better', () => {
    expect(compareScores(3, 4)).toBe('won');
    expect(compareScores(4, 4)).toBe('tied');
    expect(compareScores(5, 4)).toBe('lost');
  });
});
