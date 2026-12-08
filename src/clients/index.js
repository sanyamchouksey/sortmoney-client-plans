/* The client plans in this project: one file of starting figures per client, prepared by sort.money.
   Each plan opens at /<name> (for example /yashkarwa) and is listed on the home page.

   To add a client:
   1. Copy yashkarwa.json to <name>.json (lower case, no spaces) and change the figures, the name and the links.
   2. Give it its own "exportId" (for example the same <name>): plans are saved on a device under it.
   Online, it also needs its own password: see "Online" in the README.
   3. Add it below: import <name> from '@/clients/<name>.json'; and put <name> in the list. */

import corporatesample from '@/clients/corporatesample.json';
import yashkarwa from '@/clients/yashkarwa.json';
import drgauravsorted from '@/clients/drgauravsorted.json';
import lalitmausaji from '@/clients/lalitmausaji.json';
import yashkarwa1 from '@/clients/yashkarwa1.json';             // yashkarwa in the newer design
import drgauravsorted1 from '@/clients/drgauravsorted1.json';   // drgauravsorted in the newer design

export const CLIENTS = { yashkarwa, drgauravsorted, lalitmausaji, yashkarwa1, drgauravsorted1, corporatesample };
