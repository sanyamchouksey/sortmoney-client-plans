import fs from 'node:fs';
import path from 'node:path';

/* Joins every .css file in this folder, in file-name order (01-, 02-, ...), into one stylesheet.
   The layout puts it in an inline <style data-sm="1"> tag, because "Save my results" copies its
   styles from that tag. To add styles, add a numbered .css file here; the number sets its order. */
export function loadStyles() {
  const dir = path.join(process.cwd(), 'src', 'styles');
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.css'))
    .sort()
    .map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\n$/, ''))
    .join('\n');
}
