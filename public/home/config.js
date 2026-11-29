/* Registration switch for sortmoney.co (and the words that depend on it).

   sort.money is NOT registered with SEBI as an investment adviser yet. Keep REGISTERED false until the registration
   is granted. Flipping it to true (and filling the fields) swaps every element marked data-registered in index.html:
   the subhead, the main button, the line beside it, the comparison column name and the footer disclosure.
   difference.sortmoney.co has the same switch: wealth-check/src/config/settings.js (SORT). */
export const SORT = {
  REGISTERED: false,     // flip to true only after SEBI IA registration is granted
  ADVISER_NAME: '',      // shown next to the main button when REGISTERED
  SEBI_REG_NO: '',       // e.g. INA000000000: shown next to the main button and in the footer
  ADDRESS: '',           // registered office address, footer (registered mode)
  GRIEVANCE: '',         // grievance officer name and email, footer (registered mode)
  CONTACT_URL: ''        // where "Talk to an adviser" goes (WhatsApp, booking page or mailto:), registered mode
};
