import Link from 'next/link';
import { ChallengeRound, challengeCard, challengeFromCode, loadRoster, pageMetadata, parseScore, previewImagePath } from '@/lib';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: SearchParams }) {
  const code = decodeURIComponent((await params).code);
  const score = parseScore((await searchParams).vs);
  return pageMetadata(challengeCard(await loadRoster(), code, score), previewImagePath({ daily: null, style: 'hard', code, toBeat: score }));
}

/** A shared free-play puzzle, rebuilt on the server from the people its code names. */
export default async function ChallengePage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: SearchParams }) {
  const { code } = await params;
  const toBeat = parseScore((await searchParams).vs);
  const result = challengeFromCode(await loadRoster(), decodeURIComponent(code));
  if (!result.ok) return <Unreadable />;
  return <ChallengeRound challenge={result.challenge} toBeat={toBeat} />;
}

function Unreadable() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[var(--table-deep)] px-4 text-[var(--table-ink)]">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-[var(--card-stock)] p-7 text-center text-[var(--card-ink)]">
        <h1 className="type-display text-3xl font-black uppercase leading-none text-[var(--card-ink)] [text-shadow:none]">Challenge not found</h1>
        <p className="text-[var(--card-muted)]">This link doesn&apos;t name a puzzle the game can deal. It may be cut short, or from an older version of the game.</p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Link href="/play" className="type-display inline-flex h-12 items-center rounded-xl bg-[var(--foil)] px-5 text-lg font-black uppercase text-[var(--foil-ink)] shadow-[0_3px_0_var(--foil-deep)]">
            Free play
          </Link>
          <Link href="/" className="type-display inline-flex h-12 items-center rounded-xl border-2 border-[var(--card-ink)] px-5 text-lg font-black uppercase text-[var(--card-ink)]">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
