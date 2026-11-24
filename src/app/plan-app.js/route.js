import path from 'node:path';
import { build } from 'esbuild';

/* /plan-app.js: the plan's page code (src/ui/main.js and everything it uses) bundled into one script.
   "Download this HTML" (src/ui/records/htmlCopy.js) puts it inside the downloaded file, so that copy works on its own.
   `npm run build` writes it to out/plan-app.js; with `npm run dev` it is made fresh each time it is asked for. */
export const dynamic = 'force-static';

export async function GET() {
  const root = process.cwd();
  const result = await build({
    entryPoints: [path.join(root, 'src', 'ui', 'main.js')],
    absWorkingDir: root,
    tsconfig: path.join(root, 'jsconfig.json'),   // the @/ shortcut for src/
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    logLevel: 'silent'
  });
  return new Response(result.outputFiles[0].text, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' }
  });
}
