import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { GENERIC_CARD, challengeCard, currentTime, dailyCard, loadRoster, parseScore, type PreviewCard } from '@/lib';
import { dailyPuzzle, dailyStylePuzzle, parsePuzzleParam } from '@/lib/server/daily';

const TABLE = '#0d3a42';
const TABLE_DEEP = '#082a30';
const TABLE_MUTED = '#9cc6c9';
const FOIL = '#e8b931';
const CARD = '#fbfaf7';
const CARD_INK = '#18242a';
const CARD_MUTED = '#4f5f64';
const CHALK = '#f3cf86';

let font: Promise<Buffer> | null = null;
const displayFont = () => (font ??= readFile(join(process.cwd(), 'assets/fonts/BigShoulders-ExtraBold.woff')));

/** The card for a request: a daily's number and style (gated by its UTC date like the page), or a challenge code. */
async function cardFor(params: URLSearchParams): Promise<PreviewCard> {
  const score = parseScore(params.get('vs'));
  const code = params.get('c');
  if (code) return challengeCard(await loadRoster(), code, score);
  const n = parsePuzzleParam(params.get('n') ?? '');
  const style = params.get('s');
  if (n === null) return GENERIC_CARD;
  const now = currentTime();
  if (style === 'hard') return dailyCard('hard', n, dailyPuzzle(n, now), score);
  if (style === 'easy' || style === 'medium') return dailyCard(style, n, dailyStylePuzzle(style, n, now), score);
  return GENERIC_CARD;
}

function Target({ name, years }: { name: string; years: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: 470, padding: '26px 30px', background: CARD, borderRadius: 22, border: `6px solid ${FOIL}`, boxShadow: '0 10px 0 rgba(0,0,0,0.35)' }}>
      <div style={{ display: 'flex', fontSize: name.length > 18 ? 52 : 64, lineHeight: 0.95, color: CARD_INK, textTransform: 'uppercase' }}>{name}</div>
      <div style={{ display: 'flex', marginTop: 14, fontSize: 32, color: CARD_MUTED }}>{years}</div>
    </div>
  );
}

function Card({ card }: { card: PreviewCard }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '56px 64px', background: `linear-gradient(180deg, ${TABLE} 0%, ${TABLE_DEEP} 100%)`, fontFamily: 'Big Shoulders', color: CHALK }}>
      <div style={{ display: 'flex', fontSize: 46, letterSpacing: 2, textTransform: 'uppercase' }}>{card.label}</div>
      {card.targets ? (
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
          <Target {...card.targets[0]} />
          <div style={{ display: 'flex', fontSize: 48, color: TABLE_MUTED, textTransform: 'uppercase' }}>to</div>
          <Target {...card.targets[1]} />
        </div>
      ) : (
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', fontSize: 132, lineHeight: 0.9, color: FOIL, textTransform: 'uppercase' }}>Who was alive</div>
          <div style={{ display: 'flex', fontSize: 132, lineHeight: 0.9, color: FOIL, textTransform: 'uppercase' }}>at the same time?</div>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', fontSize: 36, color: TABLE_MUTED }}>Link them through people whose lives overlapped</div>
        {card.toBeat && (
          <div style={{ display: 'flex', padding: '8px 22px', border: `4px dashed ${CHALK}`, borderRadius: 14, fontSize: 44, textTransform: 'uppercase' }}>
            Beat {card.toBeat.value} {card.toBeat.unit}
          </div>
        )}
      </div>
    </div>
  );
}

/** The 1200×630 preview image for a pasted daily or challenge link. */
export async function GET(request: Request) {
  const card = await cardFor(new URL(request.url).searchParams);
  return new ImageResponse(<Card card={card} />, {
    width: 1200,
    height: 630,
    fonts: [{ name: 'Big Shoulders', data: await displayFont(), weight: 800, style: 'normal' }],
    // A published puzzle and a challenge code never change; the generic card might become a real one at midnight.
    headers: { 'Cache-Control': card === GENERIC_CARD ? 'no-store' : 'public, max-age=86400' },
  });
}
