'use client';

import { useEffect } from 'react';
import { useRulesDialog } from '../../hooks/useRulesSeen';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { Difficulty } from '../../utils/GameLogic';
import { CLUTCH_MAX_SHARED_YEARS, LONG_BRIDGE_MIN_YEARS } from '../../utils/overlap';
import { STYLE_NAME, STYLE_ON_STOCK } from './styles';

/** One short step per style; only Hard is scored against par. */
const STEPS: { style: Difficulty; text: string }[] = [
  { style: 'easy', text: 'Put the name cards in order so each life overlaps the next, then Check. Fewer Checks is better.' },
  { style: 'medium', text: 'Name the hidden people; each box is a letter. A wrong name or a wild card is a miss.' },
  { style: 'hard', text: 'Name anyone alive alongside a card on the table, and link the gold cards in as few as you can. Par is the best chain the game knows.' },
];

/** The rules, one line per style; the style being played comes first. */
export function HowToPlayDialog({ open, onClose, lead }: { open: boolean; onClose: () => void; lead?: Difficulty }) {
  const dialogRef = useDialogFocus<HTMLDivElement>(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const steps = lead ? [...STEPS].sort((x, y) => Number(y.style === lead) - Number(x.style === lead)) : STEPS;
  return (
    <div className="fixed inset-0 z-[250] flex items-end justify-center bg-[rgba(4,20,24,0.6)] sm:items-center" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-play-title"
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
        className="animate-sheetIn max-h-[100dvh] w-full max-w-md overflow-y-auto rounded-t-2xl outline-none bg-[var(--card-stock)] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-[var(--card-ink)] sm:rounded-2xl"
      >
        <h2 id="how-to-play-title" className="type-display text-3xl font-black uppercase [text-shadow:none]">
          How to play
        </h2>
        <p className="mt-2 text-[15px] leading-snug">Link the two gold cards through people whose lives overlapped.</p>
        <ul className="mt-4 space-y-3">
          {steps.map(step => (
            <li key={step.style} className="text-[15px] leading-snug">
              <span className={`type-display text-lg font-black uppercase ${STYLE_ON_STOCK[step.style]}`}>{STYLE_NAME[step.style]}</span> {step.text}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-snug text-[var(--card-muted)]">
          Gold marks on a Hard result: Clutch for a link of {CLUTCH_MAX_SHARED_YEARS} shared years or fewer, Long bridge for someone who lived {LONG_BRIDGE_MIN_YEARS} years or more.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="type-display mt-6 h-12 w-full rounded-xl bg-[var(--table)] text-lg font-black uppercase tracking-[0.05em] text-[var(--chalk-text)]"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

/** The menu's quiet "How to play" button; the rules also open by themselves on a first visit. */
export function HowToPlay() {
  const rules = useRulesDialog();
  return (
    <>
      <button
        type="button"
        onClick={rules.show}
        className="type-display inline-flex h-11 items-center px-3 text-base font-bold uppercase tracking-[0.08em] text-[var(--table-muted)] transition-colors hover:text-[var(--chalk-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--foil)]"
      >
        How to play
      </button>
      <HowToPlayDialog open={rules.open} onClose={rules.close} />
    </>
  );
}

/** A round's "?" in the header: the rules with this round's style first, open by themselves on a first visit. */
export function RoundRules({ style }: { style: Difficulty }) {
  const rules = useRulesDialog();
  return (
    <>
      <button
        type="button"
        onClick={rules.show}
        aria-label="How to play"
        className="type-display inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-black text-[var(--table-muted)] transition-colors hover:text-[var(--chalk-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--foil)]"
      >
        <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-current">?</span>
      </button>
      <HowToPlayDialog open={rules.open} onClose={rules.close} lead={style} />
    </>
  );
}
