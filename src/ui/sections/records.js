/* Appendix → Records & exports: backups, the CSV template, imports and exports. */

import { AGENT } from '@/config/settings';
import { CLIENT, FOLDER } from '@/plan/seed';
import { section } from '@/ui/layout/pageHeader';
import { btn, link, note } from '@/ui/parts/basics';
import { ledger } from '@/ui/sections/review';
import { state } from '@/ui/state/store';

export function recordsView(){return`<section class="panel"><h2>Your data stays with you</h2>${note('Your changes and records are saved in this browser. Clearing browser data can remove them, so it’s worth downloading a backup after each monthly review and before switching devices.')}<div class="inlineactions">${btn('Download backup JSON','backup',false)}${btn('Restore backup','restore')}${btn('Download this HTML','html')}</div><hr class="divider"><h3>For monthly spending imports</h3>${note('Imports use a prepared nine-column CSV. Stable import IDs prevent the same entry arriving twice. A monthly summary can’t overlap detailed entries for the same month, flow and category.')}<div class="inlineactions">${btn('Download CSV template','template')}${btn('Export all records','csv')}${btn('Import prepared CSV','import')}</div><div class="reviewmessage inlineactions"><span>${state.records.length} records on this device.</span>${CLIENT?link(AGENT,'Open Monthly Spending Agent')+link(FOLDER,'Statement handoff folder'):''}</div><hr class="divider">${btn('Reset this browser copy','reset')}</section>${state.records.length?section('All recorded entries')+ledger(state.records):''}`}
