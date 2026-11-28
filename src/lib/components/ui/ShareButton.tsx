'use client';

import { useEffect, useRef, useState } from 'react';
import { analytics } from '../../services/analytics';
import type { RoundContext } from '../../utils/roundEvents';
import type { SharePayload } from '../../utils/share';

type Channel = 'native' | 'copy' | 'manual';

/** Touch devices get the system share sheet; desktops (where streamers paste into chat) get the clipboard. */
function prefersShareSheet(): boolean {
  return typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;
}

/** Sends the result: share sheet, clipboard, or, when both fail, the text on screen to copy by hand. */
export function ShareButton({ payload, context }: { payload: SharePayload; context: RoundContext }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (state === 'manual') manualRef.current?.select();
  }, [state]);

  const sent = (channel: Channel) => analytics.track('share_clicked', { channel, score: payload.score, ...context });

  const share = async () => {
    if (prefersShareSheet()) {
      try {
        await navigator.share({ text: payload.text });
        sent('native');
        return;
      } catch (error) {
        // Closing the sheet is not a failure; anything else falls through to the clipboard.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(payload.text);
      sent('copy');
      setState('copied');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState('idle'), 2000);
    } catch {
      sent('manual');
      setState('manual');
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={share}
        className="type-display h-14 w-full rounded-xl border-2 border-[var(--foil)] text-2xl font-black uppercase tracking-[0.06em] text-[var(--chalk-text)] transition-colors hover:bg-[rgba(232,185,49,0.12)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--foil-light)]"
      >
        {state === 'copied' ? 'Copied' : 'Share'}
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Result copied' : ''}
      </span>
      {state === 'manual' && (
        <textarea
          ref={manualRef}
          readOnly
          aria-label="Your result, to copy"
          value={payload.text}
          rows={4}
          className="mt-2 w-full resize-none rounded-lg bg-[var(--card-stock)] p-3 text-left text-[15px] text-[var(--card-ink)]"
        />
      )}
    </div>
  );
}
