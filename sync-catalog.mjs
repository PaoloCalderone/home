// Aggiorna il catalogo utilizzato dal browser. Non serve per avviare il sito.
import { readFileSync, writeFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url), 'utf8'));
if (!Array.isArray(data.tracks) || data.tracks.length === 0) {
  throw new Error('Il catalogo deve contenere almeno un brano.');
}
writeFileSync(new URL('./catalog.js', import.meta.url),
  '// Generato da catalog.json con node sync-catalog.mjs\nwindow.PAOLO_CATALOG = ' +
  JSON.stringify(data, null, 2) + ';\n');
