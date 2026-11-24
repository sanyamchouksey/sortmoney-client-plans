import { FAVICON } from '@/config/brand';
import { loadStyles } from '@/styles/loadStyles';

export const metadata = {
  title: 'Client plans · sort.money',
  description: 'A clear monthly money plan, protection review and interactive retirement simulator.'
};

// All styles go in as one inline <style data-sm="1"> tag, as in the original page.
// "Download this HTML" copies its styles from this tag, so it must stay inline and keep data-sm.
const css = loadStyles();

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href={FAVICON} />
        <style data-sm="1" dangerouslySetInnerHTML={{ __html: '\n' + css + '\n\n' }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
