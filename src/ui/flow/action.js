/* What each button does (data-action): the main switchboard; screen moves and list edits are in planActions.js. */

import { csvHeader, csvOutput, safeCSV } from '@/plan/csv';
import { validate } from '@/plan/validate';
import { openAssumptions } from '@/ui/dialogs/assumptions';
import { openCash } from '@/ui/dialogs/cash';
import { ITEM, openItem } from '@/ui/dialogs/item';
import { modal } from '@/ui/dialogs/modal';
import { openNext } from '@/ui/dialogs/nextSteps';
import { healthExample, openProtection } from '@/ui/dialogs/protection';
import { openRisk } from '@/ui/dialogs/risk';
import { planAction, planAction2 } from '@/ui/flow/planActions';
import { note } from '@/ui/parts/basics';
import { download } from '@/ui/records/download';
import { downloadHTML } from '@/ui/records/htmlCopy';
import { downloadSummary } from '@/ui/records/monthlySummary';
import { chooseFile } from '@/ui/records/openFile';
import { spendImport } from '@/ui/records/spendFile';
import { render } from '@/ui/render';
import { copyPrompt } from '@/ui/sections/spendPrompt';
import { editing, month, persist, scenario, setGsim, setScenario, setState, state } from '@/ui/state/store';
import { $, toast } from '@/ui/utils/dom';

export async function action(a){if(planAction2(a)||planAction(a))return;if(a.startsWith('item:'))return openItem(a.slice(5),-1);if(a.startsWith('item-edit:')){let p=a.split(':');return openItem(p[1],+p[2])}if(a.startsWith('goal-new:'))return openItem('goal',-1,{name:decodeURIComponent(a.slice(9))});if(a==='next')return openNext();if(a==='risk')return openRisk();if(a==='item-del'){if(editing.kind==='goal')setGsim({});state[ITEM[editing.kind].list].splice(editing.i,1);persist();$('.modalback')?.remove();render();toast('Removed.');return}if(a==='copy-prompt')return copyPrompt();if(a==='spend-import')return spendImport();if(a==='health-example')return healthExample();if(a==='close')return $('.modalback')?.remove();if(a==='assumptions')return openAssumptions();if(['emergency','term','health'].includes(a))return openProtection(a);if(a==='scenario-reset'){setScenario(null);render();return}if(a==='scenario-save'){setState(validate(scenario));setScenario(null);persist();render();toast('Scenario saved as your plan.');return}if(a==='cash')return openCash();
if(a==='backup')return download('sort-money-backup-'+month+'.json',JSON.stringify(state,null,2),'application/json');if(a==='template')return download('sort-money-import-template.csv',csvHeader.map(safeCSV).join(',')+'\r\n','text/csv');if(a==='csv')return download('sort-money-records.csv',csvOutput(state.records),'text/csv');if(a==='restore'||a==='import')return chooseFile(a);
if(a==='html')return downloadHTML();if(a==='review-download')return downloadSummary();if(a==='reset')return modal('Reset this browser copy?',note('This clears the changes and imported records saved in this browser, and returns to the copy you were first given. It’s worth downloading a backup first.'),'reset','Reset browser copy')}
