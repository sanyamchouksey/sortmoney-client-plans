import { CLIENTS } from '@/clients';
import { logoHTML } from '@/ui/layout/logo';

export const metadata = {
  robots: { index: false, follow: false }
};

// The home page: a list of the client plans in this project (src/clients/index.js).
// Plain links (not client-side navigation), so each plan starts fresh with its own figures.
export default function Home() {
  return (
    <div className="plans">
      <div dangerouslySetInnerHTML={{ __html: logoHTML() }} />
      <h1>Client plans</h1>
      <p className="sub">Each plan opens with the figures sort.money prepared for that client. Changes made on a plan are saved in that browser only.</p>
      <ul>
        {Object.entries(CLIENTS).map(([id, seed]) => (
          <li key={id}><a className="btn light" href={`/${id}`}>{seed.name}<small>/{id}</small></a></li>
        ))}
      </ul>
    </div>
  );
}
