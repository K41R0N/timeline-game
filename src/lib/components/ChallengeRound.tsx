'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loadRoster, type RosterPerson } from '../data/roster';
import { useChallengeOpened } from '../hooks/useChallengeOpened';
import { useTargets } from '../hooks/useTargets';
import { analytics } from '../services/analytics';
import type { Challenge } from '../utils/challenge';
import type { ChainStyle, StylePuzzle } from '../utils/chainPuzzle';
import { chainRoundStartedProps, challengePlay, roundStartedProps, type RoundContext } from '../utils/roundEvents';
import { EasyRound } from './EasyRound';
import { GameRound } from './GameRound';
import { MediumRound } from './MediumRound';
import { STYLE_NAME } from './ui/styles';

interface ChallengeRoundProps {
  challenge: Challenge;
  /** The sharer's score from the link, or null. */
  toBeat: number | null;
}

function FreePlayLink({ style }: { style: Challenge['style'] }) {
  return (
    <p className="text-center text-sm text-[var(--table-muted)]">
      <Link href={`/play?d=${style}`} className="inline-flex h-11 items-center underline hover:text-[var(--chalk-text)]">
        Play a new {STYLE_NAME[style]} puzzle
      </Link>
    </p>
  );
}

/** A shared puzzle, played as it was dealt: nothing is saved, so the viewer's own free play and dailies are untouched. */
export function ChallengeRound({ challenge, toBeat }: ChallengeRoundProps) {
  useChallengeOpened('free', challenge.style, toBeat);
  const context = useMemo(() => challengePlay(challenge.style), [challenge.style]);
  return challenge.style === 'hard' ? (
    <HardChallenge a={challenge.a} b={challenge.b} toBeat={toBeat} context={context} />
  ) : (
    <ChainChallenge style={challenge.style} puzzle={challenge.puzzle} toBeat={toBeat} context={context} />
  );
}

function HardChallenge({ a, b, toBeat, context }: { a: RosterPerson; b: RosterPerson; toBeat: number | null; context: RoundContext }) {
  const router = useRouter();
  const targets = useTargets(a, b);

  useEffect(() => {
    if (!targets) return;
    let cancelled = false;
    loadRoster()
      .then(roster => {
        if (!cancelled) analytics.track('game_started', roundStartedProps(roster, targets[0], targets[1], context));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [targets, context]);

  if (!targets) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[var(--table-deep)]">
        <div className="type-display animate-pulse text-2xl font-extrabold uppercase tracking-[0.08em] text-[var(--chalk-text)]">Dealing the challenge</div>
      </div>
    );
  }

  return (
    <GameRound
      targetA={targets[0]}
      targetB={targets[1]}
      difficulty="hard"
      initial={null}
      onSave={() => {}}
      onHome={() => router.push('/')}
      endActionLabel="Back to home"
      roundLabel="Challenge"
      endHeading="Challenge · Hard"
      endExtra={<FreePlayLink style="hard" />}
      analyticsContext={context}
      toBeat={toBeat}
      share={{ kind: 'challenge' }}
    />
  );
}

function ChainChallenge({ style, puzzle, toBeat, context }: { style: ChainStyle; puzzle: StylePuzzle; toBeat: number | null; context: RoundContext }) {
  const router = useRouter();
  const view = useMemo(() => ({ targetA: puzzle.a, targetB: puzzle.b, chain: puzzle.chain, decoys: puzzle.decoys }), [puzzle]);

  useEffect(() => {
    analytics.track('game_started', chainRoundStartedProps(puzzle.a, puzzle.b, puzzle.chain.length, context));
  }, [puzzle, context]);

  const goHome = () => router.push('/');
  const shared = {
    puzzle: view,
    initial: null,
    label: 'Challenge',
    onSave: () => {},
    onFinish: () => {},
    onHome: goHome,
    endHeading: `Challenge · ${STYLE_NAME[style]}`,
    endActionLabel: 'Back to home',
    onEndAction: goHome,
    endExtra: <FreePlayLink style={style} />,
    analyticsContext: context,
    toBeat,
    share: { kind: 'challenge' as const },
  };
  return style === 'easy' ? <EasyRound {...shared} /> : <MediumRound {...shared} />;
}
