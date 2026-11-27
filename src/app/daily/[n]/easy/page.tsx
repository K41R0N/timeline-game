import { StylePage, type SearchParams } from '../StylePage';

/** Daily puzzle n, played Easy: arrange the cards. */
export default function EasyDailyPage({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return <StylePage style="easy" params={params} searchParams={searchParams} />;
}
