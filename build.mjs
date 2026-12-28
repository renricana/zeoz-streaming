import { mkdir, copyFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const output = new URL('./dist/', import.meta.url);
const assets = ['index.html','styles.css','app.js','catalog.js'];
await mkdir(output,{recursive:true});
for (const asset of assets) {
  const input = new URL(asset, import.meta.url);
  const content = await readFile(input, 'utf8');
  if (!content.trim()) throw new Error('Empty build asset: '+asset);
  await copyFile(input, new URL(asset, output));
}
console.log('ZEOZ static build: '+fileURLToPath(output)+' ('+assets.length+' assets)');
