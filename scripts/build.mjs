import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {version}=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const kit=path.join(root,'vendor/family-ui/1.17.1');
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
const integration=path.join(root,'custom_components/thg_historie');
const haManifest=JSON.parse(await readFile(path.join(integration,'manifest.json'),'utf8'));
const constants=await readFile(path.join(integration,'const.py'),'utf8');
if(haManifest.version!==version||!constants.includes(`VERSION = "${version}"`)||!source.includes(`frontend:'${version}'`))throw new Error('Frontend and integration versions differ');
const output=`/* THG Änderungsbericht ${version} | bundled HA UI Kit 1.17.1\n${license}\n*/\n(() => {\n${embedded}\n${source}\n})();\n`;
for(const relative of ['thg-report-card.js','custom_components/thg_historie/frontend/thg-report-card.js']) {
  const target=path.join(root,relative);
  if(process.argv.includes('--check')) {
    if(await readFile(target,'utf8')!==output)throw new Error(`Generated card differs: ${relative}; run npm run build`);
  } else {
    await mkdir(path.dirname(target),{recursive:true});
    await writeFile(target,output);
  }
}
console.log(`${process.argv.includes('--check')?'Verified':'Built'} THG ${version}: standalone card and bundled integration frontend, UI Kit 1.17.1`);
