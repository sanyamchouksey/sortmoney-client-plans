/* Links shared by every plan. Each client's own links (their source workbook and the folder their statements
   are shared in) are in their file in src/clients/ ("links"). */

/* ============================ Settings: edit these ============================
   TOOLS          The calculator suite: Appendix → Planning tools, and the income-tax calculator link
                  under Cashflow → Personal details. Each tool is this address + '#<tool>'.
   AGENT          The Monthly Spending Agent that turns statements into the nine-column records CSV
                  (Appendix → Monthly review, and Records & exports). Shown only on client plans.
   HDFC_WORDING   Policy wordings quoted under Protection → Health insurance → "What the policy wording says".
   NIVA_WORDING
   ============================================================================= */
export const TOOLS='https://sort-money-tax-plan.softtune130.chatgpt.site',
  AGENT='https://chatgpt.com/skills?skill_id=6ae30f1bdc1081918f557c66851c3ab6',
  HDFC_WORDING='https://customer-portal-assets.hdfcergo.com/documents/PolicyWordings_myOptimaSecure-318158523271.pdf',
  NIVA_WORDING='https://www.nivabupa.com/content/dam/nivabupa/PDF/reassure-2-0/ReAssure%202.0%20-%20PolicyWording.pdf';
