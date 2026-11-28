'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GameRound } from './GameRound';
import { WinModal } from './ui/WinModal';
import { Countdown } from './ui/Countdown';
import type { DailyPuzzle } from '../data/dailySchedule';
import { figureFrom, useTargets } from '../hooks/useTargets';
import { useChallengeOpened } from '../hooks/useChallengeOpened';
import { hardSharePayload } from '../utils/share';
import { useDailyProgress, updateDailyProgress } from '../hooks/useDailyProgress';
import { finalChain } from '../utils/style';
import { hintPolicy } from '../utils/GameLogic';
import { analytics, currentTime } from '../services/analytics';
import { loadRoster } from '../data/roster';
import { roundStartedProps, type RoundContext } from '../utils/roundEvents';
import { weekdayName } from '../utils/daily';
import {
  finishScored,
  openPractice,
  openPuzzle,
  saveRound,
  type AttemptKind,
  type DailyAttempt,
  type DailyProgress,
  type DailyResult,
  type RoundSave,
} from '../utils/dailyProgress';

interface DailyRoundProps {
  puzzle: DailyPuzzle;
  /** Today's puzzle number on the server's UTC date. */
  todayNumber: number;
  /** When the next puzzle goes live, in epoch milliseconds. */
  nextSwitchAt: number;
  /** The sharer's strokes from a shared link, or null. */
  toBeat: number | null;
}

/** A daily puzzle: today's scored attempt, a resumed one, its result, or practice on a past puzzle. */
export function DailyRound(props: DailyRoundProps) {
  const progress = useDailyProgress();
  if (!progress) return <DailyLoading />;
  return <LoadedDailyRound {...props} progress={progress} />;
}

export function DailyLoading({ text = "Dealing today's puzzle" }: { text?: string }) {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-[var(--table-deep)]">
      <div className="type-display animate-pulse text-2xl font-extrabold uppercase tracking-[0.08em] text-[var(--chalk-text)]">{text}</div>
    </div>
  );
}

type View = { kind: 'result'; attempt: DailyAttempt; canPractice: boolean } | { kind: AttemptKind; save: RoundSave | null };

function LoadedDailyRound({ puzzle: incoming, todayNumber, nextSwitchAt, toBeat, progress }: DailyRoundProps & { progress: DailyProgress }) {
  const router = useRouter();
  // A refresh (the countdown's, at midnight) sends an equal puzzle as a new object; keep the first so the
  // targets are not looked up again and the round's start is not reported twice.
  const [puzzle] = useState(incoming);
  const n = puzzle.number;
  // Decided once when the page opens; saving progress must not switch what is on screen.
  const [view, setView] = useState<View>(() => openPuzzle(progress, n, todayNumber));
  const targets = useTargets(puzzle.targetA, puzzle.targetB);
  useChallengeOpened('daily', 'hard', toBeat);

  const kind = view.kind === 'result' ? null : view.kind;
  const context = useMemo<RoundContext>(() => ({ mode: 'daily', puzzle: n, scored: kind === 'scored', style: 'hard', band: puzzle.band }), [n, kind, puzzle.band]);

  // A new attempt (scored or practice) starts a round; resuming one does not.
  useEffect(() => {
    if (!targets || view.kind === 'result' || view.save !== null) return;
    let cancelled = false;
    loadRoster()
      .then(roster => {
        if (!cancelled) analytics.track('game_started', roundStartedProps(roster, targets[0], targets[1], context));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [targets, view, context]);
  const save = useCallback(
    (round: RoundSave) => {
      if (kind) updateDailyProgress(p => saveRound(p, n, kind, round, currentTime()));
    },
    [kind, n]
  );
  const win = useCallback(
    (round: RoundSave, result: DailyResult) => {
      if (kind === 'scored') updateDailyProgress(p => finishScored(p, n, round, result, currentTime()));
    },
    [kind, n]
  );

  const title = `Daily #${n} · Hard`;
  const isToday = n === todayNumber;
  const goHome = () => router.push('/');
  const countdown = (
    <div className="text-center text-sm text-[var(--table-muted)]">
      <Countdown until={nextSwitchAt} />
      <span className="mx-2">·</span>
      <Link href="/archive" className="underline hover:text-[var(--chalk-text)]">
        Past puzzles
      </Link>
    </div>
  );

  if (view.kind === 'result') {
    const { attempt } = view;
    // A result opened as today's puzzle becomes replayable once midnight passes and the page refreshes.
    const canPractice = n < todayNumber;
    // The stored result needs only names and years, so it does not wait for Wikimedia.
    const [a, b] = targets ?? [figureFrom(puzzle.targetA), figureFrom(puzzle.targetB)];
    const final = attempt.figures.length > 0 ? finalChain(a, b, attempt.figures) : null;
    const result = attempt.result!;
    // A result older than a week keeps its score but not its board; it still shares, without the link symbols.
    const payload = hardSharePayload({
      strokes: result.strokes,
      par: result.par,
      chain: final?.chain ?? [],
      badges: final?.badges ?? [],
      wildCards: result.hintsUsed,
      targets: [a, b],
      where: { kind: 'daily', number: n },
      origin: window.location.origin,
    });
    return (
      <div className="min-h-dvh bg-[var(--table-deep)]">
      <WinModal
        heading={title}
        strokes={result.strokes}
        par={result.par}
        chain={final?.chain ?? []}
        badges={final?.badges ?? []}
        parChain={[a, ...puzzle.parChain, b]}
        hintsUsed={hintPolicy('hard').recorded ? result.hintsUsed : null}
        onPlayAgain={goHome}
        playAgainLabel="Back to home"
        toBeat={toBeat}
        share={payload && { payload, context }}
        extra={
          <div className="space-y-3">
            {canPractice && (
              <div className="flex justify-center">
                <button
                  onClick={() => setView(openPractice(progress, n))}
                  className="type-display h-12 rounded-xl border-2 border-[var(--foil)] px-5 text-lg font-black uppercase tracking-[0.05em] text-[var(--chalk-text)] hover:bg-[rgba(232,185,49,0.12)]"
                >
                  Replay as practice
                </button>
              </div>
            )}
            {countdown}
          </div>
        }
      />
      </div>
    );
  }

  if (!targets) return <DailyLoading />;

  const practice = view.kind === 'practice';
  return (
    <GameRound
      targetA={targets[0]}
      targetB={targets[1]}
      difficulty="hard"
      initial={view.save}
      fixedParChain={puzzle.parChain}
      onSave={save}
      onWin={win}
      onHome={goHome}
      endActionLabel="Back to home"
      roundLabel={
        <span>
          #{n} · {practice ? 'Practice' : isToday ? 'Today' : weekdayName(puzzle.date)}
          {!practice && isToday && (
            <span className="hidden sm:inline">
              {' · '}
              <Countdown until={nextSwitchAt} label="next in" />
            </span>
          )}
        </span>
      }
      endHeading={practice ? `${title} · Practice` : title}
      endExtra={countdown}
      analyticsContext={context}
      toBeat={toBeat}
      share={{ kind: 'daily', number: n }}
    />
  );
}
