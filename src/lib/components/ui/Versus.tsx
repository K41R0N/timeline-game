import { compareScores } from '../../utils/challenge';

/** The sharer's score, in the round header of a link that carried one. */
export function BeatPlate({ value, large = false, className = '' }: { value: number; large?: boolean; className?: string }) {
  return (
    <dl
      aria-label={`Score to beat: ${value}`}
      className={`flex shrink-0 flex-col-reverse items-center rounded-lg border-2 border-dashed border-[var(--chalk-text)] text-center text-[var(--chalk-text)] ${
        large ? 'min-w-[5.5rem] px-4 py-1.5' : 'min-w-[3.25rem] px-2 py-0.5'
      } ${className}`}
    >
      <dt className={`font-bold uppercase ${large ? 'text-sm tracking-[0.1em]' : 'text-xs tracking-[0.02em]'}`}>Beat</dt>
      <dd className={`type-display font-black leading-none ${large ? 'text-[40px]' : 'text-[24px]'}`}>{value}</dd>
    </dl>
  );
}

const OUTCOME = { won: 'You won', tied: 'Tied', lost: 'They won' } as const;

/** The end screen's line for a challenge: both scores and who won (lower is better). */
export function VersusLine({ mine, theirs }: { mine: number; theirs: number }) {
  const outcome = compareScores(mine, theirs);
  return (
    <p className={`type-display mt-3 text-xl font-extrabold uppercase tracking-[0.04em] ${outcome === 'won' ? 'text-[var(--foil)]' : 'text-[var(--chalk-text)]'}`}>
      You {mine} · Them {theirs} · {OUTCOME[outcome]}
    </p>
  );
}
