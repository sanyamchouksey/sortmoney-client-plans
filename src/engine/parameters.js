/* The fixed judgement numbers the calculations use, in one place so they can be seen and challenged.
   Each client's own assumptions (inflation, returns while working and after, the yearly raise in investing…)
   are not here: they are part of the client's figures (src/clients/<client>.json) and can be changed on the page. */

export const P = {
  /* Yearly return each part of an asset mix is assumed to earn, %. A goal grows at the blended return of its mix.
     Appendix → Calculation notes quotes these numbers. */
  RET: { equity: 12, debt: 7, gold: 8, cash: 4 },

  /* The asset mix a new goal starts with, by years until it is needed (up to and including `years`).
     The wording under each goal's mix ("most of it belongs in debt and cash"…) uses the same 3 and 7 years:
     see src/ui/sections/goalFold.js if these change. */
  MIX: [
    { years: 3, mix: { equity: 0, debt: 80, gold: 0, cash: 20 } },
    { years: 7, mix: { equity: 40, debt: 50, gold: 10, cash: 0 } },
    { years: Infinity, mix: { equity: 70, debt: 20, gold: 10, cash: 0 } }
  ],

  /* Status of emergency money and cover, "have" against "need": all of it = In place,
     at least this share of it = Building, less = Let's build this. */
  BUILDING: 0.5,

  /* A goal on course for at least this % of its cost shows "Nearly there" (amber) rather than "Needs more" (pink). */
  NEARLY: 75,

  /* EMIs as a % of monthly income before tax: from `watch` the dashboard shows it in amber, from `high` in pink. */
  EMI: { watch: 30, high: 45 },

  /* A goal taken partly on loan starts with these: down payment % saved for, loan rate % a year, loan years.
     Each goal's own values can be changed on the page. */
  LOAN: { down: 20, rate: 8.5, years: 20 }
};
