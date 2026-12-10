/* Full plans read as a professional document: no subtitles under headings and no sentences explaining the page.
   Investment-only plans keep their own wording. */
import { SEED } from '@/plan/seed';
export const QUIET = !SEED.investOnly && !SEED.inv;
