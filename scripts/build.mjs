import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const kit=path.join(root,'vendor/family-ui/1.16.1');
const manifest=JSON.parse(await readFile(path.join(kit,'manifest.json'),'utf8'));
for(const [name,expected] of Object.entries(manifest.files)) {
  const actual=createHash('sha256').update(await readFile(path.join(kit,name))).digest('hex');
  if(actual!==expected)throw new Error(`UI Kit checksum mismatch: ${name}`);
}
const module=await readFile(path.join(kit,'family-ui.js'),'utf8');
const embedded=module.replace(/^export (?=(?:const|function|class|async function)\b)/gm,'');
if(/^export\b/m.test(embedded))throw new Error('Unsupported module export');
const source=await readFile(path.join(root,'src/thg-report-card.js'),'utf8');
const license=(await readFile(path.join(kit,'LICENSE'),'utf8')).replaceAll('*/','* /');
const output=`/* THG Änderungsbericht 1.1.0 | bundled HA UI Kit 1.16.1\n${license}\n*/\n(() => {\n${embedded}\n${source}\n})();\n`;
const target=path.join(root,'thg-report-card.js');
if(process.argv.includes('--check')) {
  if(await readFile(target,'utf8')!==output)throw new Error('Generated card differs; run npm run build');
  console.log('Verified THG 1.1.0 and HA UI Kit 1.16.1');
} else {
  await writeFile(target,output);
  console.log('Built thg-report-card.js with local HA UI Kit 1.16.1');
}
