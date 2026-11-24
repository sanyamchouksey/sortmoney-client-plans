/* The plan's starting figures, prepared by sort.money for one client (src/clients/<client>.json).
   The page carries them in <script id="seed" type="application/json">, so a downloaded copy of the plan carries them too.
   CLIENT is false only for a blank "starter" copy that someone fills in themselves.
   SOURCE and FOLDER are this client's own links (their source workbook and the folder statements are shared in). */

export const SEED=JSON.parse(document.getElementById('seed').textContent),CLIENT=SEED.mode!=='starter';
export const SOURCE=SEED.links?.workbook||'',FOLDER=SEED.links?.folder||'';
