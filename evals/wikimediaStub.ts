/**
 * Answers the app's Wikipedia and Wikidata requests from the committed roster, so the UX eval runs
 * offline and every Hard lookup gives the roster's own years. Shapes follow the recorded responses
 * in src/lib/services/__fixtures__/wikimedia-responses.json.
 */
import type { RosterPerson } from '../src/lib/data/roster';

const CIRCA = { snaktype: 'value', property: 'P1480', datavalue: { value: { id: 'Q5727902' }, type: 'wikibase-entityid' } };

function wikidataTime(year: number): string {
  const sign = year < 0 ? '-' : '+';
  return `${sign}${String(Math.abs(year)).padStart(4, '0')}-01-01T00:00:00Z`;
}

function timeClaim(property: string, year: number, approximate: boolean) {
  return {
    mainsnak: { snaktype: 'value', property, datavalue: { value: { time: wikidataTime(year), timezone: 0, before: 0, after: 0, precision: 9 }, type: 'time' } },
    type: 'statement',
    rank: 'normal',
    ...(approximate ? { qualifiers: { P1480: [CIRCA] } } : {}),
  };
}

export interface StubResponse {
  status: number;
  body: string;
}

export function createWikimediaStub(roster: RosterPerson[]) {
  const byTitle = new Map(roster.map(p => [p.name.toLowerCase(), p]));
  const byId = new Map(roster.map(p => [p.id, p]));
  const json = (body: unknown): StubResponse => ({ status: 200, body: JSON.stringify(body) });

  function page(title: string) {
    const person = byTitle.get(title.toLowerCase());
    if (!person) return { title, missing: true };
    return {
      pageid: Number(person.id.slice(1)),
      title: person.name,
      pageprops: { wikibase_item: person.id },
      description: 'Historical figure',
      extract: `${person.name} was a well-known person.`,
      categories: [{ title: `Category:${Math.abs(person.birthYear)} births` }],
    };
  }

  function claims(entity: string, property: string) {
    const person = byId.get(entity);
    if (!person) return { claims: {} };
    if (property === 'P31') return { claims: { P31: [{ mainsnak: { snaktype: 'value', property: 'P31', datavalue: { value: { id: 'Q5' }, type: 'wikibase-entityid' } }, rank: 'normal' }] } };
    if (property === 'P569') return { claims: { P569: [timeClaim('P569', person.birthYear, person.birthApproximate)] } };
    return { claims: { P570: [timeClaim('P570', person.deathYear, person.deathApproximate)] } };
  }

  /** The response for a Wikimedia API URL, or null for anything this stub does not answer. */
  return function respond(url: string): StubResponse | null {
    const { hostname, searchParams } = new URL(url);
    if (hostname === 'www.wikidata.org' && searchParams.get('action') === 'wbgetclaims') {
      return json(claims(searchParams.get('entity') ?? '', searchParams.get('property') ?? ''));
    }
    if (hostname !== 'en.wikipedia.org' || searchParams.get('action') !== 'query') return null;
    if (searchParams.get('generator') === 'search') {
      const query = (searchParams.get('gsrsearch') ?? '').replace(/ -disambiguation$/, '').toLowerCase();
      const pages = roster
        .filter(p => query.length > 0 && p.name.toLowerCase().includes(query))
        .slice(0, 8)
        .map(p => ({ ...page(p.name), categories: [{ title: 'Category:1900 births' }] }));
      return json({ query: { pages } });
    }
    const titles = (searchParams.get('titles') ?? '').split('|').filter(Boolean);
    // Portrait batches: no images, so cards show initials, as when Wikimedia is unreachable.
    if (searchParams.get('prop') === 'pageimages') return json({ query: { pages: titles.map(title => ({ title })) } });
    return json({ query: { pages: titles.map(page) } });
  };
}
