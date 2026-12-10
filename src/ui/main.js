/* Starts the plan in the browser: wires up the events, then draws the first screen. */

import '@/ui/events/clicks';
import '@/ui/events/changes';
import '@/ui/events/typing';
import '@/ui/events/submit';
import '@/ui/events/keys';
import '@/ui/events/whatif';
import { render } from '@/ui/render';
import { startSync } from '@/ui/state/sync';

render();
startSync();
