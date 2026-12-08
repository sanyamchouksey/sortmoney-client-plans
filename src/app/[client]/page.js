import { CLIENTS } from '@/clients';
import PlanApp from '@/components/PlanApp';

// One page per client in src/clients/index.js, made when the site is built (/yashkarwa, …). Any other address is "not found".
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(CLIENTS).map(client => ({ client }));
}

export async function generateMetadata({ params }) {
  const { client } = await params;
  return {
    title: CLIENTS[client].theme === 'v2' ? `${CLIENTS[client].name}, financial plan, sortmoney` : `${CLIENTS[client].name} · financial plan · sort.money`,
    robots: { index: false, follow: false }   // a client's plan never appears in search engines
  };
}

// The client's starting figures go into the page as <script id="seed">, where the plan reads them (src/plan/seed.js).
export default async function ClientPlan({ params }) {
  const { client } = await params;
  const seed = JSON.stringify(CLIENTS[client]).replace(/</g, '\\u003c');
  return (
    <>
      <PlanApp />
      <script id="seed" type="application/json" dangerouslySetInnerHTML={{ __html: seed }} />
    </>
  );
}
