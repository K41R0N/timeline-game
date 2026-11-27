import { StylePage, type SearchParams } from '../StylePage';

/** Daily puzzle n, played Medium: fill the blanks. */
export default function MediumDailyPage({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: SearchParams }) {
  return <StylePage style="medium" params={params} searchParams={searchParams} />;
}
