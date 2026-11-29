/* Plan updates from sort.money. When the adviser changes a client's plan, the change is written as an update in the
   client's starting figures (src/clients/<client>.json, "updates"), which stay behind the plan's password. The page
   applies each update once, to whichever copy it opens (this device's or the online copy), and the result is saved
   online like any other change. Each update is applied only once (recorded in done as "update:<id>"), so changes the
   client makes afterwards are kept.
   An update can:
     set          replace plan values: numbers, text, and whole lists or groups (retFunds, retMix, liquidNames…)
     monthlyFrom  { "Salary account": [row names] }: monthly rows paid from Salary (own spends); every other monthly
                  row goes back to account 1
     goals        [{ match, hold, monthly, suggest, note }]: change goals whose name contains `match`
                  (case does not matter); [{ add: {goal} }] adds a goal, or updates the one with the same name
     removeGoals  [names]: remove goals whose name contains any of these (case does not matter)
     fitSavings   true: if savings are given out beyond what is listed, lower the retirement savings to fit */

import { savings } from '@/engine/standing';
import { SEED } from '@/plan/seed';
import { validate } from '@/plan/validate';

const has = (name, m) => String(name).toLowerCase().includes(String(m).toLowerCase());

/* Applies the updates this plan has not had yet. Returns the updated plan, or null when there was nothing to do. */
export function withUpdates(plan) {
  const todo = (Array.isArray(SEED.updates) ? SEED.updates : []).filter(u => u && u.id && !plan.done?.['update:' + u.id]);
  if (!todo.length) return null;
  let s = JSON.parse(JSON.stringify(plan));
  for (const u of todo) {
    if (u.set && typeof u.set === 'object') Object.assign(s, JSON.parse(JSON.stringify(u.set)));
    if (u.monthlyFrom && typeof u.monthlyFrom === 'object') {
      const own = (u.monthlyFrom['Salary account'] || []);
      s.budget = s.budget.map(b => b.annual ? b : { ...b, account: own.some(n => n.toLowerCase() === b.name.toLowerCase()) ? 'Salary account' : 'Basic spends account' });
    }
    if (Array.isArray(u.removeGoals)) s.goals = s.goals.filter(x => !u.removeGoals.some(m => has(x.name, m)));
    for (const g of Array.isArray(u.goals) ? u.goals : []) {
      if (g.add) {
        const i = s.goals.findIndex(x => x.name.toLowerCase() === g.add.name.toLowerCase());
        if (i >= 0) s.goals[i] = { ...s.goals[i], ...g.add }; else s.goals.push({ ...g.add });
      } else if (g.match) {
        s.goals = s.goals.map(x => has(x.name, g.match) ? { ...x, ...Object.fromEntries(Object.entries(g).filter(([k]) => k !== 'match')) } : x);
      }
    }
    if (u.fitSavings) { const sv = savings(s); if (sv.left < -1) s.portfolio = Math.max(0, s.portfolio + sv.left); }
    s.done = { ...(s.done || {}), ['update:' + u.id]: true };
  }
  try { return validate(s); } catch (e) { console.warn('A plan update could not be applied:', e.message); return null; }
}
